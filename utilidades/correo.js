const nodemailer = require('nodemailer');

let transportadorCache = null;

function obtenerConfigSmtp() {
  const host = (process.env.SMTP_HOST || '').trim();
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = (process.env.SMTP_USER || '').trim();
  const pass = process.env.SMTP_PASS || '';
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE === 'true'
      : port === 465;
  const from = (process.env.SMTP_FROM || '').trim() || `Atelier Brynovan <${user}>`;

  return { host, port, user, pass, secure, from };
}

function estaConfigurado() {
  const { host, user, pass } = obtenerConfigSmtp();
  return Boolean(host && user && pass);
}

function obtenerTransportador() {
  if (transportadorCache) return transportadorCache;

  const { host, port, user, pass, secure } = obtenerConfigSmtp();
  transportadorCache = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
  return transportadorCache;
}

/**
 * Envía el código de verificación de 6 dígitos para restablecer la contraseña.
 */
async function enviarCodigoRecuperacion({ para, codigo, minutos }) {
  const { from } = obtenerConfigSmtp();
  const transportador = obtenerTransportador();

  const texto = [
    'Hola,',
    '',
    'Recibimos una solicitud para restablecer tu contraseña en Atelier Brynovan.',
    `Tu código de verificación es: ${codigo}`,
    '',
    `Este código vence en ${minutos} minutos y se puede usar una sola vez.`,
    'Si no solicitaste este cambio, podés ignorar este correo.',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e5e0d8; border-radius: 10px; color: #2c2520;">
      <h2 style="margin: 0 0 12px; color: #5c4033;">Atelier Brynovan</h2>
      <p style="margin: 0 0 16px; line-height: 1.5;">
        Recibimos una solicitud para restablecer tu contraseña. Ingresá el siguiente código de verificación en la aplicación:
      </p>
      <div style="background: #f7f3ed; border: 1px dashed #b59e82; border-radius: 8px; padding: 16px; text-align: center; margin: 20px 0;">
        <span style="font-size: 30px; font-weight: bold; letter-spacing: 8px; color: #2c2520;">${codigo}</span>
      </div>
      <p style="margin: 0 0 8px; font-size: 14px; color: #5a514a;">
        Este código vence en <strong>${minutos} minutos</strong> y es de un solo uso.
      </p>
      <p style="margin: 0; font-size: 13px; color: #8a7f76;">
        Si no solicitaste restablecer tu contraseña, podés ignorar este mensaje.
      </p>
    </div>
  `;

  await transportador.sendMail({
    from,
    to: para,
    subject: 'Código de verificación para restablecer tu contraseña',
    text: texto,
    html,
  });
}

module.exports = {
  estaConfigurado,
  enviarCodigoRecuperacion,
};
