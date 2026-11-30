import { useEffect, useState, useSyncExternalStore } from "react";
import Seo from "@/components/Seo";
import PageNotFound from "@/pages/404";
import styles from "@/styles/site/Stats.module.css";
import ui from "@/styles/site/ui.module.css";

// =====================================================================
//  ESTADÍSTICAS DE VISITAS  (/stats)
//  Página de trabajo: no aparece en el menú, ni en el sitemap, ni en Google.
//  Solo se muestra si en este navegador localStorage tiene
//      VIEW_STATISTICS = "boolean_true"
//  (en la consola: localStorage.setItem("VIEW_STATISTICS", "boolean_true")).
//  Si no, se ve la página de «no encontrada».
//
//  Eso solo esconde la página. Los datos (con IPs) vienen de /api/stats, que
//  pide además la clave STATS_KEY; aquí se escribe una vez y se recuerda.
// =====================================================================

const PUERTA = "VIEW_STATISTICS";
const CLAVE = "STATS_KEY";

const leer = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const guardar = (k, v) => {
  try {
    if (v) localStorage.setItem(k, v);
    else localStorage.removeItem(k);
  } catch {
    // sin almacenamiento: se pedirá la clave cada vez
  }
};

const zonaNavegador = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Mexico_City";
  } catch {
    return "America/Mexico_City";
  }
};

const sinCambios = () => () => {};

const fmt = new Intl.NumberFormat("es-MX");

