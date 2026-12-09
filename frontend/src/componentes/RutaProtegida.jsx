import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSesion } from '../contexto/SesionContexto';

// Si no hay sesión manda a /login. Si se piden roles y no coincide, a /facturas.
export default function RutaProtegida({ roles, children }) {
  const { estaAutenticado, usuario } = useSesion();
  const ubicacion = useLocation();

  if (!estaAutenticado) {
    return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />;
  }

  if (roles && !roles.includes(usuario?.rol)) {
    return <Navigate to="/facturas" replace />;
  }

  return children ?? <Outlet />;
}
