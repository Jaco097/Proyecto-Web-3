import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as authServicio from '../servicios/auth';
import { configurarAlExpirar, configurarToken } from '../servicios/api';

const CLAVE = 'tiendapo_sesion';
const SesionContexto = createContext(null);

function leerSesion() {
  try {
    const guardado = localStorage.getItem(CLAVE);
    return guardado ? JSON.parse(guardado) : null;
  } catch {
    return null;
  }
}

export function SesionProvider({ children }) {
  const [sesion, setSesion] = useState(() => {
    const inicial = leerSesion();
    configurarToken(inicial?.token ?? null);
    return inicial;
  });

  useEffect(() => {
    configurarToken(sesion?.token ?? null);
  }, [sesion]);

  function iniciarSesion(token, usuario) {
    const nueva = { token, usuario };
    configurarToken(token);
    setSesion(nueva);
    localStorage.setItem(CLAVE, JSON.stringify(nueva));
  }

  const cerrarSesion = useCallback(({ avisar = true } = {}) => {
    if (avisar) {
      authServicio.logout().catch(() => {});
    }
    configurarToken(null);
    setSesion(null);
    localStorage.removeItem(CLAVE);
  }, []);

  useEffect(() => {
    configurarAlExpirar(() => cerrarSesion({ avisar: false }));
    return () => configurarAlExpirar(null);
  }, [cerrarSesion]);

  const actualizarUsuario = useCallback((usuario) => {
    setSesion((actual) => {
      if (!actual) return actual;
      const nueva = { ...actual, usuario };
      localStorage.setItem(CLAVE, JSON.stringify(nueva));
      return nueva;
    });
  }, []);

  const valor = {
    sesion,
    token: sesion?.token ?? null,
    usuario: sesion?.usuario ?? null,
    estaAutenticado: Boolean(sesion?.token),
    iniciarSesion,
    cerrarSesion,
    actualizarUsuario,
  };

  return (
    <SesionContexto.Provider value={valor}>{children}</SesionContexto.Provider>
  );
}

export function useSesion() {
  const contexto = useContext(SesionContexto);
  if (!contexto) {
    throw new Error('useSesion debe usarse dentro de un SesionProvider');
  }
  return contexto;
}
