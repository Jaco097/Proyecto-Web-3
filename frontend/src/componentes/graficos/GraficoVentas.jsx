import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { dinero } from '../../utilidades/formato';

// TODO [Punto 8] Gráfico estadístico de ventas del dashboard (Recharts).
export default function GraficoVentas({ datos = [] }) {
  if (!datos.length) {
    return <p className="vacio">Todavía no hay ventas en este período.</p>;
  }

  return (
    <div className="grafico">
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={datos} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4dccb" />
          <XAxis dataKey="periodo" tick={{ fontSize: 11, fill: '#746452' }} tickLine={false} />
          <YAxis
            tick={{ fontSize: 11, fill: '#746452' }}
            tickLine={false}
            axisLine={false}
            width={70}
            tickFormatter={(valor) => Number(valor).toLocaleString('es-PY')}
          />
          <Tooltip
            formatter={(valor) => [dinero(valor), 'Monto']}
            labelFormatter={(etiqueta) => `Período: ${etiqueta}`}
          />
          <Bar
            dataKey="monto"
            name="Monto"
            fill="#6e563d"
            radius={[6, 6, 0, 0]}
            maxBarSize={52}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
