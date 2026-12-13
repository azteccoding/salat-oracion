import { useEffect, useState, useSyncExternalStore } from "react";
import { calcularHorarios } from "@/lib/horarios-rezo";
import { CLAVE_LUGAR, aplicarTema } from "@/lib/tema-rezo";
import styles from "@/styles/site/Home.module.css";
import { formatHijri } from "@/lib/hijri-date";

// Recuadro con los horarios del día para la ciudad del visitante. Si no comparte
// su ubicación o no se puede consultar, muestra los del centro de la CDMX.
const TIEMPOS = [
  ["fajr", "Ṣubḥ"],
  ["amanecer", "Salida del sol"],
  ["dhuhr", "Ẓuhr"],
  ["asr", "ʿAṣr"],
  ["maghrib", "Magrib"],
  ["isha", "ʿAtama"],
];

const CDMX = { ciudad: "Ciudad de México", lat: 19.4326, lng: -99.1332, zona: "America/Mexico_City" };

const aHora = (fecha, zona) => {
  if (!fecha) return "—";
  const p = {};
  new Intl.DateTimeFormat("en-US", { timeZone: zona, hour: "numeric", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(fecha)
    .forEach(({ type, value }) => (p[type] = value));
  const h = +p.hour;
  return `${h % 12 || 12}:${p.minute} ${h < 12 ? "a. m." : "p. m."}`;
};


// Nombre de la ciudad. Solo se envían las coordenadas redondeadas a unos 1 km.
const buscarCiudad = async (lat, lng, signal) => {
  const r = await fetch(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat.toFixed(2)}&longitude=${lng.toFixed(2)}&localityLanguage=es`,
    { signal },
  );
  if (!r.ok) throw new Error("Sin ciudad");
  const { city, locality } = await r.json();
  return city || locality || null;
};

const sinCambios = () => () => {};

const everyMinute = (onChange) => {
  const id = window.setInterval(onChange, 60 * 1000);
  return () => window.clearInterval(id);
};

const PrayerTimes = () => {
  const [lugar, setLugar] = useState(CDMX);
  // Las horas dependen del día del visitante: se pintan ya en el navegador.
  const listo = useSyncExternalStore(sinCambios, () => true, () => false);

    const hijri = useSyncExternalStore(everyMinute, () => formatHijri(new Date(), lugar), () => "\u00a0");

  useEffect(() => {
    const control = new AbortController();
    let obtenido = false;
    let reintentos = 0;

    // Mientras no haya permiso de ubicación (o si lo rechaza), una ubicación
    // aproximada por IP que da el propio servidor. Si falla, se queda la CDMX.
    fetch("/api/ubicacion", { signal: control.signal })
      .then((r) => (r.status === 200 ? r.json() : null))
      .then((aprox) => {
        if (!aprox || obtenido || control.signal.aborted) return;
        setLugar({
          ciudad: aprox.ciudad ? `${aprox.ciudad} (aprox.)` : "Ubicación aproximada",
          lat: aprox.lat,
          lng: aprox.lng,
          zona: aprox.zona || Intl.DateTimeFormat().resolvedOptions().timeZone,
        });
      })
      .catch(() => {});

    if (!navigator.geolocation) return () => control.abort();

    const exito = async ({ coords: { latitude: lat, longitude: lng } }) => {
      if (control.signal.aborted) return;
      obtenido = true;
      const zona = Intl.DateTimeFormat().resolvedOptions().timeZone;
      // El tema claro/oscuro usa el mismo lugar, redondeado a unos 1 km.
      try {
        const redondo = (x) => Math.round(x * 100) / 100;
        localStorage.setItem(CLAVE_LUGAR, JSON.stringify({ lat: redondo(lat), lng: redondo(lng), zona }));
        aplicarTema();
        window.dispatchEvent(new Event("place-change"));
      } catch {}
      const ciudad = await buscarCiudad(lat, lng, control.signal).catch(() => null);
      if (!control.signal.aborted) setLugar({ ciudad: ciudad || "Tu ubicación", lat, lng, zona });
    };

    // Algunos navegadores cuentan el «timeout» desde que sale el aviso de
    // permiso: si el visitante tarda en aceptarlo, la consulta vence. Por eso
    // se reintenta (pocas veces) al vencer o al cambiar el permiso a «permitido».
    const pedir = () => {
      if (obtenido || control.signal.aborted || reintentos > 3) return;
      reintentos += 1;
      navigator.geolocation.getCurrentPosition(
        exito,
        (error) => {
          if (error.code === error.TIMEOUT) pedir();
        },
        { timeout: 15000, maximumAge: 60 * 60 * 1000 },
      );
    };
    pedir();

    let permiso = null;
    navigator.permissions
      ?.query({ name: "geolocation" })
      .then((estado) => {
        if (control.signal.aborted) return;
        permiso = estado;
        estado.onchange = () => {
          if (estado.state === "granted") pedir();
        };
      })
      .catch(() => {});

    return () => {
      control.abort();
      if (permiso) permiso.onchange = null;
    };
  }, []);

  const tiempos = listo ? calcularHorarios(lugar) : null;

  return (
    <div className={styles.horarios}>
      <div className={`${styles.horariosCuadro} ${styles.horariosLugar}`}>
        <p className={styles.horariosCiudad}>{lugar.ciudad}</p>
        <p className={styles.horariosFecha}>{hijri}</p>
      </div>
      <dl className={styles.horariosCuadro}>
        {TIEMPOS.map(([clave, nombre]) => (
          <div key={clave} className={styles.horario}>
            <dt>{nombre}</dt>
            <dd>{tiempos ? aHora(tiempos[clave], lugar.zona) : "—"}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

export default PrayerTimes;