// ---------------------------------------------------------------------
//  Visitas por día: barras, con la cifra al pasar el cursor
// ---------------------------------------------------------------------
const PorDia = ({ datos, dias }) => {
  // Rellena los días sin visitas para que el eje sea continuo
  const mapa = new Map(datos.map((d) => [d._id, d.visitas]));
  const serie = [];
  const hoy = new Date();
  for (let i = dias - 1; i >= 0; i--) {
    const f = new Date(hoy.getTime() - i * 864e5).toLocaleDateString("en-CA");
    serie.push({ dia: f, visitas: mapa.get(f) || 0 });
  }
  const max = Math.max(1, ...serie.map((d) => d.visitas));
  const [sobre, setSobre] = useState(null);
  const marcado = sobre ?? serie.length - 1;
  const etiqueta = (dia) => new Date(`${dia}T12:00:00`).toLocaleDateString("es-MX", { day: "numeric", month: "short" });

  return (
    <figure className={styles.grafica}>
      <figcaption className={styles.graficaTitulo}>
        <span>Visitas por día</span>
        <span className={styles.lectura}>
          {etiqueta(serie[marcado].dia)}: <strong>{fmt.format(serie[marcado].visitas)}</strong>
        </span>
      </figcaption>
      <div className={styles.barras} onMouseLeave={() => setSobre(null)} role="img" aria-label={`Visitas por día en los últimos ${dias} días; máximo ${max}.`}>
        {serie.map((d, i) => (
          <div
            key={d.dia}
            className={`${styles.columna} ${i === marcado ? styles.marcada : ""}`}
            onMouseEnter={() => setSobre(i)}
            title={`${etiqueta(d.dia)}: ${d.visitas}`}
          >
            <div className={styles.barra} style={{ height: `${(d.visitas / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className={styles.eje}>
        <span>{etiqueta(serie[0].dia)}</span>
        <span>máx. {fmt.format(max)}</span>
        <span>{etiqueta(serie[serie.length - 1].dia)}</span>
      </div>
    </figure>
  );
};

// Lista ordenada con una barrita proporcional
const Ranking = ({ titulo, filas, total }) => {
  const max = Math.max(1, ...filas.map((f) => f.visitas));
  return (
    <section className={styles.tarjeta}>
      <h2>{titulo}</h2>
      {filas.length === 0 ? (
        <p className={styles.vacio}>Sin datos todavía.</p>
      ) : (
        <table className={styles.ranking}>
          <tbody>
            {filas.map((f) => (
              <tr key={String(f._id)}>
                <td className={styles.nombre}>
                  <span>{f._id ?? "¿?"}</span>
                  <span className={styles.pista} style={{ width: `${(f.visitas / max) * 100}%` }} />
                </td>
                <td className={styles.num}>{fmt.format(f.visitas)}</td>
                <td className={styles.pct}>{total ? `${Math.round((f.visitas / total) * 100)} %` : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
};

const Estadisticas = () => {
  const [clave, setClave] = useState(() => leer(CLAVE) || "");
  const [borrador, setBorrador] = useState("");
  const [dias, setDias] = useState(30);
  const [locales, setLocales] = useState(false);
  const [pedido, setPedido] = useState(0); // «Actualizar»
  const [estado, setEstado] = useState({});
  const zona = zonaNavegador();
  const consulta = `dias=${dias}&zona=${encodeURIComponent(zona)}${locales ? "&locales=1" : ""}`;
  const llave = `${clave}|${consulta}|${pedido}`;
  const cargando = estado.llave !== llave;

  useEffect(() => {
    let vigente = true;
    const listo = (e) => vigente && setEstado({ llave, ...e });
    fetch(`/api/stats?${consulta}`, { headers: clave ? { "x-stats-key": clave } : {}, cache: "no-store" })
      .then(async (r) => {
        const json = await r.json().catch(() => ({}));
        if (r.status === 401) return listo({ pideClave: true, error: clave ? "La clave no coincide." : null });
        if (!r.ok) return listo({ error: json.error || `Error ${r.status}` });
        listo({ datos: json });
      })
      .catch(() => listo({ error: "No se pudo conectar con el servidor." }));
    return () => {
      vigente = false;
    };
  }, [clave, consulta, llave]);

  const entrar = (e) => {
    e.preventDefault();
    guardar(CLAVE, borrador.trim());
    setClave(borrador.trim());
  };

  const salir = () => {
    guardar(CLAVE, "");
    setClave("");
    setBorrador("");
  };

  const { datos, error, pideClave } = estado;
  const hora = (f) =>
    new Date(f).toLocaleString("es-MX", { timeZone: zona, day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <div className={`contenedor ${styles.pagina}`}>
      <header className={styles.cabeza}>
        <h1>Estadísticas de visitas</h1>
        <div className={styles.controles}>
          <label>
            Periodo{" "}
            <select value={dias} onChange={(e) => setDias(Number(e.target.value))}>
              <option value={1}>Hoy y ayer</option>
              <option value={7}>7 días</option>
              <option value={30}>30 días</option>
              <option value={90}>90 días</option>
              <option value={365}>1 año</option>
            </select>
          </label>
          <label className={styles.check}>
            <input type="checkbox" checked={locales} onChange={(e) => setLocales(e.target.checked)} /> Incluir visitas locales y de vista previa
          </label>
          <button type="button" className={`${ui.btn} ${ui.btnGhost}`} onClick={() => setPedido((n) => n + 1)} disabled={cargando}>
            {cargando ? "Cargando…" : "Actualizar"}
          </button>
          {clave && (
            <button type="button" className={`${ui.btn} ${ui.btnGhost}`} onClick={salir}>
              Olvidar clave
            </button>
          )}
        </div>
      </header>

      {pideClave && (
        <form className={styles.tarjeta} onSubmit={entrar}>
          <h2>Clave de estadísticas</h2>
          <p className={styles.vacio}>Es el valor de la variable STATS_KEY. Se guarda solo en este navegador.</p>
          <div className={styles.fila}>
            <input type="password" value={borrador} onChange={(e) => setBorrador(e.target.value)} autoComplete="off" aria-label="Clave" />
            <button type="submit" className={`${ui.btn} ${ui.btnPrimary}`}>
              Entrar
            </button>
          </div>
        </form>
      )}

      {error && <p className={styles.error}>{error}</p>}

      {datos && (
        <>
          <div className={styles.cifras}>
            <div className={styles.cifra}>
              <span>Páginas vistas</span>
              <strong>{fmt.format(datos.total)}</strong>
            </div>
            <div className={styles.cifra}>
              <span>Visitantes (IP distintas)</span>
              <strong>{fmt.format(datos.visitantes)}</strong>
            </div>
            <div className={styles.cifra}>
              <span>Páginas por visitante</span>
              <strong>{datos.visitantes ? (datos.total / datos.visitantes).toFixed(1) : "0"}</strong>
            </div>
          </div>

          {dias > 1 && <PorDia datos={datos.porDia} dias={dias} />}

          <div className={styles.rejilla}>
            <Ranking titulo="Páginas" filas={datos.porRuta} total={datos.total} />
            <Ranking titulo="Ciudades" filas={datos.porCiudad} total={datos.total} />
            <Ranking titulo="Dispositivo" filas={datos.porTipo} total={datos.total} />
            <Ranking titulo="Sistema" filas={datos.porSO} total={datos.total} />
            <Ranking titulo="Navegador" filas={datos.porNavegador} total={datos.total} />
            <Ranking titulo="Llegaron desde" filas={datos.porReferente} total={datos.total} />
          </div>

          <section className={styles.tarjeta}>
            <h2>Últimas {datos.ultimas.length} visitas</h2>
            <p className={styles.vacio}>Horas en tu zona ({zona}); en la base se guardan en UTC.</p>
            <div className={styles.desliza}>
              <table className={styles.tabla}>
                <thead>
                  <tr>
                    <th>Hora</th>
                    <th>Página</th>
                    <th>Ciudad</th>
                    <th>Dispositivo</th>
                    <th>IP</th>
                    <th>Desde</th>
                  </tr>
                </thead>
                <tbody>
                  {datos.ultimas.map((v, i) => (
                    <tr key={i}>
                      <td>{hora(v.fecha)}</td>
                      <td className={styles.ruta}>{v.ruta}</td>
                      <td>{[v.ciudad, v.region, v.pais].filter(Boolean).join(", ") || "—"}</td>
                      <td>{v.dispositivo ? `${v.dispositivo.tipo} · ${v.dispositivo.so} · ${v.dispositivo.navegador}` : "—"}</td>
                      <td className={styles.ip}>{v.ip || "—"}</td>
                      <td>{v.referente || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default function PaginaStats() {
  // null en el servidor (no hay localStorage); en el navegador, true o false
  const permitida = useSyncExternalStore(
    sinCambios,
    () => leer(PUERTA) === "boolean_true",
    () => null,
  );

  if (permitida === false) return <PageNotFound />;
  return (
    <>
      <Seo title="Estadísticas" description="Herramienta interna." noIndex />
      {permitida && <Estadisticas />}
    </>
  );
}
