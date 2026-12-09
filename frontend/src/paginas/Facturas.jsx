import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Ban, Eye, FilePlus2, FileText } from 'lucide-react';
import * as facturaServicio from '../servicios/facturas';
import { dinero, fecha } from '../utilidades/formato';
import Boton from '../componentes/ui/Boton';
import Tarjeta from '../componentes/ui/Tarjeta';
import Campo from '../componentes/ui/Campo';
import Tabla from '../componentes/ui/Tabla';
import Alerta from '../componentes/ui/Alerta';
import Cargando from '../componentes/ui/Cargando';

const LIMITE = 10;

export default function Facturas() {
  const navegar = useNavigate();

  const [facturas, setFacturas] = useState([]);
  const [ci, setCi] = useState('');
  const [filtroCi, setFiltroCi] = useState('');
  const [estado, setEstado] = useState('');
  const [offset, setOffset] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const datos = await facturaServicio.listar({
        ci: ci || undefined,
        estado: estado || undefined,
        limit: LIMITE,
        offset,
      });
      setFacturas(datos.facturas || []);
    } catch (fallo) {
      setError(fallo.message);
    } finally {
      setCargando(false);
    }
  }, [ci, estado, offset]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function anular(factura) {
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
      await facturaServicio.anular(factura.id);
      setAviso(`Factura #${factura.id} anulada y stock devuelto.`);
      await cargar();
    } catch (fallo) {
      setError(fallo.message);
    }
  }

  function verPdf(id) {
    window.open(facturaServicio.urlPdf(id), '_blank', 'noopener');
  }

  function verFactura(factura) {
    navegar(`/facturas/${factura.id}`);
  }

  const columnas = [
    {
      clave: 'id',
      titulo: 'Factura',
      render: (factura) => (
        <Link to={`/facturas/${factura.id}`}>
          <strong>#{factura.id}</strong>
        </Link>
      ),
    },
    {
      clave: 'fecha',
      titulo: 'Fecha',
      render: (factura) => fecha(factura.fecha),
    },
    {
      clave: 'ci',
      titulo: 'CI',
      render: (factura) => factura.ci || 'Consumidor final',
    },
    {
      clave: 'total',
      titulo: 'Total',
      alinear: 'derecha',
      render: (factura) => <strong>{dinero(factura.total)}</strong>,
    },
    {
      clave: 'estado',
      titulo: 'Estado',
      alinear: 'centro',
      render: (factura) =>
        factura.estado === 'emitida' ? (
          <span className="badge badge-verde">Emitida</span>
        ) : (
          <span className="badge badge-rojo">Anulada</span>
        ),
    },
    {
      clave: 'acciones',
      titulo: '',
      alinear: 'derecha',
      render: (factura) => (
        <div
          className="celda-acciones"
          onClick={(evento) => evento.stopPropagation()}
        >
          <Link
            className="boton boton-secundario boton-chico"
            to={`/facturas/${factura.id}`}
          >
            <Eye size={14} /> Ver
          </Link>
          <Boton
            variante="secundario"
            className="boton-chico"
            onClick={() => verPdf(factura.id)}
          >
            <FileText size={14} /> PDF
          </Boton>
          {factura.estado === 'emitida' && (
            <Boton
              variante="fantasma"
              className="boton-chico"
              onClick={() => anular(factura)}
            >
              <Ban size={14} /> Anular
            </Boton>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="pagina-cabecera">
        <div>
          <h1>Facturas</h1>
          <p>Historial de ventas emitidas y anuladas.</p>
        </div>
        <div className="acciones">
          <Boton onClick={() => navegar('/facturas/nueva')}>
            <FilePlus2 size={16} /> Nueva factura
          </Boton>
        </div>
      </div>

      {error && <Alerta tipo="error">{error}</Alerta>}
      {aviso && <Alerta tipo="exito">{aviso}</Alerta>}

      <Tarjeta>
        <form
          className="filtros"
          onSubmit={(evento) => {
            evento.preventDefault();
            setCi(filtroCi.trim());
            setOffset(0);
          }}
          style={{ marginBottom: 16 }}
        >
          <Campo etiqueta="CI del cliente">
            <input
              className="input"
              value={filtroCi}
              onChange={(evento) => setFiltroCi(evento.target.value)}
              placeholder="Buscar por CI..."
            />
          </Campo>
          <Campo etiqueta="Estado">
            <select
              className="select"
              value={estado}
              onChange={(evento) => {
                setEstado(evento.target.value);
                setOffset(0);
              }}
            >
              <option value="">Todas</option>
              <option value="emitida">Emitidas</option>
              <option value="anulada">Anuladas</option>
            </select>
          </Campo>
          <Boton tipo="submit" variante="secundario">
            Buscar
          </Boton>
        </form>

        {cargando ? (
          <Cargando texto="Cargando facturas..." />
        ) : (
          <>
            <Tabla
              columnas={columnas}
              filas={facturas}
              onFilaClick={verFactura}
              vacio="No hay facturas con esos filtros."
            />
            <div className="paginacion">
              <span>
                Página {Math.floor(offset / LIMITE) + 1} · {facturas.length}{' '}
                factura(s)
              </span>
              <div className="acciones">
                <Boton
                  variante="secundario"
                  className="boton-chico"
                  disabled={offset === 0}
                  onClick={() => setOffset(Math.max(offset - LIMITE, 0))}
                >
                  Anterior
                </Boton>
                <Boton
                  variante="secundario"
                  className="boton-chico"
                  disabled={facturas.length < LIMITE}
                  onClick={() => setOffset(offset + LIMITE)}
                >
                  Siguiente
                </Boton>
              </div>
            </div>
          </>
        )}
      </Tarjeta>
    </>
  );
}
