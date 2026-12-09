const facturaModelo = require('../modelos/facturaModelo');
const { generarFacturaPDF } = require('../utilidades/pdf');

const ESTADOS = ['emitida', 'anulada'];

function idValido(valor) {
  return /^\d+$/.test(valor) ? Number(valor) : null;
}

function numeroValido(valor) {
  if (
    valor === undefined ||
    valor === null ||
    typeof valor === 'boolean' ||
    (typeof valor === 'string' && valor.trim() === '')
  ) {
    return NaN;
  }
  return Number(valor);
}

function validarCreacion(cuerpo) {
  const errores = [];
  const body = cuerpo && typeof cuerpo === 'object' ? cuerpo : {};

  let ci = null;
  if (body.ci !== undefined && body.ci !== null) {
    if (typeof body.ci !== 'string') {
      errores.push('ci debe ser texto');
    } else {
      ci = body.ci.trim() || null;
      if (ci && ci.length > 20) {
        errores.push('ci no puede superar los 20 caracteres');
      }
    }
  }

  const descuento =
    body.descuento === undefined ? 0 : numeroValido(body.descuento);
  if (!Number.isFinite(descuento) || descuento < 0) {
    errores.push('descuento debe ser un número mayor o igual a 0');
  }

  const items = [];
  if (!Array.isArray(body.items) || body.items.length === 0) {
    errores.push('items debe ser un arreglo con al menos un producto');
  } else if (body.items.length > 100) {
    errores.push('items no puede tener más de 100 líneas');
  } else {
    body.items.forEach((item, indice) => {
      const productoId = Number(item && item.producto_id);
      const cantidad = Number(item && item.cantidad);

      if (!Number.isInteger(productoId) || productoId <= 0) {
        errores.push(`items[${indice}].producto_id debe ser un entero positivo`);
      }
      if (!Number.isFinite(cantidad) || cantidad <= 0) {
        errores.push(`items[${indice}].cantidad debe ser mayor a 0`);
      }

      items.push({ producto_id: productoId, cantidad });
    });
  }

  return { errores, datos: { ci, descuento, items } };
}

async function crear(req, res) {
  const { errores, datos } = validarCreacion(req.body);
  if (errores.length) return res.status(400).json({ errores });

  try {
    const factura = await facturaModelo.crear(datos);
    res.status(201).json(factura);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    throw error;
  }
}

async function listar(req, res) {
  const limite = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
  const desplazamiento = Math.max(Number(req.query.offset) || 0, 0);

  let estado;
  if (req.query.estado !== undefined) {
    estado = String(req.query.estado).trim().toLowerCase();
    if (!ESTADOS.includes(estado)) {
      return res.status(400).json({ error: 'estado debe ser emitida o anulada' });
    }
  }

  const facturas = await facturaModelo.listar({
    ci: req.query.ci ? String(req.query.ci).trim() : undefined,
    estado,
    limite,
    desplazamiento,
  });

  res.json({ total: facturas.length, facturas });
}

async function obtener(req, res) {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ error: 'ID inválido' });

  const factura = await facturaModelo.obtenerPorId(id);
  if (!factura) return res.status(404).json({ error: 'Factura no encontrada' });

  res.json(factura);
}

async function anular(req, res) {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ error: 'ID inválido' });

  try {
    const factura = await facturaModelo.anular(id);
    res.json(factura);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    throw error;
  }
}

async function pdf(req, res) {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ error: 'ID inválido' });

  const factura = await facturaModelo.obtenerPorId(id);
  if (!factura) return res.status(404).json({ error: 'Factura no encontrada' });

  const buffer = await generarFacturaPDF(factura);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="factura-${id}.pdf"`);
  res.send(buffer);
}

module.exports = { crear, listar, obtener, anular, pdf };
