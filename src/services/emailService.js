const nodemailer = require("nodemailer");
require("dotenv").config();

const transporter = nodemailer.createTransport({
  service: "Gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  tls: {
    rejectUnauthorized: false,
  },
});

const SITIO = process.env.SITE_URL || "https://todobeca.com";

const escapar = (texto) =>
  String(texto || "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );

const plantilla = ({ titulo, texto, boton, enlace, pie }) => `
<div style="background:#f3f8f8;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" align="center" cellpadding="0" cellspacing="0" style="width:100%;max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;">
    <tr><td style="padding:36px 32px;text-align:center;">
      <p style="margin:0 0 22px;color:#1d8577;font-size:15px;font-weight:bold;">TodoBeca.com</p>
      <h1 style="margin:0 0 14px;color:#050f45;font-size:25px;line-height:1.25;">${titulo}</h1>
      <p style="margin:0 0 26px;color:#56606e;font-size:16px;line-height:1.6;">${texto}</p>
      <a href="${enlace}" style="display:inline-block;padding:15px 32px;border-radius:30px;background:#050f45;color:#ffffff;font-size:16px;font-weight:bold;text-decoration:none;">${boton}</a>
      <p style="margin:28px 0 0;color:#56606e;font-size:14px;line-height:1.6;">${pie}</p>
      <p style="margin:18px 0 0;color:#7a8391;font-size:12px;line-height:1.5;word-break:break-all;">Si el botón no funciona, copiá este enlace en tu navegador:<br />${enlace}</p>
    </td></tr>
  </table>
</div>`;

const sendMail = async (email, token, firstName, type = "verify") => {
  const reset = type === "reset";
  const enlace = `${SITIO}/${reset ? "reset-password" : "confirmar"}.html?token=${token}`;

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: email,
    subject: reset
      ? "Cambiá tu contraseña de TodoBeca"
      : "Confirmá tu correo y empezá a buscar tu beca",
    html: reset
      ? plantilla({
          titulo: "Elegí una contraseña nueva",
          texto: "Recibimos un pedido para cambiar la contraseña de tu cuenta.",
          boton: "Cambiar mi contraseña",
          enlace,
          pie: "El enlace sirve durante 30 minutos. Si no lo pediste vos, ignorá este mensaje: tu contraseña sigue igual.",
        })
      : plantilla({
          titulo: `¡Hola, ${escapar(firstName)}! Falta un solo paso`,
          texto: "Confirmá tu correo para activar tu cuenta.",
          boton: "Confirmar mi correo",
          enlace,
          pie: "Después completás tu perfil y te decimos en qué becas cumplís los requisitos.",
        }),
  });
};

module.exports = sendMail;
