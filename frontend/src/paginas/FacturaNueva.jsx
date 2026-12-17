import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import * as productoServicio from '../servicios/productos';
import * as facturaServicio from '../servicios/facturas';
import { cantidad as formatearCantidad, dinero } from '../utilidades/formato';
import Boton from '../componentes/ui/Boton';
import Tarjeta from '../componentes/ui/Tarjeta';
import Campo from '../componentes/ui/Campo';
import Tabla from '../componentes/ui/Tabla';
import Alerta from '../componentes/ui/Alerta';
import Cargando from '../componentes/ui/Cargando';

export default function FacturaNueva() {
  const navegar = useNavigate();

  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [productoId, setProductoId] = useState('');
  const [cantidad, setCantidad] = useState('1');
  const [carrito, setCarrito] = useState([]);

  const [ci, setCi] = useState('');
  const [descuento, setDescuento] = useState('0');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    productoServicio
      .listar({ limit: 100 })
      .then((datos) => setProductos(datos.productos || []))
      .catch((fallo) => setError(fallo.message))
      .finally(() => setCargando(false));
  }, []);

  const productoSeleccionado = useMemo(
    () => productos.find((item) => item.id === Number(productoId)) || null,
    [productos, productoId]
  );

  const subtotal = useMemo(
    () =>
      carrito.reduce(
        (total, linea) =>
          total + Number(linea.producto.precio) * Number(linea.cantidad || 0),
        0
      ),
    [carrito]
  );

  const valorDescuento = Number(descuento) || 0;
  const total = Math.max(subtotal - valorDescuento, 0);

  function agregar(evento) {
    evento.preventDefault();
    setError('');

    const producto = productos.find(
      (item) => item.id === Number(productoId)
    );
    if (!producto) {
      setError('Elegí un producto.');
      return;
    }

    const valor = Number(cantidad);
    if (!Number.isFinite(valor) || valor <= 0) {
      setError('La cantidad debe ser mayor a 0.');
      return;
    }
    if (producto.controla_stock && !Number.isInteger(valor)) {
      setError(`"${producto.nombre}" controla stock: la cantidad debe ser entera.`);
      return;
    }

    setCarrito((actual) => {
      const existente = actual.findIndex(
        (linea) => linea.producto.id === producto.id
      );
      if (existente >= 0) {
        const copia = [...actual];
        copia[existente] = {
          ...copia[existente],
          cantidad: String(
            Number(copia[existente].cantidad) + valor
          ),
        };
        return copia;
      }
      return [...actual, { producto, cantidad: String(valor) }];
    });

    setProductoId('');
    setCantidad('1');
  }

  function quitar(indice) {
    setCarrito((actual) => actual.filter((_, posicion) => posicion !== indice));
  }

  function cambiarCantidad(indice, valor) {
    setCarrito((actual) =>
      actual.map((linea, posicion) =>
        posicion === indice ? { ...linea, cantidad: valor } : linea
      )
    );
  }

  // TODO: [06] Validaciones de entrada en formularios del frontend
  async function emitir(evento) {
    evento.preventDefault();
    setError('');

    if (carrito.length === 0) {
      setError('Agregá al menos un producto a la factura.');
      return;
    }

    for (const linea of carrito) {
      const valor = Number(linea.cantidad);
      if (!Number.isFinite(valor) || valor <= 0) {
        setError(`Cantidad inválida en "${linea.producto.nombre}".`);
        return;
      }
      if (linea.producto.controla_stock && !Number.isInteger(valor)) {
        setError(`"${linea.producto.nombre}" necesita cantidad entera.`);
        return;
      }
    }

    const desc = Number(descuento || 0);
    if (!Number.isFinite(desc) || desc < 0) {
      setError('El descuento debe ser mayor o igual a 0.');
      return;
    }
    if (desc > subtotal) {
      setError('El descuento no puede superar el subtotal.');
      return;
    }

    setGuardando(true);
    try {
      const factura = await facturaServicio.crear({
        ci: ci.trim() || null,
        descuento: desc,
        items: carrito.map((linea) => ({
          producto_id: linea.producto.id,
          cantidad: Number(linea.cantidad),
        })),
      });
      navegar(`/facturas/${factura.id}`);
    } catch (fallo) {
      setError(fallo.message);
    } finally {
      setGuardando(false);
    }
  }

  const columnas = [
    {
      clave: 'producto',
      titulo: 'Producto',
      render: (linea) => (
        <div className="celda-principal">
          <strong>{linea.producto.nombre}</strong>
          <small>
            {dinero(linea.producto.precio)} ·{' '}
            {linea.producto.controla_stock ? 'controla stock' : 'servicio'}
          </small>
        </div>
      ),
    },
    {
      clave: 'cantidad',
      titulo: 'Cantidad',
      alinear: 'centro',
      render: (linea) => {
        const indice = carrito.indexOf(linea);
        return (
          <input
            className="input"
            style={{ width: 90, textAlign: 'center' }}
            type="number"
            min={linea.producto.controla_stock ? '1' : '0.01'}
            step={linea.producto.controla_stock ? '1' : '0.01'}
            value={linea.cantidad}
            onChange={(evento) =>
              cambiarCantidad(indice, evento.target.value)
            }
          />
        );
      },
    },
    {
      clave: 'subtotal',
      titulo: 'Subtotal',
      alinear: 'derecha',
      render: (linea) => (
        <strong>
          {dinero(Number(linea.producto.precio) * Number(linea.cantidad || 0))}
        </strong>
      ),
    },
    {
      clave: 'acciones',
      titulo: '',
      alinear: 'derecha',
      render: (linea) => (
        <button
          type="button"
          className="boton boton-fantasma boton-chico"
          onClick={() => quitar(carrito.indexOf(linea))}
        >
          <Trash2 size={14} /> Quitar
        </button>
      ),
    },
  ];

  if (cargando) {
    return <Cargando texto="Cargando productos..." />;
  }

  return (
    <>
      <div className="pagina-cabecera">
        <div>
          <Link
            to="/facturas"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12.5,
              marginBottom: 8,
            }}
          >
            <ArrowLeft size={14} /> Volver a facturas
          </Link>
          <h1>Nueva factura</h1>
          <p>Los precios y totales los calcula el servidor al emitir.</p>
        </div>
      </div>

      {error && <Alerta tipo="error">{error}</Alerta>}

      {productos.length === 0 ? (
        <Tarjeta>
          <p className="vacio">
            No hay productos activos. <Link to="/productos">Cargá uno primero</Link>.
          </p>
        </Tarjeta>
      ) : (
        <div className="grid-dos">
          <div>
            <Tarjeta titulo="Agregar productos">
              <form className="fila" onSubmit={agregar}>
                <div style={{ flex: '1 1 240px' }}>
                  <Campo etiqueta="Producto">
                    <select
                      className="select"
                      value={productoId}
                      onChange={(evento) => setProductoId(evento.target.value)}
                    >
                      <option value="">Elegí un producto...</option>
                      {productos.map((producto) => (
                        <option key={producto.id} value={producto.id}>
                          {producto.nombre} · {dinero(producto.precio)}
                        </option>
                      ))}
                    </select>
                  </Campo>
                </div>
                <div style={{ width: 110 }}>
                  <Campo etiqueta="Cantidad">
                    <input
                      className="input"
                      type="number"
                      min={productoSeleccionado?.controla_stock ? '1' : '0.01'}
                      step={
                        productoSeleccionado
                          ? productoSeleccionado.controla_stock
                            ? '1'
                            : '0.01'
                          : 'any'
                      }
                      value={cantidad}
                      onChange={(evento) => setCantidad(evento.target.value)}
                    />
                  </Campo>
                </div>
                <Boton tipo="submit" variante="secundario">
                  <Plus size={15} /> Agregar
                </Boton>
              </form>

              <div style={{ height: 16 }} />

              <Tabla
                columnas={columnas}
                filas={carrito}
                claveFila={(linea) => linea.producto.id}
                vacio="Todavía no agregaste productos."
              />
            </Tarjeta>
          </div>

          <div>
            <Tarjeta titulo="Resumen">
              <form onSubmit={emitir}>
                <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
                  <Campo etiqueta="CI del cliente" ayuda="Opcional.">
                    <input
                      className="input"
                      value={ci}
                      onChange={(evento) => setCi(evento.target.value)}
                      placeholder="Consumidor final"
                    />
                  </Campo>
                  <Campo etiqueta="Descuento (Bs.)">
                    <input
                      className="input"
                      type="number"
                      min="0"
                      step="0.01"
                      value={descuento}
                      onChange={(evento) => setDescuento(evento.target.value)}
                    />
                  </Campo>
                </div>

                <div className="resumen-carrito" style={{ marginTop: 16 }}>
                  <div className="factura-linea">
                    <span>Subtotal</span>
                    <strong>{dinero(subtotal)}</strong>
                  </div>
                  <div className="factura-linea">
                    <span>Descuento</span>
                    <span>- {dinero(Number(descuento) || 0)}</span>
                  </div>
                  <div className="factura-linea">
                    <span>Líneas</span>
                    <span>
                      {carrito.length} ·{' '}
                      {formatearCantidad(
                        carrito.reduce(
                          (suma, linea) =>
                            suma + Number(linea.cantidad || 0),
                          0
                        )
                      )}{' '}
                      ítems
                    </span>
                  </div>
                  <div className="factura-total">
                    <span>Total</span>
                    <strong>{dinero(total)}</strong>
                  </div>
                </div>

                <div className="form-acciones">
                  <Boton
                    tipo="submit"
                    cargando={guardando}
                    disabled={carrito.length === 0}
                  >
                    Emitir factura
                  </Boton>
                </div>
              </form>
            </Tarjeta>
          </div>
        </div>
      )}
    </>
  );
}
