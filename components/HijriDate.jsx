import { useEffect, useRef, useSyncExternalStore } from "react";
import { calcularHorarios } from "@/lib/horarios-rezo";
import m from "@/styles/site/HijriDate.module.css";

// Hijri (Umm al-Qura) and Gregorian dates, computed in the browser.
// The Hijri day starts at maghrib; the Gregorian one, at midnight.
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// The community is in Mexico: don't rely on the browser's time zone
const TIME_ZONE = "America/Mexico_City";
// Mexico City, used to compute maghrib
const LOCATION = { lat: 19.4326, lng: -99.1332, zona: TIME_ZONE };

// Own month names: some browsers lack Spanish names for the Islamic calendar
// and fall back to Gregorian ones ("julio", "a.C.")
// sin desinencias (Ramaḍān en vez de Ramaḍānu):
const HIJRI_MONTHS = [
  "al-Muḥarram", "Ṣafar", "Rabīʿu l-awwal", "Rabīʿu l-ājir",
  "Ŷumādā l-ūlá", "Ŷumādā l-ājira", "Raŷab", "Šaʿbān",
  "Ramaḍān", "Šawwāl", "Ḏū l-Qaʿda", "Ḏū l-Ḥiŷŷa",
];

const getParts = (date, locale, timeZone) => {
  const formatter = new Intl.DateTimeFormat(locale, {
    timeZone,
    day: "numeric",
    month: "numeric",
    year: "numeric",
  });
  const parts = formatter.formatToParts(date);
  const get = (type) => parseInt(parts.find((p) => p.type === type).value, 10);
  return {
    calendar: formatter.resolvedOptions().calendar,
    day: get("day"),
    month: get("month"),
    year: get("year"),
  };
};

const formatHijri = (now) => {
  try {
    const civil = getParts(now, "en-US", TIME_ZONE);
    const { maghrib } = calcularHorarios({ ...LOCATION, ahora: now });
    const offset = maghrib && now >= maghrib ? 1 : 0;
    // Noon UTC keeps the shifted date away from any day boundary
    const target = new Date(
      Date.UTC(civil.year, civil.month - 1, civil.day + offset, 12),
    );
    const hijri = getParts(target, "en-US-u-ca-islamic-umalqura", "UTC");
    // Hide the date rather than show a wrong one if the calendar is unsupported
    if (hijri.calendar !== "islamic-umalqura") return "";

    return `${hijri.day} de ${HIJRI_MONTHS[hijri.month - 1]} de ${hijri.year} H`;
  } catch {
    return "";
  }
};

const readDates = () => {
  const now = new Date();
  const hijri = formatHijri(now);
  const gregorian = cap(
    new Intl.DateTimeFormat("es-MX", {
      timeZone: TIME_ZONE,
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(now),
  );
  return `${hijri}|${gregorian}`;
};

// Check every minute so an open page changes date at maghrib
const subscribe = (onChange) => {
  const id = window.setInterval(onChange, 60 * 1000);
  return () => window.clearInterval(id);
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
