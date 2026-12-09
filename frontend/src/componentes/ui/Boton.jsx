export default function Boton({
  variante = 'primario',
  tipo = 'button',
  cargando = false,
  className = '',
  children,
  disabled,
  ...resto
}) {
  return (
    <button
      type={tipo}
      className={`boton boton-${variante} ${className}`.trim()}
      disabled={disabled || cargando}
      {...resto}
    >
      {children}
    </button>
  );
}
