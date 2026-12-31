import Head from "next/head";
import { useRouter } from "next/router";
import { SITE_DESCRIPTION, SITE_NAME, SITE_SHORT_NAME, SITE_URL } from "@/constants/site";

// Texto de relleno que todavía no se ha escrito (✍️): esas páginas no se indexan.
const esBorrador = (t = "") => t.includes("✍️");

export const absoluta = (ruta = "/") => (/^https?:\/\//.test(ruta) ? ruta : `${SITE_URL}${ruta.startsWith("/") ? "" : "/"}${ruta}`);

const IMAGENES_POR_RUTA = {
  "/": "/og-image.png",
  "/salat": "/og/salat.jpg",
  "/wudu": "/og/wudu.jpg",
  "/gusl": "/og/gusl.jpg",
  "/descargas": "/og/descargas.jpg",
  "/fataawa-zahiri-fiqh": "/og/fataawa-zahiri-fiqh.jpg",
  "/noticias": "/og/noticias.jpg",
  "/nuestra-tariqa": "/og/nuestra-tariqa.jpg",
  "/nuestro-maulana": "/og/nuestro-maulana.jpg",
  "/nuestro-sheij": "/og/nuestro-sheij.jpg",
  "/nuestra-recitacion": "/og/nuestra-recitacion.jpg",
  "/jutba": "/og/jutba.jpg",
  "/documental-naza": "/og/documental-naza.jpg",
  "/imam-ibn-hazm": "/og/imam-ibn-hazm.jpg",
  "/imam-ibn-hazm/escuela-zahiri": "/og/escuela-zahiri.jpg",
  "/imam-ibn-hazm/obras": "/og/obras-ibn-hazm.jpg",
};

const imagenAutomatica = (path, title) => IMAGENES_POR_RUTA[path]
  || `/api/og?${new URLSearchParams({ t: title || SITE_NAME, tema: path.startsWith('/imam-ibn-hazm/obras/') ? 'Obras de Ibn Hazm' : 'Estudiantes del Islam', v: '2' })}`;

/**
 * Etiquetas para buscadores y redes sociales.
 *   title       Título de la página (se le agrega " · Estudiantes del Islam").
 *   description Resumen de ~150 caracteres para Google.
 *   image       Imagen para compartir (ruta o URL). Por defecto /og-image.png.
 *   type        website | article | profile
 *   jsonLd      Objeto (o arreglo) de datos estructurados schema.org.
 *   noIndex     true = que Google no la muestre.
 *   pendiente   true = la página aún tiene texto ✍️ por escribir (tampoco se indexa).
 */
const Seo = ({
  title,
  description = SITE_DESCRIPTION,
  image,
  imageAlt,
  socialDescription,
  type = "website",
  jsonLd,
  noIndex = false,
  pendiente: pendienteProp = false,
  publishedTime,
}) => {
  const { asPath } = useRouter();
  const pendiente = pendienteProp || esBorrador(title) || esBorrador(description);
  const desc = esBorrador(description) ? SITE_DESCRIPTION : description;
  const fullTitle = title ? `${title} · ${SITE_SHORT_NAME}` : `${SITE_NAME} · Aprende el islam en español`;
  const path = (asPath || "/").split(/[?#]/)[0].replace(/\/$/, "") || "/";
  const url = absoluta(path);
  const imagePath = image || imagenAutomatica(path, title);
  // La versión evita reutilizar el archivo anterior cuando se renuevan las tarjetas.
  const imgUrl = new URL(absoluta(imagePath));
  if (imagePath.startsWith("/og/") || imagePath.startsWith("/api/og")) imgUrl.searchParams.set("v", imgUrl.searchParams.has("n") ? "5" : "4");
  const img = imgUrl.href;
  const shareDescription = socialDescription || desc;
  // La imagen general y las de /api/og miden 1200×630; las fotos pueden medir otra cosa
  const tamanoEstandar = imagePath === "/og-image.png" || imagePath.startsWith("/og/") || imagePath.startsWith("/api/og");
  const bloques = [jsonLd].flat().filter(Boolean);

  return (
    <Head>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <link rel="canonical" href={url} />
      {(noIndex || pendiente) && <meta name="robots" content="noindex, follow" />}

      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="es_MX" />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={title || SITE_NAME} />
      <meta property="og:description" content={shareDescription} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={img} />
      {img.startsWith("https://") && <meta property="og:image:secure_url" content={img} />}
      {tamanoEstandar && <meta property="og:image:type" content={imagePath.endsWith(".jpg") ? "image/jpeg" : "image/png"} />}
      {tamanoEstandar && <meta property="og:image:width" content="1200" />}
      {tamanoEstandar && <meta property="og:image:height" content="630" />}
      <meta property="og:image:alt" content={imageAlt || title || SITE_NAME} />
      {publishedTime && <meta property="article:published_time" content={publishedTime} />}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title || SITE_NAME} />
      <meta name="twitter:description" content={shareDescription} />
      <meta name="twitter:image" content={img} />
      <meta name="twitter:image:alt" content={imageAlt || title || SITE_NAME} />

      {bloques.map((b, i) => (
        <script
          key={`ld-${i}`}
          type="application/ld+json"
          // JSON seguro: se escapan "<" para que no pueda cerrar la etiqueta
          dangerouslySetInnerHTML={{ __html: JSON.stringify(b).replace(/</g, "\\u003c") }}
        />
      ))}
    </Head>
  );
};

export default Seo;
