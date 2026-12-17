// TODO [Punto 3] CRUD de productos con eliminación lógica (DELETE → activo = 0).
const productoModelo = require('../modelos/productoModelo');

// Controlador: valida la petición, llama al modelo y arma la respuesta.
// El SQL no va acá, va en modelos/productoModelo.js.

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

// TODO: [06] Validaciones en campos de entrada (productos, precios, stock mínimo)
// TODO [Punto 6] Validaciones de los campos de entrada del producto.
function validarProducto(cuerpo, { parcial = false } = {}) {
  const errores = [];
  const datos = {};
  const body = cuerpo && typeof cuerpo === 'object' ? cuerpo : {};

  // El stock solo cambia mediante movimientos de inventario.
  if (body.stock !== undefined) {
    errores.push(
      'stock no se edita desde acá; usá POST /api/productos/:id/inventario'
    );
  }

  if (!parcial || body.nombre !== undefined) {
    if (typeof body.nombre !== 'string' || body.nombre.trim() === '') {
      errores.push('nombre es obligatorio y debe ser texto');
    } else if (body.nombre.trim().length > 120) {
      errores.push('nombre no puede superar los 120 caracteres');
    } else {
      datos.nombre = body.nombre.trim();
    }
  }

  if (!parcial || body.descripcion !== undefined) {
    if (body.descripcion === undefined || body.descripcion === null) {
      datos.descripcion = null;
    } else if (typeof body.descripcion !== 'string') {
      errores.push('descripcion debe ser texto');
    } else {
      datos.descripcion = body.descripcion.trim() || null;
    }
  }

  if (!parcial || body.categoria !== undefined) {
    if (body.categoria === undefined) {
      datos.categoria = 'otro';
    } else if (typeof body.categoria !== 'string' || body.categoria.trim() === '') {
      errores.push('categoria debe ser texto no vacío');
    } else if (body.categoria.trim().length > 40) {
      errores.push('categoria no puede superar los 40 caracteres');
    } else {
      datos.categoria = body.categoria.trim().toLowerCase();
    }
  }

  if (!parcial || body.unidad !== undefined) {
    if (body.unidad === undefined) {
      datos.unidad = 'unidad';
    } else if (typeof body.unidad !== 'string' || body.unidad.trim() === '') {
      errores.push('unidad debe ser texto no vacío');
    } else if (body.unidad.trim().length > 20) {
      errores.push('unidad no puede superar los 20 caracteres');
    } else {
      datos.unidad = body.unidad.trim().toLowerCase();
    }
  }

  // TODO [Punto 6] Precio estrictamente mayor a 0: hoy se acepta 0 (cambiar < 0 por <= 0).
  if (!parcial || body.precio !== undefined) {
    const precio = numeroValido(body.precio);
    if (!Number.isFinite(precio) || precio < 0) {
      errores.push('precio debe ser un número mayor o igual a 0');
    } else {
      datos.precio = precio.toFixed(2);
    }
  }

  if (!parcial || body.stock_minimo !== undefined) {
    const minimo =
      body.stock_minimo === undefined ? 0 : numeroValido(body.stock_minimo);
    if (!Number.isInteger(minimo) || minimo < 0) {
      errores.push('stock_minimo debe ser un entero mayor o igual a 0');
    } else {
      datos.stock_minimo = minimo;
    }
  }

  if (!parcial || body.controla_stock !== undefined) {
    const controla = body.controla_stock === undefined ? 1 : body.controla_stock;
    if (controla === true || controla === 1) datos.controla_stock = 1;
    else if (controla === false || controla === 0) datos.controla_stock = 0;
    else errores.push('controla_stock debe ser true/false o 1/0');
  }

  if (!parcial || body.activo !== undefined) {
    const activo = body.activo === undefined ? 1 : body.activo;
    if (activo === true || activo === 1) datos.activo = 1;
    else if (activo === false || activo === 0) datos.activo = 0;
    else errores.push('activo debe ser true/false o 1/0');
  }

  return { errores, datos };
}

async function listar(req, res) {
  const limite = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
  const desplazamiento = Math.max(Number(req.query.offset) || 0, 0);
  const activo =
    req.query.activo === undefined
      ? true
      : String(req.query.activo).toLowerCase() === 'todos'
        ? undefined
        : ['1', 'true'].includes(String(req.query.activo).toLowerCase());
  const categoria = req.query.categoria
    ? String(req.query.categoria).trim().toLowerCase()
    : undefined;

  const buscar = req.query.buscar ? String(req.query.buscar).trim() : undefined;

  const productos = await productoModelo.listar({
    buscar: buscar || undefined,
    categoria,
    activo,
    limite,
    desplazamiento,
  });

  res.json({ total: productos.length, productos });
}

async function obtener(req, res) {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ error: 'ID inválido' });

  const producto = await productoModelo.obtenerPorId(id);
  if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });

  res.json(producto);
}

async function crear(req, res) {
  const { errores, datos } = validarProducto(req.body);
  if (errores.length) return res.status(400).json({ errores });

  const producto = await productoModelo.crear(datos);
  res.status(201).json(producto);
}

async function actualizar(req, res) {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ error: 'ID inválido' });

  const { errores, datos } = validarProducto(req.body, { parcial: true });
  if (errores.length) return res.status(400).json({ errores });

  if (Object.keys(datos).length === 0) {
    return res
      .status(400)
      .json({ error: 'No enviaste ningún campo para actualizar' });
  }

  const existe = await productoModelo.obtenerPorId(id);
  if (!existe) return res.status(404).json({ error: 'Producto no encontrado' });

  const producto = await productoModelo.actualizar(id, datos);
  res.json(producto);
}

// TODO: [03] CRUD con eliminación lógica de registros (activo = 0)
async function eliminar(req, res) {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ error: 'ID inválido' });

  const producto = await productoModelo.obtenerPorId(id);
  if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });

  // Eliminación lógica: no se borra la fila, se desactiva.
  await productoModelo.desactivar(id);
  res.status(204).end();
}

module.exports = { listar, obtener, crear, actualizar, eliminar };
