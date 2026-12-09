import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Ban, FileText } from 'lucide-react';
import * as facturaServicio from '../servicios/facturas';
import { cantidad as formatearCantidad, dinero, fecha } from '../utilidades/formato';
import Boton from '../componentes/ui/Boton';
import Tarjeta from '../componentes/ui/Tarjeta';
import Tabla from '../componentes/ui/Tabla';
import Alerta from '../componentes/ui/Alerta';
import Cargando from '../componentes/ui/Cargando';

export default function FacturaDetalle() {
  const { id } = useParams();

  const [factura, setFactura] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      setFactura(await facturaServicio.obtener(id));
    } catch (fallo) {
      setError(fallo.message);
    } finally {
      setCargando(false);
    }
  }, [id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function anular() {
    if (
      !window.confirm(
        `¿Anular la factura #${factura.id}? Se devuelve el stock de los productos.`
      )
    ) {
      return;
    }
    setError('');
    setAviso('');
    try {
      const actualizada = await facturaServicio.anular(factura.id);
      setFactura(actualizada);
      setAviso('Factura anulada y stock devuelto.');
    } catch (fallo) {
      setError(fallo.message);
    }
  }

  function verPdf() {
    window.open(facturaServicio.urlPdf(factura.id), '_blank', 'noopener');
  }

  if (cargando && !factura) {
    return <Cargando texto="Cargando factura..." />;
  }

  if (!factura) {
    return (
      <>
        <Alerta tipo="error">{error || 'Factura no encontrada.'}</Alerta>
        <Link className="boton boton-secundario" to="/facturas">
          Volver a facturas
        </Link>
      </>
    );
  }

  const columnas = [
    {
      clave: 'descripcion',
      titulo: 'Descripción',
      render: (item) => <strong>{item.descripcion}</strong>,
    },
    {
      clave: 'cantidad',
      titulo: 'Cantidad',
      alinear: 'centro',
      render: (item) => formatearCantidad(item.cantidad),
    },
    {
      clave: 'precio_unitario',
      titulo: 'Precio unitario',
      alinear: 'derecha',
      render: (item) => dinero(item.precio_unitario),
    },
    {
      clave: 'subtotal',
      titulo: 'Subtotal',
      alinear: 'derecha',
      render: (item) => <strong>{dinero(item.subtotal)}</strong>,
    },
  ];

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
          <h1>Factura #{factura.id}</h1>
          <p>
            {fecha(factura.fecha)} ·{' '}
            {factura.ci ? `CI ${factura.ci}` : 'Consumidor final'}
          </p>
        </div>
        <div className="acciones">
          <Boton variante="secundario" onClick={verPdf}>
            <FileText size={15} /> Ver PDF
          </Boton>
          {factura.estado === 'emitida' && (
            <Boton variante="peligro" onClick={anular}>
              <Ban size={15} /> Anular
            </Boton>
          )}
        </div>
      </div>

      {error && <Alerta tipo="error">{error}</Alerta>}
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}

      <div className="grid-dos">
        <Tarjeta titulo="Ítems de la factura">
          <Tabla columnas={columnas} filas={factura.items || []} />
        </Tarjeta>

        <Tarjeta titulo="Resumen">
          <div className="resumen-carrito">
            <div className="factura-linea">
              <span>Estado</span>
              <span
                className={`badge ${
                  factura.estado === 'emitida' ? 'badge-verde' : 'badge-rojo'
                }`}
              >
                {factura.estado}
              </span>
            </div>
            <div className="factura-linea">
              <span>CI</span>
              <span>{factura.ci || 'Consumidor final'}</span>
            </div>
            <div className="factura-linea">
              <span>Fecha</span>
              <span>{fecha(factura.fecha)}</span>
            </div>
            <div style={{ height: 10 }} />
            <div className="factura-linea">
              <span>Subtotal</span>
              <strong>{dinero(factura.subtotal)}</strong>
            </div>
            <div className="factura-linea">
              <span>Descuento</span>
              <span>- {dinero(factura.descuento)}</span>
            </div>
            <div className="factura-total">
              <span>Total</span>
              <strong>{dinero(factura.total)}</strong>
            </div>
          </div>
        </Tarjeta>
      </div>
    </>
  );
}
