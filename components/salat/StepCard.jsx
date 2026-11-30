import styles from "@/styles/site/Salat.module.css";

const StepCard = ({ step, number }) => {
  const [arabic, translit, spanish] = step.tripleText || [];
  return (
    <li className={styles.step} id={`paso-${number}`}>
      <div className={styles.stepNum} aria-hidden>
        {number}
      </div>
      <article className={styles.stepCard}>
        <p className={styles.stepKicker}>
          Paso {number} · {step.description}
        </p>
        <h2>{step.title}</h2>
        <p className={styles.instruction}>{step.instruction}</p>

        {arabic && (
          <div className={styles.recitation}>
            <p className={styles.recLabel}>Recita</p>
            <p className={`arabe ${styles.recArabic}`} lang="ar">
              {arabic}
            </p>
            {translit && <p className={styles.recTranslit}>{translit}</p>}
            {spanish && <p className={styles.recSpanish}>{spanish}</p>}
          </div>
        )}

        {step.secuencia && (
          <figure className={`${styles.version} ${styles.secuencia}`}>
            <ol className={styles.secuenciaPasos}>
              {step.secuencia.figuras.map((f, i) => (
                <li key={f.src} className={styles.secuenciaPaso}>
                  {i > 0 && (
                    <span className={styles.secuenciaFlecha} aria-hidden>
                      →
                    </span>
                  )}
                  <div className={styles.versionImagen}>
                    <img
                      src={f.src}
                      width={f.width}
                      height={f.height}
                      loading="lazy"
                      alt={f.alt}
                    />
                    <span>
                      <b className={styles.secuenciaNum}>{i + 1}</b>{" "}
                      {f.etiqueta}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
            {step.secuencia.texto && (
              <figcaption className={styles.versionCita}>
                <p>{step.secuencia.texto}</p>
              </figcaption>
            )}
          </figure>
        )}

        {step.vistas?.length > 0 && (
          <figure className={`${styles.version} ${styles.secuencia}`}>
            <div className={styles.versionImagenes}>
              {step.vistas.map((v) => (
                <div key={v.src} className={styles.versionImagen}>
                  <img
                    src={v.src}
                    width={v.width}
                    height={v.height}
                    // misma escala para todas las posturas: 750 px = figura de pie
                    style={{ height: `${(v.height / 750) * 220}px` }}
                    loading="lazy"
                    alt={v.alt}
                  />
                  <span>{v.etiqueta}</span>
                </div>
              ))}
            </div>
          </figure>
        )}

        {step.figura && (
          <figure className={`${styles.version} ${styles.figuraUnica}`}>
            <div className={styles.versionImagen}>
              <img
                src={step.figura.src}
                width={step.figura.width}
                height={step.figura.height}
                // misma escala para todas las posturas: 750 px = figura de pie
                style={{ height: `${(step.figura.height / 750) * 220}px` }}
                loading="lazy"
                alt={step.figura.alt}
              />
            </div>
            {(step.figura.pie || step.figura.fuente) && (
              <figcaption className={styles.versionCita}>
                {step.figura.pie && <p>{step.figura.pie}</p>}
                {step.figura.fuente && <cite>{step.figura.fuente}</cite>}
              </figcaption>
            )}
          </figure>
        )}

        {step.fuente && <p className={styles.stepFuente}>{step.fuente}</p>}

        {step.versiones?.length > 0 && (
          <div className={styles.versiones}>
            {step.versiones.map((v) => (
              <figure key={v.narrador} className={styles.version}>
                <figcaption>
                  <p className={styles.recLabel}>{v.altura}</p>
                  <p className={styles.versionNarrador}>
                    Versión de {v.narrador}
                  </p>
                </figcaption>
                {v.imagenes.length > 0 ? (
                  <div className={styles.versionImagenes}>
                    {v.imagenes.map((img) => (
                      <div key={img.src} className={styles.versionImagen}>
                        <img
                          src={img.src}
                          width={img.width}
                          height={img.height}
                          loading="lazy"
                          alt={`Figura haciendo el takbīr de entrada, ${img.vista.toLowerCase()}: ${v.altura.toLowerCase()}`}
                        />
                        <span>{img.vista}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={styles.versionPendiente}>
                    Ilustración en preparación
                  </div>
                )}
                <blockquote className={styles.versionCita}>
                  <p>{v.cita}</p>
                  <cite>
                    {v.narrador} · {v.fuente}
                  </cite>
                </blockquote>
              </figure>
            ))}
          </div>
        )}
      </article>
    </li>
  );
};

export default StepCard;
