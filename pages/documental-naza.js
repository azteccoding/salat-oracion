import PageHero from "@/components/PageHero";
import Seo from "@/components/Seo";
import CompartirNoticia from "@/components/noticias/CompartirNoticia";
import { SITE_URL } from "@/constants/site";
import { conContexto } from "@/lib/seo";
import styles from "@/styles/site/Documental.module.css";

// Video oficial publicado por The Guardian en YouTube. No se descarga ni se aloja aquí,
// y The Guardian bloquea su incrustación: la página solo enlaza a YouTube y a The Guardian.
const YOUTUBE_ID = "DZTgLBZ9Zuc";
const GUARDIAN_URL = "https://www.theguardian.com/film/ng-interactive/2026/dec/07/naza-the-official-documentary";
const RUTA = "/documental-naza";
const YOUTUBE_URL = `https://www.youtube.com/watch?v=${YOUTUBE_ID}`;

const TITULO = "NAZA: el documental completo, gratis y con subtítulos";
const DESCRIPCION =
  "Mira NAZA, el documental de Yuval Abraham y Rachel Szor sobre la maquinaria de muerte contra los civiles de Gaza. Premio Especial del Jurado en Venecia 2026.";

export default function DocumentalNaza() {
  return (
    <>
      <Seo
        title={TITULO}
        description={DESCRIPCION}
        type="article"
        jsonLd={conContexto({
          "@type": "VideoObject",
          name: "NAZA",
          description: DESCRIPCION,
          thumbnailUrl: `https://i.ytimg.com/vi/${YOUTUBE_ID}/maxresdefault.jpg`,
          uploadDate: "2026-12-07",
          duration: "PT80M",
          url: YOUTUBE_URL,
          director: [
            { "@type": "Person", name: "Yuval Abraham" },
            { "@type": "Person", name: "Rachel Szor" },
          ],
          productionCompany: [
            { "@type": "Organization", name: "The Guardian" },
            { "@type": "Organization", name: "mk2" },
          ],
        })}
      />

      <PageHero title="NAZA" arabic="غزة" crumbs={[{ href: "/noticias", label: "Noticias" }, { label: "Documental NAZA" }]}>
        <p>
          El documental que muestra, en voz de los propios soldados, cómo se decidió matar a civiles en Gaza.
          Disponible gratis en todo el mundo desde el 7 de diciembre de 2026.
        </p>
      </PageHero>

      <div className={`contenedor ${styles.pagina}`}>
        <p className={styles.aviso} role="note">
          <strong>Aviso:</strong> contiene testimonios y escenas de violencia real. No es apto para niños.
        </p>

        {/* The Guardian no permite incrustar el video en otros sitios: se abre en YouTube o en su página. */}
        <a
          className={styles.video}
          href={YOUTUBE_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Ver NAZA en YouTube (se abre en otra pestaña)"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`https://i.ytimg.com/vi/${YOUTUBE_ID}/maxresdefault.jpg`} alt="NAZA, documental oficial" loading="lazy" />
          <span className={styles.play} aria-hidden>
            ▶
          </span>
        </a>

        <div className={styles.botones}>
          <a className={styles.botonPrincipal} href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer">
            ▶ Ver en YouTube
          </a>
          <a className={styles.boton} href={GUARDIAN_URL} target="_blank" rel="noopener noreferrer">
            Ver en The Guardian
          </a>
        </div>
        <p className={styles.credito}>
          <em>NAZA</em> (2026), de Yuval Abraham y Rachel Szor. Producción de The Guardian y mk2. The Guardian
          solo permite verlo en YouTube o en su propia página, por eso se abre en otra pestaña. Para ver los
          subtítulos en español, actívalos en el botón <span aria-hidden>⚙</span> del reproductor.
        </p>

        <section className={styles.texto}>
          <h2>De qué trata</h2>
          <p>
            Durante tres años, los directores filmaron de noche, en azoteas de Tel Aviv, a veinticuatro miembros
            del ejército israelí que hablaron de forma anónima. Operadores de drones, analistas de inteligencia y
            soldados cuentan cómo funciona el sistema que elige a quién vigilar y a quién atacar, y cómo se
            preparó a la tropa para aceptar la muerte de civiles palestinos como parte del procedimiento.
          </p>
          <p>
            Lo dirigen Yuval Abraham y Rachel Szor, dos de los autores de <em>No Other Land</em>, ganadora del
            Óscar al mejor documental. <em>NAZA</em> obtuvo el Premio Especial del Jurado en la Mostra de Venecia
            de 2026 y dura unos 80 minutos. Tras su paso por los cines, The Guardian lo liberó gratis para todo el
            mundo, con subtítulos en más de veinte idiomas.
          </p>

          <h2>Por qué lo compartimos</h2>
          <p>
            Allah dice: «¡Oh, creyentes! Sed firmes en la justicia, dando testimonio por Allah, aunque sea contra
            vosotros mismos» (an-Nisāʾ 4:135). Dar a conocer la injusticia que sufre el pueblo de Gaza es parte de
            ese testimonio. Este documental no es una opinión de afuera: son los propios ejecutores quienes
            describen lo que hicieron.
          </p>
          <p>
            Te pedimos que lo veas con el corazón dispuesto a la duʿāʾ (súplica) por nuestros hermanos y hermanas
            de Palestina, y que lo compartas con quien necesite entender lo que está pasando.
          </p>
        </section>

        <CompartirNoticia url={`${SITE_URL}${RUTA}`} titulo={TITULO} que="este documental" />
      </div>
    </>
  );
}
