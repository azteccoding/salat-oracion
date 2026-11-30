import { COLECCIONES, coleccion } from "@/lib/mongodb";

// =====================================================================
//  Registro de visitas  (base islamic_website, colección "stats")
//  Cada documento es una página vista:
//    fecha       Date (MongoDB la guarda en UTC)
//    ruta        "/salat", "/noticias/…"  (sin ?consulta ni #ancla)
//    ip          dirección del visitante
//    ciudad, region, pais, lat, lng, zona   (encabezados de Vercel; en local no hay)
//    dispositivo { tipo: "móvil" | "tableta" | "escritorio", so, navegador }
//    ua          user-agent completo
//    referente   de qué sitio llegó (solo el dominio), si viene de fuera
//    idioma      idioma del navegador
//    entorno     "produccion" | "vista-previa" | "desarrollo"
//  Solo se usa en el servidor.
// =====================================================================

// Robots, rastreadores y navegadores automatizados: no se registran
const BOT =
  /bot\b|bot\/|crawl|spider|slurp|scrap|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|skype|curl|wget|python|axios|node-fetch|go-http|java\/|okhttp|phantom|selenium|puppeteer|playwright|vercel/i;

export const esBot = (ua = "") => !ua || ua.length < 20 || BOT.test(ua);

// Dispositivo a partir del user-agent (lo suficiente para estadísticas)
export function dispositivo(ua = "") {
  const tableta = /ipad|tablet|playbook|silk|kindle/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua));
  const movil = !tableta && /mobi|iphone|ipod|android|blackberry|opera mini|iemobile|windows phone/i.test(ua);

  let so = "Otro";
  if (/windows phone/i.test(ua)) so = "Windows Phone";
  else if (/windows/i.test(ua)) so = "Windows";
  else if (/iphone|ipad|ipod/i.test(ua)) so = "iOS";
  else if (/android/i.test(ua)) so = "Android";
  else if (/cros/i.test(ua)) so = "ChromeOS";
  else if (/mac os x|macintosh/i.test(ua)) so = "macOS";
  else if (/linux/i.test(ua)) so = "Linux";

  // El orden importa: casi todos dicen «Chrome» y «Safari» en el user-agent
  let navegador = "Otro";
  if (/edg(e|a|ios)?\//i.test(ua)) navegador = "Edge";
  else if (/opr\/|opera/i.test(ua)) navegador = "Opera";
  else if (/samsungbrowser/i.test(ua)) navegador = "Samsung Internet";
  else if (/fbav|fban|instagram|line\//i.test(ua)) navegador = "App (Facebook/Instagram)";
  else if (/firefox|fxios/i.test(ua)) navegador = "Firefox";
  else if (/chrome|crios|chromium/i.test(ua)) navegador = "Chrome";
  else if (/safari/i.test(ua)) navegador = "Safari";

  return { tipo: tableta ? "tableta" : movil ? "móvil" : "escritorio", so, navegador };
}

const encabezado = (req, nombre) => {
  const v = req.headers[nombre];
  return Array.isArray(v) ? v[0] : v || null;
};

const vercel = (req, nombre) => {
  const v = encabezado(req, `x-vercel-ip-${nombre}`);
  if (!v) return null;
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
};

export function ipDe(req) {
  const reenviada = encabezado(req, "x-forwarded-for");
  const ip = (reenviada && reenviada.split(",")[0].trim()) || encabezado(req, "x-real-ip") || req.socket?.remoteAddress || null;
  return ip ? ip.replace(/^::ffff:/, "") : null;
}

const entorno = () => {
  if (process.env.VERCEL_ENV === "production") return "produccion";
  if (process.env.VERCEL_ENV) return "vista-previa";
  return process.env.NODE_ENV === "production" ? "produccion" : "desarrollo";
};

const numero = (v) => {
  const n = Number.parseFloat(v);
  return Number.isFinite(n) ? n : null;
};

// Solo el dominio del sitio de origen, y solo si es otro sitio
const referenteExterno = (ref, host) => {
  try {
    const u = new URL(ref);
    const dominio = u.hostname.replace(/^www\./, "");
    if (host && dominio === String(host).split(":")[0].replace(/^www\./, "")) return null;
    return dominio;
  } catch {
    return null;
  }
};

let indicesListos = false;

export async function registrarVisita(req, { ruta, referente }) {
  const ua = encabezado(req, "user-agent") || "";
  if (esBot(ua)) return false;

  const col = await coleccion(COLECCIONES.stats);
  if (!indicesListos) {
    indicesListos = true;
    // createIndex no hace nada si el índice ya existe
    col.createIndex({ fecha: -1 }).catch(() => (indicesListos = false));
  }

  await col.insertOne({
    fecha: new Date(),
    ruta,
    ip: ipDe(req),
    ciudad: vercel(req, "city"),
    region: vercel(req, "country-region"),
    pais: vercel(req, "country"),
    lat: numero(vercel(req, "latitude")),
    lng: numero(vercel(req, "longitude")),
    zona: vercel(req, "timezone"),
    dispositivo: dispositivo(ua),
    ua: ua.slice(0, 400),
    referente: referente ? referenteExterno(referente, encabezado(req, "host")) : null,
    idioma: (encabezado(req, "accept-language") || "").split(",")[0].slice(0, 20) || null,
    entorno: entorno(),
  });
  return true;
}

// ---------------------------------------------------------------------
//  Resumen para /stats
// ---------------------------------------------------------------------
const top = (campo, n = 10) => [
  { $group: { _id: campo, visitas: { $sum: 1 } } },
  { $sort: { visitas: -1 } },
  { $limit: n },
];

export async function resumenVisitas({ dias = 30, zona = "America/Mexico_City", incluirLocales = false, ultimas = 100 }) {
  const col = await coleccion(COLECCIONES.stats);
  const desde = new Date(Date.now() - dias * 24 * 60 * 60 * 1000);
  const filtro = { fecha: { $gte: desde }, ...(incluirLocales ? {} : { entorno: "produccion" }) };

  const [r] = await col
    .aggregate([
      { $match: filtro },
      {
        $facet: {
          total: [{ $count: "n" }],
          visitantes: [{ $group: { _id: "$ip" } }, { $count: "n" }],
          porDia: [
            { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$fecha", timezone: zona } }, visitas: { $sum: 1 } } },
            { $sort: { _id: 1 } },
          ],
          porRuta: top("$ruta", 15),
          porCiudad: top({ $concat: [{ $ifNull: ["$ciudad", "¿?"] }, ", ", { $ifNull: ["$pais", "¿?"] }] }, 15),
          porTipo: top("$dispositivo.tipo"),
          porSO: top("$dispositivo.so"),
          porNavegador: top("$dispositivo.navegador"),
          porReferente: [{ $match: { referente: { $ne: null } } }, ...top("$referente")],
          ultimas: [
            { $sort: { fecha: -1 } },
            { $limit: ultimas },
            { $project: { _id: 0, fecha: 1, ruta: 1, ip: 1, ciudad: 1, region: 1, pais: 1, dispositivo: 1, referente: 1, entorno: 1 } },
          ],
        },
      },
    ])
    .toArray();

  return {
    dias,
    zona,
    total: r.total[0]?.n || 0,
    visitantes: r.visitantes[0]?.n || 0,
    porDia: r.porDia,
    porRuta: r.porRuta,
    porCiudad: r.porCiudad,
    porTipo: r.porTipo,
    porSO: r.porSO,
    porNavegador: r.porNavegador,
    porReferente: r.porReferente,
    ultimas: r.ultimas,
  };
}
