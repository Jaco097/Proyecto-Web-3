export default function Tabla({
  columnas,
  filas,
  vacio = 'Sin datos para mostrar.',
  claveFila = (fila, indice) => fila.id ?? indice,
  onFilaClick,
}) {
  if (!filas.length) {
    return <p className="vacio">{vacio}</p>;
  }

  return (
    <div className="tabla-contenedor">
      <table className="tabla">
        <thead>
          <tr>
            {columnas.map((columna) => (
              <th
                key={columna.clave}
                className={
                  columna.alinear === 'derecha'
                    ? 'alinear-derecha'
                    : columna.alinear === 'centro'
                      ? 'alinear-centro'
                      : undefined
                }
              >
                {columna.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila, indice) => (
            <tr
              key={claveFila(fila, indice)}
              onClick={onFilaClick ? () => onFilaClick(fila) : undefined}
              style={
                onFilaClick
                  ? { cursor: 'pointer' }
                  : undefined
              }
            >
              {columnas.map((columna) => (
                <td
                  key={columna.clave}
                  className={
                    columna.alinear === 'derecha'
                      ? 'alinear-derecha'
                      : columna.alinear === 'centro'
                        ? 'alinear-centro'
                        : undefined
                  }
                >
                  {columna.render ? columna.render(fila) : fila[columna.clave]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
