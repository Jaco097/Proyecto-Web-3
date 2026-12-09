export default function Campo({
  etiqueta,
  children,
  ayuda,
  error,
  requerido = false,
}) {
  return (
    <label className="campo">
      <span className="campo-etiqueta">
        {etiqueta}
        {requerido && <em> *</em>}
      </span>
      {children}
      {error && <small className="campo-error">{error}</small>}
      {ayuda && !error && <small className="campo-ayuda">{ayuda}</small>}
    </label>
  );
}
