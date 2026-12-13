import { useEffect, useRef, useSyncExternalStore } from "react";
import { formatHijri } from "@/lib/hijri-date";
import m from "@/styles/site/HijriDate.module.css";
import { CLAVE_LUGAR } from "@/lib/tema-rezo";

// Hijri (Umm al-Qura) and Gregorian dates, computed in the browser.
// The Hijri day starts at maghrib; the Gregorian one, at midnight.
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// Used until the visitor shares their location
const DEFAULT_PLACE = { lat: 19.4326, lng: -99.1332, zona: "America/Mexico_City" };

// Approximate location by IP, used while the visitor hasn't shared theirs
let approxPlace = null;
let approxRequest;

const loadApproxPlace = () => {
  approxRequest ??= fetch("/api/ubicacion")
    .then((r) => (r.status === 200 ? r.json() : null))
    .then((data) => {
      if (!data) return;
      approxPlace = {
        lat: data.lat,
        lng: data.lng,
        zona: data.zona || Intl.DateTimeFormat().resolvedOptions().timeZone,
      };
    })
    .catch(() => {});
  return approxRequest;
};

// PrayerTimes saves the visitor's location once they allow it
const getPlace = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(CLAVE_LUGAR));
    if (saved?.zona && Number.isFinite(saved.lat) && Number.isFinite(saved.lng)) {
      return saved;
    }
  } catch {}
  return approxPlace ?? DEFAULT_PLACE;
};

const readDates = () => {
  const now = new Date();
  const place = getPlace();
  const hijri = formatHijri(now, place);
  const gregorian = cap(
    new Intl.DateTimeFormat("es-MX", {
      timeZone: place.zona,
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(now),
  );
  return `${hijri}|${gregorian}`;
};

// Refresh every minute (maghrib) and as soon as the location is saved
const subscribe = (onChange) => {
  loadApproxPlace().then(onChange);
  const id = window.setInterval(onChange, 60 * 1000);
  window.addEventListener("place-change", onChange);
  return () => {
    window.clearInterval(id);
    window.removeEventListener("place-change", onChange);
  };
};

// Velocidad constante del letrero, en píxeles por segundo, en cualquier pantalla
const VELOCIDAD = 45;
// Milisegundos que la fecha se queda quieta al cargar la página
const PAUSA_INICIAL = 1000;

// stacked: fecha hiŷrī arriba y gregoriana abajo (tarjeta "Hoy" de la portada).
// Sin stacked: letrero corrido (barra superior del sitio). La fecha entra por la derecha,
// cruza el carril, se oculta en su orilla izquierda —detrás del saludo— y vuelve a empezar.
const HijriDate = ({ className, showGregorian = true, stacked = false }) => {
  const snapshot = useSyncExternalStore(subscribe, readDates, () => null);
  const [hijri, gregorian] = snapshot ? snapshot.split("|") : [];
  const pistaRef = useRef(null);

  // Ajusta la duración al recorrido real (ancho del carril + ancho de la fecha) y, en la
  // primera carga, coloca la fecha ya visible y quieta unos segundos antes de que empiece a correr.
  useEffect(() => {
    const pista = pistaRef.current;
    if (!pista) return undefined;
    const carril = pista.parentElement;
    const texto = pista.lastElementChild;

    const duracionDe = () => Math.max(8, pista.offsetWidth / VELOCIDAD);

    // Punto de partida: si la fecha cabe, alineada a la derecha; si no, su inicio en la orilla izquierda
    const dur = duracionDe();
    const anchoCarril = carril.clientWidth;
    const anchoTexto = texto.offsetWidth;
    const recorrido = anchoCarril + anchoTexto;
    const avance = anchoTexto <= anchoCarril ? anchoTexto : anchoCarril;
    pista.style.setProperty("--duracion", `${dur.toFixed(2)}s`);
    pista.style.setProperty(
      "--retraso",
      `${(-(avance / recorrido) * dur).toFixed(2)}s`,
    );

    const arranque = window.setTimeout(
      () => pista.classList.remove(m.quieta),
      PAUSA_INICIAL,
    );

    const ro = new ResizeObserver(() =>
      pista.style.setProperty("--duracion", `${duracionDe().toFixed(2)}s`),
    );
    ro.observe(carril);
    return () => {
      window.clearTimeout(arranque);
      ro.disconnect();
    };
  }, [snapshot, stacked]);

  if (!snapshot) return <span className={className}>{" "}</span>;

  if (stacked) {
    return (
      <span className={className}>
        <span data-hijri>{hijri}</span>
        {showGregorian && <span data-gregorian>{gregorian}</span>}
      </span>
    );
  }

  const texto = [hijri, showGregorian && gregorian].filter(Boolean).join(" · ");
  return (
    <span className={`${className || ""} ${m.carril}`} title={texto}>
      <span className="sr-only">{texto}</span>
      <span ref={pistaRef} className={`${m.pista} ${m.quieta}`} aria-hidden>
        <span>{texto}</span>
      </span>
    </span>
  );
};

export default HijriDate;
