import { useEffect, useState } from 'react';
import { KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import * as authServicio from '../servicios/auth';
import { useSesion } from '../contexto/SesionContexto';
import { fecha } from '../utilidades/formato';
import Boton from '../componentes/ui/Boton';
import Tarjeta from '../componentes/ui/Tarjeta';
import Campo from '../componentes/ui/Campo';
import Tabla from '../componentes/ui/Tabla';
import Alerta from '../componentes/ui/Alerta';
import Cargando from '../componentes/ui/Cargando';
import Modal from '../componentes/ui/Modal';

const ETIQUETAS_EVENTO = {
  ingreso: ['badge-verde', 'Ingreso'],
  salida: ['badge-gris', 'Salida'],
  fallido: ['badge-rojo', 'Intento fallido'],
  bloqueado: ['badge-ambar', 'Bloqueado'],
  recuperacion: ['badge-azul', 'Recuperación'],
};

export default function Ajustes() {
  const { usuario, iniciarSesion, actualizarUsuario } = useSesion();

  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const [logs, setLogs] = useState([]);
  const [cargandoLogs, setCargandoLogs] = useState(true);

  const [modalEmail, setModalEmail] = useState(false);
  const [nuevoEmail, setNuevoEmail] = useState('');
  const [passwordEmail, setPasswordEmail] = useState('');
  const [errorEmail, setErrorEmail] = useState('');
  const [guardandoEmail, setGuardandoEmail] = useState(false);

  const [modalPassword, setModalPassword] = useState(false);
  const [passwordActual, setPasswordActual] = useState('');
  const [passwordNueva, setPasswordNueva] = useState('');
  const [repetirPassword, setRepetirPassword] = useState('');
  const [errorPassword, setErrorPassword] = useState('');
  const [sugerenciasPassword, setSugerenciasPassword] = useState([]);
  const [guardandoPassword, setGuardandoPassword] = useState(false);

  useEffect(() => {
    let activo = true;

    async function cargarTodo() {
      setCargando(true);
      setError('');
      try {
        const [ajustes, perfil] = await Promise.all([
          authServicio.ajustes(),
          authServicio.me(),
        ]);
        if (!activo) return;
        setDatos(ajustes);
        if (perfil) {
          actualizarUsuario(perfil);
        }
      } catch (fallo) {
        if (!activo) return;
        setError(fallo.message);
      } finally {
        if (activo) setCargando(false);
      }
    }

    async function cargarLogs() {
      try {
        const respuesta = await authServicio.logs({ limit: 10 });
        if (!activo) return;
        setLogs(respuesta.logs || []);
      } catch {
        // Los logs son informativos; si fallan no rompemos el panel.
      } finally {
        if (activo) setCargandoLogs(false);
      }
    }

    cargarTodo();
    cargarLogs();

    return () => {
      activo = false;
    };
  }, [actualizarUsuario]);

  function abrirModalEmail() {
    setNuevoEmail('');
    setPasswordEmail('');
    setErrorEmail('');
    setModalEmail(true);
  }

  function abrirModalPassword() {
    setPasswordActual('');
    setPasswordNueva('');
    setRepetirPassword('');
    setErrorPassword('');
    setSugerenciasPassword([]);
    setModalPassword(true);
  }

  async function guardarEmail(evento) {
    evento.preventDefault();
    setErrorEmail('');
    setAviso('');

    const correoLimpio = nuevoEmail.trim().toLowerCase();
    if (!correoLimpio) {
      setErrorEmail('Ingresá el nuevo correo.');
      return;
    }
    if (correoLimpio === usuario?.email?.toLowerCase()) {
      setErrorEmail('El nuevo correo debe ser diferente al actual.');
      return;
    }

    setGuardandoEmail(true);
    try {
      const resultado = await authServicio.cambiarEmail({
        email: correoLimpio,
        password_actual: passwordEmail,
      });
      iniciarSesion(resultado.token, resultado.usuario);
      setModalEmail(false);
      setAviso('Correo actualizado correctamente.');
    } catch (fallo) {
      setErrorEmail(fallo.message);
    } finally {
      setGuardandoEmail(false);
    }
  }

  async function guardarPassword(evento) {
    evento.preventDefault();
    setErrorPassword('');
    setSugerenciasPassword([]);
    setAviso('');

    if (passwordNueva !== repetirPassword) {
      setErrorPassword('Las contraseñas nuevas no coinciden.');
      return;
    }
    if (passwordNueva === passwordActual) {
      setErrorPassword('La nueva contraseña debe ser diferente a la actual.');
      return;
    }

    setGuardandoPassword(true);
    try {
      await authServicio.cambiarPassword({
        password_actual: passwordActual,
        password_nueva: passwordNueva,
      });
      setModalPassword(false);
      setAviso('Contraseña actualizada correctamente.');
    } catch (fallo) {
      setErrorPassword(fallo.message);
      if (Array.isArray(fallo.datos?.sugerencias)) {
        setSugerenciasPassword(fallo.datos.sugerencias);
      }
    } finally {
      setGuardandoPassword(false);
    }
  }

  const columnasLogs = [
    {
      clave: 'creado_en',
      titulo: 'Fecha',
      render: (registro) => <span>{fecha(registro.creado_en)}</span>,
    },
    {
      clave: 'evento',
      titulo: 'Evento',
      alinear: 'centro',
      render: (registro) => {
        const [clase, texto] =
          ETIQUETAS_EVENTO[registro.evento] || ['badge-gris', registro.evento];
        return <span className={`badge ${clase}`}>{texto}</span>;
      },
    },
    { clave: 'email', titulo: 'Email' },
    { clave: 'ip', titulo: 'IP' },
    { clave: 'navegador', titulo: 'Navegador' },
  ];

  return (
    <>
      <div className="pagina-cabecera">
        <div>
          <h1>Ajustes</h1>
          <p>Configuración del panel y datos de la cuenta.</p>
        </div>
      </div>

      {error && <Alerta tipo="error">{error}</Alerta>}
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}

      <div className="grid-dos">
        <div>
          <Tarjeta titulo="Mi cuenta">
            <div className="resumen-carrito">
              <div className="factura-linea">
                <span>Email</span>
                <strong>{usuario?.email}</strong>
              </div>
              <div className="factura-linea">
                <span>Rol</span>
                <span>{usuario?.rol}</span>
              </div>
              <div className="factura-linea">
                <span>ID</span>
                <span>{usuario?.id}</span>
              </div>
            </div>

            <div className="acciones" style={{ marginTop: 14 }}>
              <Boton variante="secundario" onClick={abrirModalEmail}>
                <Mail size={15} /> Cambiar correo
              </Boton>
              <Boton variante="secundario" onClick={abrirModalPassword}>
                <Lock size={15} /> Cambiar contraseña
              </Boton>
            </div>
          </Tarjeta>

          <div style={{ height: 16 }} />

          <Tarjeta titulo="Seguridad y sesión">
            {cargando ? (
              <Cargando texto="Cargando configuración..." />
            ) : datos ? (
              <div className="resumen-carrito">
                <div className="factura-linea">
                  <span>
                    <KeyRound size={13} style={{ verticalAlign: -2 }} /> Máximo de
                    intentos fallidos
                  </span>
                  <strong>{datos.cuenta?.max_intentos}</strong>
                </div>
                <div className="factura-linea">
                  <span>
                    <ShieldCheck size={13} style={{ verticalAlign: -2 }} /> Bloqueo
                    temporal (minutos)
                  </span>
                  <strong>{datos.cuenta?.bloqueo_minutos}</strong>
                </div>
                <div className="factura-linea">
                  <span>Expiración del token (horas)</span>
                  <strong>{datos.token?.expira}</strong>
                </div>
                <div className="factura-linea">
                  <span>Token de recuperación (minutos)</span>
                  <strong>{datos.recuperacion?.minutos}</strong>
                </div>
                <div className="factura-linea">
                  <span>Muestra el token en pantalla</span>
                  <strong>{datos.recuperacion?.mostrar_token ? 'Sí' : 'No'}</strong>
                </div>
              </div>
            ) : null}
          </Tarjeta>
        </div>

        <Tarjeta titulo="Actividad reciente">
          {cargandoLogs ? (
            <Cargando texto="Cargando actividad..." />
          ) : (
            <Tabla
              columnas={columnasLogs}
              filas={logs}
              vacio="Sin actividad registrada todavía."
            />
          )}
        </Tarjeta>
      </div>

      <Modal
        abierto={modalEmail}
        titulo="Cambiar correo"
        onCerrar={() => !guardandoEmail && setModalEmail(false)}
        ancho={460}
      >
        {errorEmail && <Alerta tipo="error">{errorEmail}</Alerta>}

        <form onSubmit={guardarEmail}>
          <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
            <Campo etiqueta="Correo actual">
              <input
                className="input"
                type="email"
                value={usuario?.email || ''}
                disabled
              />
            </Campo>

            <Campo etiqueta="Nuevo correo" requerido>
              <input
                className="input"
                type="email"
                autoComplete="email"
                value={nuevoEmail}
                onChange={(evento) => setNuevoEmail(evento.target.value)}
                placeholder="nuevo@atelierbrynovan.com"
                required
              />
            </Campo>

            <Campo
              etiqueta="Contraseña actual"
              requerido
              ayuda="Necesaria para confirmar el cambio."
            >
              <input
                className="input"
                type="password"
                autoComplete="current-password"
                value={passwordEmail}
                onChange={(evento) => setPasswordEmail(evento.target.value)}
                required
              />
            </Campo>
          </div>

          <div className="form-acciones">
            <Boton
              variante="secundario"
              onClick={() => setModalEmail(false)}
              disabled={guardandoEmail}
            >
              Cancelar
            </Boton>
            <Boton tipo="submit" cargando={guardandoEmail}>
              Guardar correo
            </Boton>
          </div>
        </form>
      </Modal>

      <Modal
        abierto={modalPassword}
        titulo="Cambiar contraseña"
        onCerrar={() => !guardandoPassword && setModalPassword(false)}
        ancho={460}
      >
        {errorPassword && (
          <Alerta tipo="error">
            <div>{errorPassword}</div>
            {sugerenciasPassword.length > 0 && (
              <ul>
                {sugerenciasPassword.map((sugerencia) => (
                  <li key={sugerencia}>{sugerencia}</li>
                ))}
              </ul>
            )}
          </Alerta>
        )}

        <form onSubmit={guardarPassword}>
          <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
            <Campo etiqueta="Contraseña actual" requerido>
              <input
                className="input"
                type="password"
                autoComplete="current-password"
                value={passwordActual}
                onChange={(evento) => setPasswordActual(evento.target.value)}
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
                value={passwordNueva}
                onChange={(evento) => setPasswordNueva(evento.target.value)}
                required
              />
            </Campo>

            <Campo etiqueta="Repetir nueva contraseña" requerido>
              <input
                className="input"
                type="password"
                autoComplete="new-password"
                value={repetirPassword}
                onChange={(evento) => setRepetirPassword(evento.target.value)}
                required
              />
            </Campo>
          </div>

          <div className="form-acciones">
            <Boton
              variante="secundario"
              onClick={() => setModalPassword(false)}
              disabled={guardandoPassword}
            >
              Cancelar
            </Boton>
            <Boton tipo="submit" cargando={guardandoPassword}>
              Guardar contraseña
            </Boton>
          </div>
        </form>
      </Modal>
    </>
  );
}
