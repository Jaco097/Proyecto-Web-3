import { pedir, query } from './api';

export const listar = (params) => pedir(`/productos${query(params)}`);

export const obtener = (id) => pedir(`/productos/${id}`);

export const crear = (datos) =>
  pedir('/productos', { metodo: 'POST', cuerpo: datos });

export const actualizar = (id, datos) =>
  pedir(`/productos/${id}`, { metodo: 'PUT', cuerpo: datos });

export const eliminar = (id) =>
  pedir(`/productos/${id}`, { metodo: 'DELETE' });
