import Link from "next/link";
import { Fragment } from "react";
import { FATAAWA_PATH } from "@/constants/fataawa";

// Convierte marcas sencillas dentro del texto de una noticia:
//   **texto**         → negritas
//   ==texto==         → texto resaltado (fondo dorado)
//   [texto](enlace)   → enlace (también dentro de **negritas** o ==resaltado==). Si empieza con "/" es una página del sitio;
//                       si empieza con "http" se abre en otra pestaña.
const PATRON = /(\*\*[^*]+\*\*|==[^=]+==|\[[^\]]+\]\([^)\s]+\))/g;

export function EnlaceExterno({ href, children }) {
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}

const TextoRico = ({ texto = "" }) =>
  texto.split(PATRON).map((trozo, i) => {
    if (trozo.startsWith("**") && trozo.endsWith("**")) return (
        <strong key={i}>
          <TextoRico texto={trozo.slice(2, -2)} />
        </strong>
      );
    if (trozo.startsWith("==") && trozo.endsWith("==")) return (
        <mark key={i}>
          <TextoRico texto={trozo.slice(2, -2)} />
        </mark>
      );
    const enlace = trozo.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (enlace) {
      const [, etiqueta, destino] = enlace;
      const fatwa = destino.match(/^fatwa:(\d+)$/);
      const href = fatwa ? FATAAWA_PATH + "/" + fatwa[1] : destino;
      if (destino.startsWith("fatwa:") && !fatwa) return etiqueta;
      return href.startsWith("/") ? (
        <Link key={i} href={href}>
          {etiqueta}
        </Link>
      ) : (
        <EnlaceExterno key={i} href={href}>
          {etiqueta}
        </EnlaceExterno>
      );
    }
    return trozo.split(/\r?\n(?:[ \t]*\r?\n)+/).map((parte, j) => (
      <Fragment key={j}>
        {j > 0 && <><br /><br /></>}
        {parte}
      </Fragment>
    ));
  });

export default TextoRico;
