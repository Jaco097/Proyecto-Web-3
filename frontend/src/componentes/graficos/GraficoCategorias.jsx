import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { dinero } from '../../utilidades/formato';

const COLORES = ['#6e563d', '#362a1d', '#b3a288', '#3f6239', '#9e5f18', '#a63a2b'];

export default function GraficoCategorias({ datos = [] }) {
  if (!datos.length) {
    return <p className="vacio">Todavía no hay ventas por categoría.</p>;
  }

  return (
    <div className="grafico">
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={datos}
            dataKey="monto"
            nameKey="categoria"
            cx="50%"
            cy="50%"
            innerRadius={58}
            outerRadius={92}
            paddingAngle={3}
          >
            {datos.map((entrada, indice) => (
              <Cell
                key={entrada.categoria}
                fill={COLORES[indice % COLORES.length]}
              />
            ))}
          </Pie>
          <Tooltip formatter={(valor) => dinero(valor)} />
          <Legend
            formatter={(valor) => (
              <span style={{ fontSize: 12, color: '#5d4d3c' }}>{valor}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
