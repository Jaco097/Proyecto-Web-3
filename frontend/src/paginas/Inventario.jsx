import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Boxes, Save } from 'lucide-react';
import * as productoServicio from '../servicios/productos';
import * as inventarioServicio from '../servicios/inventario';
import { cantidad as formatearCantidad, fecha } from '../utilidades/formato';
import Boton from '../componentes/ui/Boton';
import Tarjeta from '../componentes/ui/Tarjeta';
import Campo from '../componentes/ui/Campo';
import Tabla from '../componentes/ui/Tabla';
import Alerta from '../componentes/ui/Alerta';
import Cargando from '../componentes/ui/Cargando';

const FORM_VACIO = {
  tipo: 'entrada',
  cantidad: '',
  motivo: '',
  referencia: '',
};

export default function Inventario() {
  const { id } = useParams();

  const [producto, setProducto] = useState(null);
  const [movimientos, setMovimientos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const [form, setForm] = useState(FORM_VACIO);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const [datosProducto, kardex] = await Promise.all([
        productoServicio.obtener(id),
        inventarioServicio.kardex(id, { limit: 100 }),
      ]);
      setProducto(datosProducto);
      setMovimientos(kardex.movimientos || []);
    } catch (fallo) {
      setError(fallo.message);
    } finally {
      setCargando(false);
    }
  }, [id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  function cambiar(campo, valor) {
    setForm((actual) => ({ ...actual, [campo]: valor }));
  }

  async function registrar(evento) {
    evento.preventDefault();
    setError('');
    setAviso('');
    setGuardando(true);

    try {
      await inventarioServicio.registrar(id, {
        tipo: form.tipo,
        cantidad: Number(form.cantidad),
        motivo: form.motivo.trim() || null,
        referencia: form.referencia.trim() || null,
      });
      setAviso('Movimiento registrado y stock actualizado.');
      setForm({ ...FORM_VACIO, tipo: form.tipo });
      await cargar();
    } catch (fallo) {
      setError(fallo.message);
    } finally {
      setGuardando(false);
    }
  }

  const columnas = [
    {
      clave: 'creado_en',
      titulo: 'Fecha',
      render: (movimiento) => fecha(movimiento.creado_en),
    },
    {
      clave: 'tipo',
      titulo: 'Tipo',
      render: (movimiento) => (
        <span
          className={`badge ${
            movimiento.tipo === 'entrada'
              ? 'badge-verde'
              : movimiento.tipo === 'salida'
                ? 'badge-rojo'
                : 'badge-ambar'
          }`}
        >
          {movimiento.tipo}
        </span>
      ),
    },
    {
      clave: 'cantidad',
      titulo: 'Cantidad',
      alinear: 'derecha',
      render: (movimiento) => (
        <strong
          style={{ color: movimiento.cantidad >= 0 ? '#3f6239' : '#a63a2b' }}
        >
          {movimiento.cantidad > 0 ? '+' : ''}
          {formatearCantidad(movimiento.cantidad)}
        </strong>
      ),
    },
    {
      clave: 'stock',
      titulo: 'Stock',
      alinear: 'centro',
      render: (movimiento) =>
        `${movimiento.stock_anterior} → ${movimiento.stock_nuevo}`,
    },
    {
      clave: 'motivo',
      titulo: 'Motivo',
      render: (movimiento) => movimiento.motivo || '—',
    },
    {
      clave: 'referencia',
      titulo: 'Referencia',
      render: (movimiento) => movimiento.referencia || '—',
    },
  ];

  if (cargando && !producto) {
    return <Cargando texto="Cargando inventario..." />;
  }

  return (
    <>
      <div className="pagina-cabecera">
        <div>
          <Link
            to="/productos"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12.5,
              marginBottom: 8,
            }}
          >
            <ArrowLeft size={14} /> Volver a productos
          </Link>
          <h1>{producto?.nombre || 'Inventario'}</h1>
          <p>Movimientos y stock actual del producto.</p>
        </div>
      </div>

      {error && <Alerta tipo="error">{error}</Alerta>}
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}

      {producto && (
        <div className="grid-tarjetas">
          <div className="tarjeta tarjeta-stat">
            <div className="stat-icono verde">
              <Boxes size={20} />
            </div>
            <div className="stat-datos">
              <span>Stock actual</span>
              <strong>{producto.stock}</strong>
            </div>
          </div>
          <div className="tarjeta tarjeta-stat">
            <div className="stat-icono ambar">
              <Boxes size={20} />
            </div>
            <div className="stat-datos">
              <span>Stock mínimo</span>
              <strong>{producto.stock_minimo}</strong>
            </div>
          </div>
          <div className="tarjeta tarjeta-stat">
            <div className="stat-icono">
              <Boxes size={20} />
            </div>
            <div className="stat-datos">
              <span>Controla stock</span>
              <strong>{producto.controla_stock ? 'Sí' : 'No'}</strong>
            </div>
          </div>
        </div>
      )}

      <Tarjeta titulo="Registrar movimiento">
        <form onSubmit={registrar}>
          <div className="form-grid">
            <Campo etiqueta="Tipo" requerido>
              <select
                className="select"
                value={form.tipo}
                onChange={(evento) => cambiar('tipo', evento.target.value)}
              >
                <option value="entrada">Entrada (suma stock)</option>
                <option value="salida">Salida (resta stock)</option>
                <option value="ajuste">Ajuste (delta +/-)</option>
              </select>
            </Campo>

            <Campo
              etiqueta="Cantidad"
              requerido
              ayuda={
                form.tipo === 'ajuste'
                  ? 'En ajuste podés usar negativos (ej. -2).'
                  : 'Entero positivo.'
              }
            >
              <input
                className="input"
                type="number"
                step="1"
                value={form.cantidad}
                onChange={(evento) => cambiar('cantidad', evento.target.value)}
                required
              />
            </Campo>

            <Campo etiqueta="Motivo">
              <input
                className="input"
                value={form.motivo}
                onChange={(evento) => cambiar('motivo', evento.target.value)}
                placeholder="compra, conteo físico..."
              />
            </Campo>

            <Campo etiqueta="Referencia">
              <input
                className="input"
                value={form.referencia}
                onChange={(evento) =>
                  cambiar('referencia', evento.target.value)
                }
                placeholder="pedido:12, factura:5..."
              />
            </Campo>
          </div>

          <div className="form-acciones">
            <Boton tipo="submit" cargando={guardando}>
              <Save size={15} /> Registrar
            </Boton>
          </div>
        </form>
      </Tarjeta>

      <div style={{ height: 16 }} />

      <Tarjeta titulo="Historial de movimientos">
        {cargando ? (
          <Cargando texto="Cargando movimientos..." />
        ) : (
          <Tabla
            columnas={columnas}
            filas={movimientos}
            vacio="Todavía no hay movimientos para este producto."
          />
        )}
      </Tarjeta>
    </>
  );
}
