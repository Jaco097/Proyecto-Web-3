// TODO [Punto 2] Menú lateral de navegación (usa Layout.jsx, Encabezado.jsx, global.css).
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Package, Receipt, Settings, X } from 'lucide-react';
import { useSesion } from '../../contexto/SesionContexto';

// TODO: [02] Menú de navegación lateral adaptable según rol y colapsable
export default function BarraLateral({ abierta, cerrada, onCerrar, onNavegar }) {
  const { usuario } = useSesion();
  const esAdmin = usuario?.rol === 'admin';

  const enlaces = [
    { a: '/', texto: 'Dashboard', icono: LayoutDashboard, soloAdmin: true },
    { a: '/productos', texto: 'Productos', icono: Package, soloAdmin: true },
    { a: '/facturas', texto: 'Facturas', icono: Receipt, soloAdmin: false },
    { a: '/ajustes', texto: 'Ajustes', icono: Settings, soloAdmin: true },
  ].filter((enlace) => !enlace.soloAdmin || esAdmin);

  return (
    <aside
      className={`sidebar ${abierta ? 'abierta' : ''} ${cerrada ? 'cerrada' : ''}`.trim()}
    >
      <div className="sidebar-marca">
        <div className="sidebar-logo">
          <img src="/logo-atelier.jpg" alt="Atelier Brynovan" />
        </div>
        <div>
          <strong>Atelier Brynovan</strong>
          <span>Taller de diseño y creación</span>
        </div>
        <button
          type="button"
          className="boton-icono boton-menu-cerrar"
          onClick={onCerrar}
          aria-label="Cerrar menú"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="sidebar-nav">
        {enlaces.map(({ a, texto, icono: Icono }) => (
          <NavLink
            key={a}
            to={a}
            end={a === '/'}
            className={({ isActive }) =>
              `sidebar-enlace ${isActive ? 'activo' : ''}`.trim()
            }
            onClick={onNavegar}
          >
            <Icono size={18} />
            {texto}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-pie">
        Atelier Brynovan · Diseñamos juntas, construimos contigo
      </div>
    </aside>
  );
}
