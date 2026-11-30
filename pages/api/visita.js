import { registrarVisita } from "@/lib/visitas";

// POST /api/visita  { ruta, referente }  →  204
// Lo manda components/RegistroVisita.jsx con navigator.sendBeacon en cada
// página vista. Siempre responde 204, pase lo que pase: el visitante no
// espera esta respuesta y un error aquí no debe notarse en el sitio.
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.status(405).end();
    return;
  }
  try {
    // sendBeacon manda el JSON como texto plano
    const datos = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const ruta = String(datos.ruta || "").split(/[?#]/)[0].slice(0, 300);
    if (ruta.startsWith("/") && !ruta.startsWith("/stats") && !ruta.startsWith("/api/")) {
      await registrarVisita(req, { ruta, referente: datos.referente ? String(datos.referente).slice(0, 300) : null });
    }
  } catch (error) {
    console.error("[api/visita]", error.message);
  }
  res.status(204).end();
}

export const config = { api: { bodyParser: { sizeLimit: "4kb" } } };
