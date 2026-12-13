import { calcularHorarios } from "@/lib/horarios-rezo";

// Own month names: some browsers lack Spanish names for the Islamic calendar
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

// Umm al-Qura date; the day starts at maghrib in the given place ({ lat, lng, zona })
export const formatHijri = (now, place) => {
  try {
    const civil = getParts(now, "en-US", place.zona);
    const { maghrib } = calcularHorarios({ ...place, ahora: now });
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