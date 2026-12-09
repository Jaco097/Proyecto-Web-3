import { pedir, query } from './api';

export const captcha = () => pedir('/auth/captcha', { sinToken: true });

export const login = (datos) =>
  pedir('/auth/login', { metodo: 'POST', cuerpo: datos, sinToken: true });

export const registro = (datos) =>
  pedir('/auth/registro', { metodo: 'POST', cuerpo: datos, sinToken: true });

export const me = () => pedir('/auth/me');

export const cambiarEmail = (datos) =>
  pedir('/auth/email', { metodo: 'PUT', cuerpo: datos });

export const cambiarPassword = (datos) =>
  pedir('/auth/password', { metodo: 'PUT', cuerpo: datos });

export const logout = () => pedir('/auth/logout', { metodo: 'POST' });

export const logs = (params) => pedir(`/auth/logs${query(params)}`);

export const ajustes = () => pedir('/auth/admin/ajustes');

export const olvidar = (datos) =>
  pedir('/auth/olvidar', { metodo: 'POST', cuerpo: datos, sinToken: true });

export const restablecer = (datos) =>
  pedir('/auth/restablecer', { metodo: 'POST', cuerpo: datos, sinToken: true });
