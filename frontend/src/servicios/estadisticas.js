import { pedir, query } from './api';

export const ventas = (params) =>
  pedir(`/estadisticas/ventas${query(params)}`);
