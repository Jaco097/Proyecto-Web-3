// TODO [Punto 3] UI del CRUD de productos (crear, editar, desactivar/reactivar).
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Boxes,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import * as productoServicio from '../servicios/productos';
import { dinero } from '../utilidades/formato';
import Boton from '../componentes/ui/Boton';
import Tarjeta from '../componentes/ui/Tarjeta';
import Campo from '../componentes/ui/Campo';
import Tabla from '../componentes/ui/Tabla';
import Alerta from '../componentes/ui/Alerta';
import Cargando from '../componentes/ui/Cargando';
import Modal from '../componentes/ui/Modal';

const FORM_VACIO = {
  nombre: '',
  descripcion: '',
  categoria: '',
  unidad: '',
  precio: '',
  stock_minimo: '0',
  controla_stock: true,
};

export default function Productos() {
  const [productos, setProductos] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [verInactivos, setVerInactivos] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(FORM_VACIO);
  const [erroresForm, setErroresForm] = useState([]);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const datos = await productoServicio.listar({
        buscar: busqueda || undefined,
        activo: verInactivos ? 'todos' : undefined,
        limit: 100,
      });
      setProductos(datos.productos || []);
    } catch (fallo) {
      setError(fallo.message);
    } finally {
      setCargando(false);
    }
  }, [busqueda, verInactivos]);

  useEffect(() => {
    const temporizador = setTimeout(cargar, 300);
    return () => clearTimeout(temporizador);
  }, [cargar]);

  function abrirNuevo() {
    setEditando(null);
    setForm(FORM_VACIO);
    setErroresForm([]);
    setModalAbierto(true);
  }

  function abrirEditar(producto) {
    setEditando(producto);
    setForm({
      nombre: producto.nombre,
      descripcion: producto.descripcion || '',
      categoria: producto.categoria || '',
      unidad: producto.unidad || '',
      precio: String(producto.precio),
      stock_minimo: String(producto.stock_minimo),
      controla_stock: Boolean(producto.controla_stock),
    });
    setErroresForm([]);
    setModalAbierto(true);
  }

  function cambiar(campo, valor) {
    setForm((actual) => ({ ...actual, [campo]: valor }));
  }

  async function guardar(evento) {
    evento.preventDefault();
    setErroresForm([]);
    setError('');
    setAviso('');
    setGuardando(true);

    const cuerpo = {
      nombre: form.nombre.trim(),
      descripcion: form.descripcion.trim() || null,
      categoria: form.categoria.trim() || 'otro',
      unidad: form.unidad.trim() || 'unidad',
      precio: Number(form.precio),
      stock_minimo: Number(form.stock_minimo) || 0,
      controla_stock: form.controla_stock ? 1 : 0,
    };

    try {
      if (editando) {
        await productoServicio.actualizar(editando.id, cuerpo);
        setAviso('Producto actualizado.');
      } else {
        await productoServicio.crear(cuerpo);
        setAviso('Producto creado. El stock arranca en 0.');
      }
      setModalAbierto(false);
      await cargar();
    } catch (fallo) {
      if (Array.isArray(fallo.datos?.errores)) {
        setErroresForm(fallo.datos.errores);
      } else {
        setErroresForm([fallo.message]);
      }
    } finally {
      setGuardando(false);
    }
  }

  async function desactivar(producto) {
    if (
      !window.confirm(
        `¿Desactivar "${producto.nombre}"? No se borra, solo deja de aparecer.`
      )
    ) {
      return;
    }
    setError('');
    setAviso('');
    try {
      await productoServicio.eliminar(producto.id);
      setAviso(`"${producto.nombre}" quedó inactivo.`);
      await cargar();
    } catch (fallo) {
      setError(fallo.message);
    }
  }

  async function reactivar(producto) {
    setError('');
    setAviso('');
    try {
      await productoServicio.actualizar(producto.id, { activo: 1 });
      setAviso(`"${producto.nombre}" volvió a estar activo.`);
      await cargar();
    } catch (fallo) {
      setError(fallo.message);
    }
  }

  const columnas = [
    {
      clave: 'nombre',
      titulo: 'Producto',
      render: (producto) => (
        <div className="celda-principal">
          <strong>{producto.nombre}</strong>
          <small>
            {producto.descripcion || producto.categoria} · {producto.unidad}
          </small>
        </div>
      ),
    },
    { clave: 'categoria', titulo: 'Categoría' },
    {
      clave: 'precio',
      titulo: 'Precio',
      alinear: 'derecha',
      render: (producto) => dinero(producto.precio),
    },
    {
      clave: 'stock',
      titulo: 'Stock',
      alinear: 'centro',
      render: (producto) => {
        if (!producto.controla_stock) {
          return <span className="badge badge-gris">Sin control</span>;
        }
        const bajo = producto.stock <= producto.stock_minimo;
        return (
          <span className={`badge ${bajo ? 'badge-rojo' : 'badge-azul'}`}>
            {producto.stock}
            {bajo ? ' · bajo' : ''}
          </span>
        );
      },
    },
    {
      clave: 'activo',
      titulo: 'Estado',
      alinear: 'centro',
      render: (producto) =>
        producto.activo ? (
          <span className="badge badge-verde">Activo</span>
        ) : (
          <span className="badge badge-gris">Inactivo</span>
        ),
    },
    {
      clave: 'acciones',
      titulo: '',
      alinear: 'derecha',
      render: (producto) => (
        <div className="celda-acciones">
          <button
            type="button"
            className="boton boton-secundario boton-chico"
            onClick={() => abrirEditar(producto)}
          >
            <Pencil size={14} /> Editar
          </button>
          <Link
            className="boton boton-secundario boton-chico"
            to={`/productos/${producto.id}/inventario`}
          >
            <Boxes size={14} /> Inventario
          </Link>
          {producto.activo ? (
            <button
              type="button"
              className="boton boton-fantasma boton-chico"
              onClick={() => desactivar(producto)}
            >
              <Trash2 size={14} /> Desactivar
            </button>
          ) : (
            <button
              type="button"
              className="boton boton-fantasma boton-chico"
              onClick={() => reactivar(producto)}
            >
              <RotateCcw size={14} /> Reactivar
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="pagina-cabecera">
        <div>
          <h1>Productos</h1>
          <p>Catálogo de piezas, insumos y servicios del atelier.</p>
        </div>
        <div className="acciones">
          <Boton onClick={abrirNuevo}>
            <Plus size={16} /> Nuevo producto
          </Boton>
        </div>
      </div>

      {error && <Alerta tipo="error">{error}</Alerta>}
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}

      <Tarjeta>
        <form
          className="filtros"
          onSubmit={(evento) => evento.preventDefault()}
          style={{ marginBottom: 16 }}
        >
          <Campo etiqueta="Buscar">
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: 10,
                  top: 11,
                  color: '#9e8e79',
                }}
              />
              <input
                className="input"
                style={{ paddingLeft: 32, minWidth: 240 }}
                value={busqueda}
                onChange={(evento) => setBusqueda(evento.target.value)}
                placeholder="Nombre o descripción..."
              />
            </div>
          </Campo>
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 13,
              paddingBottom: 9,
            }}
          >
            <input
              type="checkbox"
              checked={verInactivos}
              onChange={(evento) => setVerInactivos(evento.target.checked)}
            />
            Mostrar inactivos
          </label>
        </form>

        {cargando ? (
          <Cargando texto="Cargando productos..." />
        ) : (
          <Tabla
            columnas={columnas}
            filas={productos}
            vacio="No hay productos. Creá el primero con “Nuevo producto”."
          />
        )}
      </Tarjeta>

      <Modal
        abierto={modalAbierto}
        titulo={editando ? 'Editar producto' : 'Nuevo producto'}
        onCerrar={() => setModalAbierto(false)}
      >
        {erroresForm.length > 0 && (
          <Alerta tipo="error">
            <ul>
              {erroresForm.map((mensaje) => (
                <li key={mensaje}>{mensaje}</li>
              ))}
            </ul>
          </Alerta>
        )}

        <form onSubmit={guardar}>
          <div className="form-grid">
            <div className="ancho-total">
              <Campo etiqueta="Nombre" requerido>
                <input
                  className="input"
                  value={form.nombre}
                  onChange={(evento) => cambiar('nombre', evento.target.value)}
                  placeholder="Fotocopia B/N A4"
                  required
                />
              </Campo>
            </div>

            <div className="ancho-total">
              <Campo etiqueta="Descripción">
                <textarea
                  className="textarea"
                  rows={2}
                  value={form.descripcion}
                  onChange={(evento) =>
                    cambiar('descripcion', evento.target.value)
                  }
                  placeholder="Opcional"
                />
              </Campo>
            </div>

            <Campo etiqueta="Categoría">
              <input
                className="input"
                value={form.categoria}
                onChange={(evento) => cambiar('categoria', evento.target.value)}
                placeholder="fotocopia, plotter, papel..."
              />
            </Campo>

            <Campo etiqueta="Unidad">
              <input
                className="input"
                value={form.unidad}
                onChange={(evento) => cambiar('unidad', evento.target.value)}
                placeholder="unidad, hoja, m2..."
              />
            </Campo>

            {/* TODO [Punto 6] Precio mayor a 0: cambiar min="0" a min="0.01". */}
            <Campo etiqueta="Precio (Bs.)" requerido>
              <input
                className="input"
                type="number"
                min="0"
                step="0.01"
                value={form.precio}
                onChange={(evento) => cambiar('precio', evento.target.value)}
                required
              />
            </Campo>

            <Campo etiqueta="Stock mínimo" ayuda="Se usa para las alertas.">
              <input
                className="input"
                type="number"
                min="0"
                step="1"
                value={form.stock_minimo}
                onChange={(evento) =>
                  cambiar('stock_minimo', evento.target.value)
                }
              />
            </Campo>

            <div className="ancho-total">
              <label
                style={{
                  display: 'flex',
                  gap: 9,
                  alignItems: 'flex-start',
                  fontSize: 13,
                }}
              >
                <input
                  type="checkbox"
                  checked={form.controla_stock}
                  onChange={(evento) =>
                    cambiar('controla_stock', evento.target.checked)
                  }
                  style={{ marginTop: 2 }}
                />
                <span>
                  <strong>Controla stock</strong>
                  <br />
                  <small style={{ color: '#746452' }}>
                    Desmarcalo para servicios del taller como diseño, copias o
                    ploteo (no descuentan inventario).
                  </small>
                </span>
              </label>
            </div>
          </div>

          <div className="form-acciones">
            <Boton
              variante="secundario"
              onClick={() => setModalAbierto(false)}
              disabled={guardando}
            >
              Cancelar
            </Boton>
            <Boton tipo="submit" cargando={guardando}>
              {editando ? 'Guardar cambios' : 'Crear producto'}
            </Boton>
          </div>
        </form>
      </Modal>
    </>
  );
}
