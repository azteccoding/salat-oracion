import BotonJutba from "./BotonJutba";
import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";
import RegistroVisita from "./RegistroVisita";
import TemaSegunRezo from "./TemaSegunRezo";

const Layout = ({ children }) => (
  <>
    <a href="#contenido" className="sr-only">
      Saltar al contenido
    </a>
    <SiteHeader />
    <main id="contenido">{children}</main>
    <SiteFooter />
    {/* Botón flotante de la juṭba: en todas las páginas, solo los viernes (hora de México) */}
    <BotonJutba />
    {/* Tema claro del fin del fajr (šurūq) a la ʿatama; oscuro el resto de la noche */}
    <TemaSegunRezo />
    {/* Cuenta la página vista (colección "stats"); no hace esperar a nadie */}
    <RegistroVisita />
  </>
);

export default Layout;
