// Ubicación aproximada del visitante según su IP, para el recuadro de horarios
// mientras no da permiso de ubicación (o si lo rechaza). Vercel añade estos
// encabezados a cada petición; no se consulta ningún servicio externo ni se
// guarda nada. En local no existen y la respuesta es 204 (se queda la CDMX).

const leer = (req, nombre) => {
  const valor = req.headers[`x-vercel-ip-${nombre}`];
  if (!valor) return null;
  try {
    return decodeURIComponent(valor);
  } catch {
    return valor;
  }
};

export default function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  const lat = Number.parseFloat(leer(req, "latitude"));
  const lng = Number.parseFloat(leer(req, "longitude"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    res.status(204).end();
    return;
  }
  res.status(200).json({
    ciudad: leer(req, "city"),
    // ~1 km, igual que la ubicación del navegador
    lat: Math.round(lat * 100) / 100,
    lng: Math.round(lng * 100) / 100,
    zona: leer(req, "timezone"),
  });
}
