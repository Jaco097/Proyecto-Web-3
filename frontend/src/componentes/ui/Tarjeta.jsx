export default function Tarjeta({ titulo, acciones, children, className = '' }) {
  return (
    <section className={`tarjeta ${className}`.trim()}>
      {(titulo || acciones) && (
        <header className="tarjeta-cabecera">
          {titulo && <h2>{titulo}</h2>}
          {acciones && <div className="acciones">{acciones}</div>}
        </header>
      )}
      <div className="tarjeta-cuerpo">{children}</div>
    </section>
  );
}
