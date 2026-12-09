import { pedir, query } from './api';

export const listar = (params) => pedir(`/facturas${query(params)}`);

export const obtener = (id) => pedir(`/facturas/${id}`);

export const crear = (datos) =>
  pedir('/facturas', { metodo: 'POST', cuerpo: datos });

export const anular = (id) =>
  pedir(`/facturas/${id}/anular`, { metodo: 'PUT' });

export const urlPdf = (id) => `/api/facturas/${id}/pdf`;
