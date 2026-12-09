import { LogOut, Menu } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useSesion } from '../../contexto/SesionContexto';

export default function Encabezado({ onAbrirMenu, mostrarBotonMenu = false }) {
  const { usuario, cerrarSesion } = useSesion();
  const navegar = useNavigate();

  function salir() {
    cerrarSesion();
    navegar('/login', { replace: true });
  }

  return (
    <header className="encabezado">
      <div className="encabezado-izq">
        <button
          type="button"
          className={`boton-icono boton-menu ${mostrarBotonMenu ? 'visible' : ''}`.trim()}
          onClick={onAbrirMenu}
          aria-label="Abrir menú"
        >
          <Menu size={20} />
        </button>
        <span className="encabezado-titulo">
          Atelier Brynovan · Gestión del taller
        </span>
      </div>

      <div className="encabezado-usuario">
        <div className="usuario-datos">
          <strong>{usuario?.email}</strong>
          <span>{usuario?.rol}</span>
        </div>
        <button
          type="button"
          className="boton boton-secundario boton-chico"
          onClick={salir}
        >
          <LogOut size={15} />
          Salir
        </button>
      </div>
    </header>
  );
}
