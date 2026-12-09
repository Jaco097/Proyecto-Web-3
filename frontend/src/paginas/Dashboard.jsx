import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Banknote,
  Receipt,
  TrendingUp,
} from 'lucide-react';
import * as estadisticaServicio from '../servicios/estadisticas';
import * as inventarioServicio from '../servicios/inventario';
import { dinero, hoyISO, primerDiaMesISO } from '../utilidades/formato';
import Boton from '../componentes/ui/Boton';
import Tarjeta from '../componentes/ui/Tarjeta';
import Campo from '../componentes/ui/Campo';
import Tabla from '../componentes/ui/Tabla';
import Alerta from '../componentes/ui/Alerta';
import Cargando from '../componentes/ui/Cargando';
import GraficoVentas from '../componentes/graficos/GraficoVentas';
import GraficoCategorias from '../componentes/graficos/GraficoCategorias';

export default function Dashboard() {
  const [datos, setDatos] = useState(null);
  const [alertas, setAlertas] = useState([]);
  const [desde, setDesde] = useState(primerDiaMesISO());
  const [hasta, setHasta] = useState(hoyISO());
  const [agrupacion, setAgrupacion] = useState('dia');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const [estadisticas, stockBajo] = await Promise.all([
        estadisticaServicio.ventas({ desde, hasta, agrupacion }),
        inventarioServicio.alertas(),
      ]);
      setDatos(estadisticas);
      setAlertas(stockBajo.productos || []);
    } catch (fallo) {
      setError(fallo.message);
    } finally {
      setCargando(false);
    }
  }, [desde, hasta, agrupacion]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const resumen = datos?.resumen ?? {
    facturas: 0,
    monto: 0,
    ticket_promedio: 0,
  };

  const columnasAlertas = [
    {
      clave: 'nombre',
      titulo: 'Producto',
      render: (producto) => (
        <div className="celda-principal">
          <strong>{producto.nombre}</strong>
          <small>{producto.categoria}</small>
        </div>
      ),
    },
    {
      clave: 'stock',
      titulo: 'Stock',
      alinear: 'centro',
      render: (producto) => (
        <span className="badge badge-rojo">
          {producto.stock} / mín. {producto.stock_minimo}
        </span>
      ),
    },
    {
      clave: 'acciones',
      titulo: '',
      alinear: 'derecha',
      render: (producto) => (
        <Link
          className="boton boton-secundario boton-chico"
          to={`/productos/${producto.id}/inventario`}
        >
          Ver inventario
        </Link>
      ),
    },
  ];

  return (
    <>
      <div className="pagina-cabecera">
        <div>
          <h1>Dashboard</h1>
          <p>Resumen de ventas y estado del stock.</p>
        </div>
      </div>

      {error && <Alerta tipo="error">{error}</Alerta>}

      <Tarjeta className="panel-filtros">
        <form
          className="filtros"
          onSubmit={(evento) => {
            evento.preventDefault();
            cargar();
          }}
        >
          <Campo etiqueta="Desde">
            <input
              className="input"
              type="date"
              value={desde}
              onChange={(evento) => setDesde(evento.target.value)}
            />
          </Campo>
          <Campo etiqueta="Hasta">
            <input
              className="input"
              type="date"
              value={hasta}
              onChange={(evento) => setHasta(evento.target.value)}
            />
          </Campo>
          <Campo etiqueta="Agrupar por">
            <select
              className="select"
              value={agrupacion}
              onChange={(evento) => setAgrupacion(evento.target.value)}
            >
              <option value="dia">Día</option>
              <option value="mes">Mes</option>
            </select>
          </Campo>
          <Boton tipo="submit" variante="secundario" cargando={cargando}>
            Actualizar
          </Boton>
        </form>
      </Tarjeta>

      <div style={{ height: 18 }} />

      <div className="grid-tarjetas">
        <div className="tarjeta tarjeta-stat">
          <div className="stat-icono">
            <Receipt size={20} />
          </div>
          <div className="stat-datos">
            <span>Facturas emitidas</span>
            <strong>{resumen.facturas}</strong>
          </div>
        </div>
        <div className="tarjeta tarjeta-stat">
          <div className="stat-icono verde">
            <Banknote size={20} />
          </div>
          <div className="stat-datos">
            <span>Monto vendido</span>
            <strong>{dinero(resumen.monto)}</strong>
          </div>
        </div>
        <div className="tarjeta tarjeta-stat">
          <div className="stat-icono ambar">
            <TrendingUp size={20} />
          </div>
          <div className="stat-datos">
            <span>Ticket promedio</span>
            <strong>{dinero(resumen.ticket_promedio)}</strong>
          </div>
        </div>
        <div className="tarjeta tarjeta-stat">
          <div className="stat-icono rojo">
            <AlertTriangle size={20} />
          </div>
          <div className="stat-datos">
            <span>Productos con stock bajo</span>
            <strong>{alertas.length}</strong>
          </div>
        </div>
      </div>

      {cargando ? (
        <Cargando texto="Cargando estadísticas..." />
      ) : (
        <div className="grid-dos">
          <Tarjeta titulo="Ventas por período">
            <GraficoVentas datos={datos?.porFecha ?? []} />
          </Tarjeta>
          <Tarjeta titulo="Ventas por categoría">
            <GraficoCategorias datos={datos?.porCategoria ?? []} />
          </Tarjeta>
        </div>
      )}

      <div style={{ height: 16 }} />

      <Tarjeta titulo="Stock bajo">
        <Tabla
          columnas={columnasAlertas}
          filas={alertas}
          vacio="No hay productos por debajo del stock mínimo."
        />
      </Tarjeta>
    </>
  );
}
