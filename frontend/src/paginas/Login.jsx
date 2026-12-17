// TODO [Punto 10] Login y registro con CAPTCHA y JWT.
import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { KeyRound, ShieldCheck, Sparkles } from 'lucide-react';
import * as authServicio from '../servicios/auth';
import { useSesion } from '../contexto/SesionContexto';
import Boton from '../componentes/ui/Boton';
import Campo from '../componentes/ui/Campo';
import Alerta from '../componentes/ui/Alerta';

export default function Login() {
  const { estaAutenticado, iniciarSesion } = useSesion();
  const navegar = useNavigate();
  const ubicacion = useLocation();

  const [modo, setModo] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [captcha, setCaptcha] = useState(null);
  const [respuesta, setRespuesta] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function nuevoCaptcha() {
    try {
      setCaptcha(await authServicio.captcha());
      setRespuesta('');
    } catch (fallo) {
      setError(fallo.message);
    }
  }

  useEffect(() => {
    nuevoCaptcha();
  }, []);

  if (estaAutenticado) {
    return <Navigate to="/" replace />;
  }

  function cambiarModo(nuevo) {
    setModo(nuevo);
    setError('');
    nuevoCaptcha();
  }

  async function enviar(evento) {
    evento.preventDefault();
    setError('');

    if (!captcha) {
      setError('El CAPTCHA todavía no cargó, esperá un segundo.');
      return;
    }

    setCargando(true);
    try {
      const datos = {
        email: email.trim(),
        password,
        captcha_id: captcha.id,
        captcha_respuesta: Number(respuesta),
      };

      const resultado =
        modo === 'login'
          ? await authServicio.login(datos)
          : await authServicio.registro(datos);

      iniciarSesion(resultado.token, resultado.usuario);
      navegar(ubicacion.state?.desde || '/', { replace: true });
    } catch (fallo) {
      let mensaje = fallo.message;
      if (fallo.datos?.intentos_restantes !== undefined) {
        mensaje += ` Te quedan ${fallo.datos.intentos_restantes} intento(s).`;
      }
      if (fallo.datos?.minutos_restantes !== undefined) {
        mensaje += ` Esperá ${fallo.datos.minutos_restantes} minuto(s).`;
      }
      setError(mensaje);
      await nuevoCaptcha();
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="acceso">
      <section className="acceso-marca">
        <div>
          <div className="acceso-logo-marco">
            <img src="/logo-atelier.jpg" alt="Logo Atelier Brynovan" />
          </div>
          <div className="logo">Atelier Brynovan</div>
          <p>
            Un atelier es un taller de creación y estudio profesional donde las
            ideas toman forma: un espacio dedicado al diseño, la arquitectura,
            el ploteo y la elaboración artesanal y técnica de cada proyecto.
          </p>

          <div className="acceso-puntos">
            <div className="acceso-punto">
              <Sparkles size={17} /> Diseñamos juntas, construimos contigo
            </div>
            <div className="acceso-punto">
              <ShieldCheck size={17} /> Gestión del taller: stock, servicios y PDF
            </div>
            <div className="acceso-punto">
              <KeyRound size={17} /> Acceso protegido con JWT y CAPTCHA
            </div>
          </div>
        </div>
        <small style={{ color: '#d6c5ab' }}>
          Atelier Brynovan · Taller de diseño y creación
        </small>
      </section>

      <section className="acceso-panel">
        <div className="acceso-caja">
          <div className="pestanas">
            <button
              type="button"
              className={modo === 'login' ? 'activa' : ''}
              onClick={() => cambiarModo('login')}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              className={modo === 'registro' ? 'activa' : ''}
              onClick={() => cambiarModo('registro')}
            >
              Crear cuenta inicial
            </button>
          </div>

          <h1>{modo === 'login' ? 'Bienvenido' : 'Primera configuración'}</h1>
          <p>
            {modo === 'login'
              ? 'Ingresá con tu email y contraseña.'
              : 'Solo funciona si todavía no existe ningún usuario. Se crea como administrador.'}
          </p>

          {error && <Alerta tipo="error">{error}</Alerta>}

          <form onSubmit={enviar}>
            <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
              <Campo etiqueta="Email" requerido>
                <input
                  className="input"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(evento) => setEmail(evento.target.value)}
                  placeholder="duenio@atelierbrynovan.com"
                  required
                />
              </Campo>

              <Campo
                etiqueta="Contraseña"
                requerido
                ayuda={
                  modo === 'registro'
                    ? 'Mínimo 8 caracteres; mejor si tiene mayúscula, número y símbolo.'
                    : undefined
                }
              >
                <input
                  className="input"
                  type="password"
                  autoComplete={
                    modo === 'login' ? 'current-password' : 'new-password'
                  }
                  value={password}
                  onChange={(evento) => setPassword(evento.target.value)}
                  required
                />
              </Campo>

              <Campo etiqueta="CAPTCHA" requerido>
                <div className="captcha-caja">
                  <span className="captcha-pregunta">
                    {captcha ? captcha.pregunta : 'Cargando...'}
                  </span>
                  <input
                    className="input"
                    type="number"
                    inputMode="numeric"
                    style={{ width: 90 }}
                    value={respuesta}
                    onChange={(evento) => setRespuesta(evento.target.value)}
                    placeholder="?"
                    required
                  />
                  <button
                    type="button"
                    className="boton-icono"
                    onClick={nuevoCaptcha}
                    title="Pedir otro CAPTCHA"
                  >
                    ↻
                  </button>
                </div>
              </Campo>
            </div>

            <div className="form-acciones" style={{ justifyContent: 'stretch' }}>
              <Boton
                tipo="submit"
                cargando={cargando}
                className="ancho-total"
                style={{ width: '100%' }}
              >
                {modo === 'login' ? 'Entrar' : 'Crear administrador'}
              </Boton>
            </div>
          </form>

          <div className="acceso-pie">
            <Link to="/recuperar">¿Olvidaste tu contraseña?</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
