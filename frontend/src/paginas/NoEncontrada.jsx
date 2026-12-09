import { Link } from 'react-router-dom';
import { useSesion } from '../contexto/SesionContexto';

export default function NoEncontrada() {
  const { estaAutenticado } = useSesion();

  return (
    <div style={{ padding: '80px 24px', textAlign: 'center' }}>
      <h1 style={{ fontSize: 42, letterSpacing: '-0.03em' }}>404</h1>
      <p style={{ color: '#746452', marginTop: 8, marginBottom: 24 }}>
        La página que buscás no existe.
      </p>
      <Link className="boton boton-primario" to={estaAutenticado ? '/' : '/login'}>
        {estaAutenticado ? 'Ir al dashboard' : 'Ir al login'}
      </Link>
    </div>
  );
}
