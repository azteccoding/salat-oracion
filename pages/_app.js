import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4";
import "@fontsource-variable/source-serif-4/wght-italic.css";
import "@fontsource/amiri/400.css";
import "@fontsource/amiri/700.css";
import "@fontsource/aref-ruqaa/700.css";
import "../styles/globals.css";
import { Analytics } from "@vercel/analytics/next";
import Layout from "@/components/Layout";

function MyApp({ Component, pageProps }) {
  return (
    <Layout>
      <Component {...pageProps} />
      {/* Vercel Web Analytics (se activa en Vercel → Analytics) */}
      <Analytics />
    </Layout>
  );
}

export default MyApp;
