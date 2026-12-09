// Cliente de la API: agrega el token y normaliza los errores.

const BASE = '/api';

let tokenActual = null;
let alExpirarSesion = null;

export function configurarToken(token) {
  tokenActual = token || null;
}

export function configurarAlExpirar(callback) {
  alExpirarSesion = typeof callback === 'function' ? callback : null;
}

export class ErrorApi extends Error {
  constructor(mensaje, status = 0, datos = null) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.status = status;
    this.datos = datos;
  }
}

export async function pedir(ruta, { metodo = 'GET', cuerpo, sinToken = false } = {}) {
  const encabezados = {};

  if (cuerpo !== undefined) {
    encabezados['Content-Type'] = 'application/json';
  }
  if (!sinToken && tokenActual) {
    encabezados.Authorization = `Bearer ${tokenActual}`;
  }

  let respuesta;
  try {
    respuesta = await fetch(`${BASE}${ruta}`, {
      method: metodo,
      headers: encabezados,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
  } catch {
    throw new ErrorApi(
      'No se pudo conectar con el servidor. ¿Está corriendo la API en el puerto 3000?',
      0
    );
  }

  if (respuesta.status === 204) return null;

  const tipo = respuesta.headers.get('content-type') || '';
  const datos = tipo.includes('application/json')
    ? await respuesta.json().catch(() => null)
    : await respuesta.text();

  if (!respuesta.ok) {
    if (respuesta.status === 401 && !sinToken && alExpirarSesion) {
      alExpirarSesion();
    }
    const mensaje =
      datos?.error ||
      (Array.isArray(datos?.errores) ? datos.errores.join('. ') : null) ||
      `Error ${respuesta.status}`;
    throw new ErrorApi(mensaje, respuesta.status, datos);
  }

  return datos;
}

export function query(params = {}) {
  const partes = new URLSearchParams();
  Object.entries(params).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== '') {
      partes.set(clave, valor);
    }
  });
  const texto = partes.toString();
  return texto ? `?${texto}` : '';
}
