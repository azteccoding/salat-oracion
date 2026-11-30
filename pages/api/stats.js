import { timingSafeEqual } from "node:crypto";
import { resumenVisitas } from "@/lib/visitas";

// GET /api/stats?dias=30&locales=1   (encabezado x-stats-key: <STATS_KEY>)
// Datos de la página /stats. Lleva IPs, así que no es pública: hay que mandar
// la misma clave que la variable de entorno STATS_KEY (en .env.local y en
// Vercel → Settings → Environment Variables). Sin STATS_KEY solo funciona en
// local (next dev); en Vercel responde 503 hasta que se configure.

const claveCorrecta = (dada) => {
  const esperada = process.env.STATS_KEY;
  if (!esperada) return process.env.NODE_ENV === "development";
  const a = Buffer.from(String(dada || ""));
  const b = Buffer.from(esperada);
  return a.length === b.length && timingSafeEqual(a, b);
};

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  if (req.method !== "GET") return res.status(405).json({ error: "Solo GET" });
  if (!process.env.STATS_KEY && process.env.NODE_ENV !== "development")
    return res.status(503).json({ error: "Falta configurar STATS_KEY en Vercel." });
  if (!claveCorrecta(req.headers["x-stats-key"])) return res.status(401).json({ error: "Clave incorrecta." });

  const dias = Math.min(Math.max(Number(req.query.dias) || 30, 1), 366);
  const zona = /^[A-Za-z_]+\/[A-Za-z_]+$/.test(String(req.query.zona)) ? String(req.query.zona) : "America/Mexico_City";
  try {
    const datos = await resumenVisitas({ dias, zona, incluirLocales: req.query.locales === "1" });
    return res.status(200).json(datos);
  } catch (error) {
    console.error("[api/stats]", error);
    return res.status(500).json({ error: "No se pudo consultar la base de datos." });
  }
}
