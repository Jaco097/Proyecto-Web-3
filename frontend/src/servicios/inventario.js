import { pedir, query } from './api';

export const kardex = (id, params) =>
  pedir(`/productos/${id}/inventario${query(params)}`);

export const registrar = (id, datos) =>
  pedir(`/productos/${id}/inventario`, { metodo: 'POST', cuerpo: datos });

export const alertas = () => pedir('/inventario/alertas');
