import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';

const ICONOS = {
  error: XCircle,
  exito: CheckCircle2,
  info: Info,
  advertencia: AlertTriangle,
};

export default function Alerta({ tipo = 'info', titulo, children }) {
  const Icono = ICONOS[tipo] || ICONOS.info;

  return (
    <div className={`alerta alerta-${tipo}`} role="alert">
      <Icono size={17} style={{ flex: '0 0 auto', marginTop: 1 }} />
      <div>
        {titulo && <strong>{titulo}</strong>}
        {children}
      </div>
    </div>
  );
}
