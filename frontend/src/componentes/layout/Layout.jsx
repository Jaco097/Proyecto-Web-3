import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import BarraLateral from './BarraLateral';
import Encabezado from './Encabezado';

export default function Layout() {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [sidebarCerrada, setSidebarCerrada] = useState(false);

  function esMovil() {
    return typeof window !== 'undefined' && window.innerWidth <= 900;
  }

  function abrirMenu() {
    if (esMovil()) {
      setMenuAbierto(true);
    } else {
      setSidebarCerrada(false);
    }
  }

  function cerrarMenu() {
    if (esMovil()) {
      setMenuAbierto(false);
    } else {
      setSidebarCerrada(true);
    }
  }

  return (
    <div className="app">
      <BarraLateral
        abierta={menuAbierto}
        cerrada={sidebarCerrada}
        onCerrar={cerrarMenu}
        onNavegar={() => setMenuAbierto(false)}
      />

      {menuAbierto && (
        <div className="fondo-menu" onClick={() => setMenuAbierto(false)} />
      )}

      <div className={`contenido ${sidebarCerrada ? 'sin-sidebar' : ''}`.trim()}>
        <Encabezado
          onAbrirMenu={abrirMenu}
          mostrarBotonMenu={sidebarCerrada}
        />
        <main className="principal">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
