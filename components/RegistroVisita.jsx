import { useRouter } from "next/router";
import { useEffect } from "react";

// Registra cada página vista en MongoDB (colección "stats") a través de
// /api/visita. Usa navigator.sendBeacon: el navegador lo manda en segundo
// plano y la página no espera nada. La página /stats no se cuenta.
const enviar = (ruta, referente) => {
  if (ruta.startsWith("/stats")) return;
  try {
    const datos = JSON.stringify({ ruta, referente: referente || null });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/visita", datos);
    else fetch("/api/visita", { method: "POST", body: datos, keepalive: true }).catch(() => {});
  } catch {
    // nunca debe afectar al sitio
  }
};

// Evita contar dos veces la primera página (React en modo estricto monta dos veces en local)
let primeraEnviada = false;

const RegistroVisita = () => {
  const router = useRouter();

  useEffect(() => {
    if (!router.isReady) return;
    // Primera página: con el sitio de donde llegó (Google, Facebook…)
    if (!primeraEnviada) {
      primeraEnviada = true;
      enviar(router.asPath.split(/[?#]/)[0], document.referrer);
    }
    // Las siguientes, al navegar dentro del sitio
    const alCambiar = (url, { shallow }) => !shallow && enviar(url.split(/[?#]/)[0]);
    router.events.on("routeChangeComplete", alCambiar);
    return () => router.events.off("routeChangeComplete", alCambiar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady]);

  return null;
};

export default RegistroVisita;
