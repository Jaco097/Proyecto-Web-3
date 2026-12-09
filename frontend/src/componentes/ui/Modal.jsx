import { X } from 'lucide-react';

export default function Modal({ abierto, titulo, onCerrar, children, ancho }) {
  if (!abierto) return null;

  return (
    <div className="modal-fondo" onClick={onCerrar}>
      <div
        className="modal"
        style={ancho ? { maxWidth: ancho } : undefined}
        onClick={(evento) => evento.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <header className="modal-cabecera">
          <h2>{titulo}</h2>
          <button
            type="button"
            className="boton-icono"
            onClick={onCerrar}
            aria-label="Cerrar"
          >
            <X size={18} />
          </button>
        </header>
        <div className="modal-cuerpo">{children}</div>
      </div>
    </div>
  );
}
