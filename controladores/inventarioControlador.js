const inventarioModelo = require('../modelos/inventarioModelo');
const productoModelo = require('../modelos/productoModelo');

const TIPOS = ['entrada', 'salida', 'ajuste'];

function idValido(valor) {
  return /^\d+$/.test(valor) ? Number(valor) : null;
}

function textoOpcional(valor, campo, maximo, errores) {
  if (valor === undefined || valor === null) return null;
  if (typeof valor !== 'string') {
    errores.push(`${campo} debe ser texto`);
    return null;
  }
  const limpio = valor.trim();
  if (limpio.length > maximo) {
    errores.push(`${campo} no puede superar los ${maximo} caracteres`);
    return null;
  }
  return limpio || null;
}

function validarMovimiento(cuerpo) {
  const errores = [];
  const body = cuerpo && typeof cuerpo === 'object' ? cuerpo : {};

  const tipo = typeof body.tipo === 'string' ? body.tipo.trim().toLowerCase() : '';
  if (!TIPOS.includes(tipo)) {
    errores.push('tipo debe ser entrada, salida o ajuste');
  }

  const cantidad = Number(body.cantidad);
  if (!Number.isInteger(cantidad) || cantidad === 0) {
    errores.push('cantidad debe ser un entero distinto de 0');
  } else if (tipo !== 'ajuste' && cantidad < 0) {
    errores.push('para entrada y salida la cantidad debe ser positiva');
  }

  return {
    errores,
    datos: {
      tipo,
      cantidad,
      motivo: textoOpcional(body.motivo, 'motivo', 120, errores),
      referencia: textoOpcional(body.referencia, 'referencia', 60, errores),
    },
  };
}

async function registrar(req, res) {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ error: 'ID inválido' });

  const { errores, datos } = validarMovimiento(req.body);
  if (errores.length) return res.status(400).json({ errores });

  try {
    const movimiento = await inventarioModelo.registrar(id, datos);
    res.status(201).json(movimiento);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    throw error;
  }
}

async function historial(req, res) {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ error: 'ID inválido' });

  const producto = await productoModelo.obtenerPorId(id);
  if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });

  const limite = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
  const desplazamiento = Math.max(Number(req.query.offset) || 0, 0);

  const movimientos = await inventarioModelo.historial(id, {
    limite,
    desplazamiento,
  });

  res.json({ total: movimientos.length, movimientos });
}

async function alertas(req, res) {
  const productos = await inventarioModelo.alertas();
  res.json({ total: productos.length, productos });
}

module.exports = { registrar, historial, alertas };
