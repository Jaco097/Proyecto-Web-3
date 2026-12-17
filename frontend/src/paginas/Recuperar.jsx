// TODO [Punto 12] UI de recuperación de contraseña con código de verificación por correo (usa servicios/auth.js, recuperacionControlador.js).
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import * as authServicio from '../servicios/auth';
import { useSesion } from '../contexto/SesionContexto';
import Boton from '../componentes/ui/Boton';
import Campo from '../componentes/ui/Campo';
import Alerta from '../componentes/ui/Alerta';

export default function Recuperar() {
  const { estaAutenticado } = useSesion();
  const navegar = useNavigate();

  const [paso, setPaso] = useState(1);
  const [email, setEmail] = useState('');
  const [captcha, setCaptcha] = useState(null);
  const [respuesta, setRespuesta] = useState('');
  const [codigo, setCodigo] = useState('');
  const [password, setPassword] = useState('');
  const [repetir, setRepetir] = useState('');
  const [mensaje, setMensaje] = useState('');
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

  async function pedirCodigo(evento) {
    evento.preventDefault();
    setError('');

    if (!captcha) {
      setError('El CAPTCHA todavía no cargó.');
      return;
    }

    setCargando(true);
    try {
      const resultado = await authServicio.olvidar({
        email: email.trim(),
        captcha_id: captcha.id,
        captcha_respuesta: Number(respuesta),
      });

      setCodigo(resultado.codigo || '');
      setMensaje(
        resultado.codigo
          ? 'Modo sin SMTP: código generado y cargado abajo.'
          : resultado.mensaje
      );
      setPaso(2);
    } catch (fallo) {
      setError(fallo.message);
      await nuevoCaptcha();
    } finally {
      setCargando(false);
    }
  }

  async function cambiarPassword(evento) {
    evento.preventDefault();
    setError('');

    if (!/^\d{6}$/.test(codigo.trim())) {
      setError('El código de verificación debe tener 6 dígitos.');
      return;
    }

    if (password !== repetir) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setCargando(true);
    try {
      await authServicio.restablecer({
        email: email.trim(),
        codigo: codigo.trim(),
        password,
      });
      setMensaje('Contraseña actualizada. Ya podés iniciar sesión.');
      setPaso(3);
    } catch (fallo) {
      setError(fallo.message);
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
            Recuperá el acceso al taller de diseño y creación. El código vence a
            los 30 minutos y sirve una sola vez.
          </p>
        </div>
        <small style={{ color: '#d6c5ab' }}>
          Atelier Brynovan · Diseñamos juntas, construimos contigo
        </small>
      </section>

      <section className="acceso-panel">
        <div className="acceso-caja">
          <h1>Recuperar contraseña</h1>
          <p>
            {paso === 1 && 'Paso 1: ingresá tu email para recibir el código de verificación.'}
            {paso === 2 && 'Paso 2: ingresá el código de 6 dígitos que enviamos a tu correo y elegí una contraseña nueva.'}
            {paso === 3 && 'Listo, la contraseña fue actualizada.'}
          </p>

          {error && <Alerta tipo="error">{error}</Alerta>}
          {mensaje && <Alerta tipo="info">{mensaje}</Alerta>}

          {paso === 1 && (
            <form onSubmit={pedirCodigo}>
              <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
                <Campo etiqueta="Email" requerido>
                  <input
                    className="input"
                    type="email"
                    value={email}
                    onChange={(evento) => setEmail(evento.target.value)}
                    placeholder="duenio@atelierbrynovan.com"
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

              <div className="form-acciones">
                <Boton tipo="submit" cargando={cargando}>
                  Enviar código
                </Boton>
              </div>
            </form>
          )}

          {paso === 2 && (
            <form onSubmit={cambiarPassword}>
              <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
                <Campo
                  etiqueta="Código de verificación"
                  requerido
                  ayuda="Revisá tu bandeja de entrada o carpeta de spam."
                >
                  <input
                    className="input"
                    inputMode="numeric"
                    maxLength={6}
                    value={codigo}
                    onChange={(evento) =>
                      setCodigo(evento.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="6 dígitos (ej: 123456)"
                    required
                  />
                </Campo>

                <Campo
                  etiqueta="Nueva contraseña"
                  requerido
                  ayuda="Mínimo 8 caracteres; mejor si tiene mayúscula, número y símbolo."
                >
                  <input
                    className="input"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(evento) => setPassword(evento.target.value)}
                    required
                  />
                </Campo>

                <Campo etiqueta="Repetir contraseña" requerido>
                  <input
                    className="input"
                    type="password"
                    autoComplete="new-password"
                    value={repetir}
                    onChange={(evento) => setRepetir(evento.target.value)}
                    required
                  />
                </Campo>
              </div>

              <div className="form-acciones">
                <Boton
                  variante="secundario"
                  onClick={() => {
                    setError('');
                    setMensaje('');
                    setPaso(1);
                    nuevoCaptcha();
                  }}
                  disabled={cargando}
                >
                  Volver
                </Boton>
                <Boton tipo="submit" cargando={cargando}>
                  Cambiar contraseña
                </Boton>
              </div>
            </form>
          )}

          {paso === 3 && (
            <div className="form-acciones">
              <Boton onClick={() => navegar('/login')}>Ir al login</Boton>
            </div>
          )}

          {paso !== 3 && (
            <div className="acceso-pie">
              <Link to="/login">Volver al inicio de sesión</Link>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
