const nodemailer = require("nodemailer");
const Beca = require("../models/beca-model");
const { esTodaEuropa } = require("../compartido");
require("dotenv").config();

// Con RESEND_API_KEY los correos salen por la web de Resend (Render gratis bloquea el
// envío común). Sin ella: con SMTP_PASS, desde Hostinger; si no, desde Gmail.
// Al copiar y pegar la clave pueden colarse espacios o caracteres invisibles
const CLAVE_RESEND = (process.env.RESEND_API_KEY || "").replace(/[^\w-]/g, "");
const CORREO = process.env.MAIL_FROM || "info@todobeca.com";

const propio = !!process.env.SMTP_PASS;
const REMITENTE = propio
  ? process.env.SMTP_USER || "info@todobeca.com"
  : process.env.EMAIL_USER;

const transporter = nodemailer.createTransport({
  ...(propio
    ? {
        host: process.env.SMTP_HOST || "smtp.hostinger.com",
        port: 465,
        secure: true,
        auth: { user: REMITENTE, pass: process.env.SMTP_PASS },
      }
    : {
        service: "Gmail",
        auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
        tls: { rejectUnauthorized: false },
      }),
  // Si no hay conexión, avisar enseguida en lugar de dejar esperando dos minutos
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 20000,
});

const SITIO = process.env.SITE_URL || "https://todobeca.com";

const escapar = (texto) =>
  String(texto || "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );

const LOGO =
  "https://res.cloudinary.com/didtocmoz/image/upload/v1743888185/IsoLogoX_fwdgf4.png";
const LETRA = "font-family:Inter,'Segoe UI',Helvetica,Arial,sans-serif;";

// Los programas de correo no entienden CSS moderno: por eso tablas y estilos en línea
const marco = ({ adelanto, titulo, texto, boton, enlace, extra = "", pie }) => `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light" />
<title>${titulo}</title>
<style>
  @media (max-width: 480px) {
    .caja { padding: 34px 22px !important; }
    .titulo { font-size: 27px !important; }
    .numero { font-size: 38px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:#f3f8f8;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${adelanto}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f3f8f8">
<tr><td align="center" style="padding:32px 14px 40px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
    <tr><td class="caja" align="center" bgcolor="#ffffff" style="padding:38px 40px 40px;border-radius:20px;${LETRA}">
      <table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="padding:0 0 32px;">
        <a href="${SITIO}"><img src="${LOGO}" alt="TodoBeca®" height="48" style="display:block;height:48px;width:auto;border:0;${LETRA}color:#050f45;font-size:20px;font-weight:bold;" /></a>
      </td></tr></table>
      <h1 class="titulo" style="margin:0 0 14px;color:#050f45;font-size:32px;font-weight:800;letter-spacing:-0.02em;line-height:1.18;">${titulo}</h1>
      <p style="margin:0 0 28px;color:#56606e;font-size:17px;line-height:1.6;">${texto}</p>
      <table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="#050f45" style="border-radius:30px;">
        <a href="${enlace}" style="display:inline-block;padding:16px 36px;${LETRA}color:#ffffff;font-size:17px;font-weight:700;text-decoration:none;">${boton}</a>
      </td></tr></table>
      ${extra}
    </td></tr>
    <tr><td align="center" style="padding:24px 20px 0;${LETRA}color:#6b7482;font-size:13px;line-height:1.6;">
      ${pie}<br /><br />
      ¿No funciona el botón? Copiá este enlace en tu navegador:<br />
      <a href="${enlace}" style="color:#1d8577;word-break:break-all;">${enlace}</a><br /><br />
      <a href="${SITIO}" style="color:#050f45;font-weight:700;text-decoration:none;">TodoBeca®</a> &nbsp;·&nbsp;
      <a href="https://www.instagram.com/todo_beca" style="color:#050f45;font-weight:700;text-decoration:none;">Instagram</a>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;

const dato = (numero, nombre) => `
  <td style="padding:0 16px;"><table role="presentation" cellpadding="0" cellspacing="0"><tr>
    <td width="4" bgcolor="#68d5c0" style="font-size:0;">&nbsp;</td>
    <td align="left" style="padding-left:12px;${LETRA}color:#56606e;font-size:15px;line-height:1.35;">
      <span class="numero" style="display:block;color:#050f45;font-size:46px;font-weight:800;letter-spacing:-0.03em;line-height:1;">${numero}</span>${nombre}
    </td>
  </tr></table></td>`;

const paso = (numero, titulo, texto) => `
  <tr>
    <td width="40" valign="top" style="padding:0 0 18px;"><table role="presentation" cellpadding="0" cellspacing="0"><tr>
      <td width="36" height="36" align="center" valign="middle" bgcolor="#e2f6f2" style="border-radius:18px;${LETRA}color:#1d8577;font-size:16px;font-weight:700;">${numero}</td>
    </tr></table></td>
    <td align="left" valign="top" style="padding:0 0 18px 14px;${LETRA}color:#56606e;font-size:15px;line-height:1.5;">
      <strong style="display:block;color:#050f45;font-size:16px;">${titulo}</strong>${texto}
    </td>
  </tr>`;

// Becas abiertas hoy. Si no se pueden contar, el mail sale igual, sin los números.
async function contarBecas() {
  try {
    const hoy = new Date().toLocaleDateString("en-CA", {
      timeZone: "America/Argentina/Buenos_Aires",
    });
    const abiertas = await Beca.find({
      $or: [
        { fechaFinAplicacion: { $gte: hoy } },
        { fechaFinAplicacion: { $in: [null, ""] } },
      ],
    })
      .select("paisDestino")
      .lean()
      .maxTimeMS(4000);
    const paises = new Set(abiertas.flatMap((b) => b.paisDestino || []));
    return abiertas.length ? { becas: abiertas.length, paises: paises.size } : null;
  } catch {
    return null;
  }
}

async function mailConfirmar(enlace, nombre) {
  const hay = await contarBecas();
  const linea = '<div style="height:1px;margin:38px 0 34px;background:#e3e8ee;font-size:0;line-height:0;">&nbsp;</div>';
  return {
    subject: "Confirmá tu correo y empezá a buscar tu beca",
    text: `¡Hola, ${nombre}! Tu próxima beca puede estar acá. Confirmá tu correo para activar tu cuenta: ${enlace}`,
    html: marco({
      adelanto: "Un clic y tu cuenta queda lista.",
      titulo: `${escapar(nombre)}, ¿a dónde querés ir a estudiar?`,
      texto: "Confirmá tu correo y empezá a descubrir las becas que van con vos.",
      boton: "Confirmar mi correo",
      enlace,
      extra: `${linea}
      ${
        hay
          ? `<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 36px;"><tr>${dato(hay.becas, "becas abiertas")}${dato(hay.paises, "países")}</tr></table>`
          : ""
      }
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:400px;margin:0 auto;">
        ${paso(1, "Completá tu perfil", "Son tres partes: vos, tus estudios y tus idiomas.")}
        ${paso(2, "Mirá en cuáles cumplís", "Comparamos tu perfil con los requisitos de cada beca.")}
        ${paso(3, "Postulate acompañado", "Si querés, preparamos con vos el CV, la carta y la entrevista.")}
      </table>`,
      pie: "Recibiste este correo porque alguien creó una cuenta en TodoBeca® con esta dirección. Si no fuiste vos, ignoralo.",
    }),
  };
}

const mailClave = (enlace) => ({
  subject: "Cambiá tu contraseña de TodoBeca®",
  text: `Elegí una contraseña nueva: ${enlace} (el enlace sirve durante 30 minutos). Si no lo pediste vos, ignorá este mensaje.`,
  html: marco({
    adelanto: "El enlace sirve durante 30 minutos.",
    titulo: "Elegí una contraseña nueva",
    texto: "Tocá el botón y elegila. El enlace sirve durante 30 minutos.",
    boton: "Cambiar mi contraseña",
    enlace,
    pie: "¿No lo pediste vos? Ignorá este mensaje: tu contraseña sigue igual.",
  }),
});

async function enviarPorResend(email, mail, nombre = "TodoBeca®") {
  const respuesta = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${CLAVE_RESEND}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `${nombre} <${CORREO}>`,
      to: [email],
      reply_to: CORREO,
      ...mail,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!respuesta.ok) {
    // Si no aceptara la ® en el nombre de quien envía, sale igual sin ella
    if ([400, 422].includes(respuesta.status) && nombre !== "TodoBeca") return enviarPorResend(email, mail, "TodoBeca");
    const detalle = await respuesta.text().catch(() => "");
    throw new Error(`Resend ${respuesta.status}: ${detalle.slice(0, 300)}`);
  }
}

// Becas nuevas que van con el perfil de la persona
const enviarAvisoBecas = async (persona, becas, tokenBaja) => {
  const nombre = persona.personalData?.firstName || "";
  const n = becas.length;
  const baja = `${SITIO}/avisos.html?token=${tokenBaja}`;
  const dia = (f) => f && f.slice(0, 10).split("-").reverse().join("/");
  const lineas = becas.slice(0, 5).map((b) => ({
    nombre: b.nombreBeca,
    url: `${SITIO}/templateBeca.html?id=${b._id}`,
    detalle: [
      esTodaEuropa(b) ? "Europa" : b.paisDestino.length > 2 ? `${b.paisDestino.length} países` : b.paisDestino.join(" y "),
      b.fechaFinAplicacion && `Cierra el ${dia(b.fechaFinAplicacion)}`,
    ].filter(Boolean).join(" · "),
  }));
  const titulo = n === 1 ? "Hay una beca nueva para vos" : `Hay ${n} becas nuevas para vos`;
  const mail = {
    subject: titulo,
    text: `${nombre}, ${titulo.toLowerCase()}. Cumplís los requisitos:\n\n${lineas
      .map((l) => `${l.nombre}\n${l.detalle}\n${l.url}`)
      .join("\n\n")}\n\nPara no recibir más estos avisos: ${baja}`,
    html: marco({
      adelanto: "Cumplís los requisitos y van con lo que buscás.",
      titulo: `${escapar(nombre)}, ${titulo.charAt(0).toLowerCase()}${titulo.slice(1)}`,
      texto: "Cumplís los requisitos y van con lo que buscás.",
      boton: n === 1 ? "Ver la beca" : "Ver mis becas",
      enlace: n === 1 ? lineas[0].url : `${SITIO}/profile.html`,
      extra: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:34px;">${lineas
        .map(
          (l) => `<tr><td align="left" style="padding:16px 0;border-top:1px solid #e3e8ee;${LETRA}color:#56606e;font-size:14px;line-height:1.5;">
        <a href="${l.url}" style="display:block;color:#050f45;font-size:16px;font-weight:700;text-decoration:none;">${escapar(l.nombre)}</a>${escapar(l.detalle)}</td></tr>`
        )
        .join("")}</table>`,
      pie: `Te escribimos porque pediste avisos de becas nuevas, como mucho una vez por semana. <a href="${baja}" style="color:#1d8577;">Dejar de recibirlos</a>.`,
    }),
  };
  if (CLAVE_RESEND)
    return enviarPorResend(persona.email, { ...mail, headers: { "List-Unsubscribe": `<${baja}>` } });
  await transporter.sendMail({ from: { name: "TodoBeca®", address: REMITENTE }, to: persona.email, ...mail });
};

// Al dueño del sitio: queda poco saldo en OpenAI, o ya no queda
const enviarAvisoSaldo = async (tipo, { cargado, gastado }, token) => {
  const plata = (n) => `US$${Math.max(n, 0).toFixed(2).replace(".", ",")}`;
  const listo = `${process.env.API_URL || "https://backend-8vsm.onrender.com"}/avisos/saldo?token=${token}`;
  const cargar = "https://platform.openai.com/settings/organization/billing";
  const agotado = tipo === "agotado";
  const titulo = agotado ? "Se terminó el saldo de OpenAI" : "Queda poco saldo en OpenAI";
  const texto = agotado
    ? "El chat y la lectura del CV no van a funcionar hasta que cargues saldo. El resto del sitio sigue andando."
    : `Quedan más o menos ${plata(cargado - gastado)} de los ${plata(cargado)} que cargaste. Cuando se terminen, el chat y la lectura del CV dejan de funcionar.`;
  const mail = {
    subject: titulo,
    text: `${texto}\n\nCargar saldo: ${cargar}\n\nCuando lo cargues, avisale al sitio para que vuelva a contar: ${listo}`,
    html: marco({
      adelanto: texto,
      titulo,
      texto,
      boton: "Cargar saldo",
      enlace: cargar,
      extra: `<p style="margin:26px 0 0;color:#56606e;font-size:15px;line-height:1.6;">¿Ya lo cargaste? <a href="${listo}" style="color:#1d8577;font-weight:700;">Avisale al sitio</a> para que vuelva a contar.</p>`,
      pie: "Es un cálculo del sitio y puede diferir un poco del saldo que ves en OpenAI.",
    }),
  };
  const para = process.env.MAIL_AVISOS || CORREO;
  if (CLAVE_RESEND) return enviarPorResend(para, mail);
  await transporter.sendMail({ from: { name: "TodoBeca®", address: REMITENTE }, to: para, ...mail });
};

const enDias = (n) => (n === 0 ? "hoy" : n === 1 ? "mañana" : `en ${n} días`);
const fechaLarga = (f) =>
  new Date(`${f.slice(0, 10)}T12:00:00Z`).toLocaleDateString("es-AR", { timeZone: "UTC", day: "numeric", month: "long" });

// A quien guardó una beca o pidió un recordatorio. La lista viene con la que cierra antes en primer lugar.
const ETAPA = {
  mes: {
    titulo: "arrancá con los papeles",
    texto: "Es lo que más tarda. Pedí ya tus títulos, tus notas y las cartas de recomendación.",
  },
  quincena: {
    titulo: "¿cómo viene la carta?",
    texto: "Es un buen momento para releerla y revisar que cuente lo que te distingue.",
  },
  final: {
    titulo: "faltan pocos días",
    texto: "Revisá que no falte ningún papel y mandala con tiempo.",
  },
};
const enviarRecordatorio = async (persona, lista, tokenBaja) => {
  const nombre = persona.personalData?.firstName || "";
  const baja = `${SITIO}/avisos.html?de=postulaciones&token=${tokenBaja}`;
  const url = (b) => (b.slug ? `${SITIO}/${b.slug}` : `${SITIO}/templateBeca.html?id=${b._id}`);
  const [primera, ...otras] = lista;
  const { titulo, texto } = ETAPA[primera.etapa];
  const reunion = `${SITIO}/asesoramiento.html`;
  const final = primera.etapa === "final";
  const cierra = (x) => `cierra ${enDias(x.dias)}, el ${fechaLarga(x.beca.fechaFinAplicacion)}`;
  const conNombre = nombre ? `${nombre}, ${titulo}` : titulo.replace(/^(¿?)(.)/, (_, a, b) => a + b.toUpperCase());
  await mandar(persona.email, {
    subject: `Cierra ${enDias(primera.dias)}: ${primera.beca.nombreBeca}`,
    text: `${conNombre}\n\n${primera.beca.nombreBeca} ${cierra(primera)}. ${texto}\n\nVer la beca: ${url(primera.beca)}\nPedir una reunión gratis: ${reunion}${
      otras.length ? `\n\nTambién se acercan:\n${otras.map((x) => `${x.beca.nombreBeca}: ${cierra(x)}. ${url(x.beca)}`).join("\n")}` : ""
    }\n\nPara no recibir más estos avisos: ${baja}`,
    html: marco({
      adelanto: `${escapar(primera.beca.nombreBeca)} ${cierra(primera)}.`,
      titulo: escapar(conNombre),
      texto: `<a href="${url(primera.beca)}" style="color:#050f45;font-weight:700;">${escapar(primera.beca.nombreBeca)}</a> ${cierra(primera)}.<br /><br />${texto}`,
      boton: final ? "Ver la beca" : "Pedir mi reunión gratis",
      enlace: final ? url(primera.beca) : reunion,
      extra: `<p style="margin:16px 0 0;color:#56606e;font-size:14px;line-height:1.6;">${
        final
          ? `¿Te trabaste con algo? <a href="${reunion}" style="color:#1d8577;font-weight:700;">Pedí una reunión gratis</a>.`
          : "Son 20 minutos. Miramos cómo venís, ahora que hay tiempo de mejorar."
      }</p>${
        otras.length
          ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:34px;"><tr><td align="left" style="padding:0 0 12px;${LETRA}color:#050f45;font-size:16px;font-weight:800;">También se acercan</td></tr>${otras
              .map(
                (x) => `<tr><td align="left" style="padding:14px 0;border-top:1px solid #e3e8ee;${LETRA}color:#56606e;font-size:14px;line-height:1.5;">
        <a href="${url(x.beca)}" style="display:block;color:#050f45;font-size:16px;font-weight:700;text-decoration:none;">${escapar(x.beca.nombreBeca)}</a>C${cierra(x).slice(1)}</td></tr>`
              )
              .join("")}</table>`
          : ""
      }`,
      pie: `Te escribimos porque pediste un recordatorio de esta beca. <a href="${baja}" style="color:#1d8577;">Dejar de recibir estos avisos</a>.`,
    }),
    headers: { "List-Unsubscribe": `<${baja}>` },
  });
};

// Al dueño del sitio: quiénes guardaron becas
const enviarResumenPostulaciones = async (filas) => {
  const quien = (p) => [p.personalData?.firstName, p.personalData?.lastName].filter(Boolean).join(" ") || p.email;
  const cierra = (b) => (b.fechaFinAplicacion ? `cierra el ${fechaLarga(b.fechaFinAplicacion)}` : "sin fecha de cierre");
  const n = new Set(filas.map((f) => f.persona.email)).size;
  const titulo = n === 1 ? "Una persona guardó becas" : `${n} personas guardaron becas`;
  await mandar(process.env.MAIL_AVISOS || CORREO, {
    subject: titulo,
    text: `${titulo}\n\n${filas.map((f) => `${quien(f.persona)} (${f.persona.email}): ${f.beca.nombreBeca}, ${cierra(f.beca)}`).join("\n")}`,
    html: marco({
      adelanto: "Guardaron estas becas desde el último resumen.",
      titulo,
      texto: "Guardaron estas becas desde el último resumen.",
      boton: "Abrir el panel",
      enlace: "https://todobeca-admin.vercel.app",
      extra: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:34px;">${filas
        .map(
          (f) => `<tr><td align="left" style="padding:14px 0;border-top:1px solid #e3e8ee;${LETRA}color:#56606e;font-size:14px;line-height:1.5;">
        <strong style="display:block;color:#050f45;font-size:16px;">${escapar(quien(f.persona))}</strong><a href="mailto:${escapar(f.persona.email)}" style="color:#1d8577;">${escapar(f.persona.email)}</a><br />${escapar(f.beca.nombreBeca)}, ${cierra(f.beca)}</td></tr>`
        )
        .join("")}</table>`,
      pie: "Llega como mucho una vez por día, solo si hubo alguien nuevo.",
    }),
  });
};

// Al dueño del sitio, los lunes: los números de la semana y la copia de las becas
const enviarSemana = async (datos, copia, enlace) => {
  const n = (evento) => datos.pasos.find((p) => p.evento === evento).ahora;
  const plural = (c, uno, varios) => `${c} ${c === 1 ? uno : varios}`;
  const frase = `${plural(n("visita"), "visita", "visitas")}, ${plural(n("cuenta"), "cuenta nueva", "cuentas nuevas")} y ${plural(n("reunion"), "reunión reservada", "reuniones reservadas")}.`;
  await mandar(process.env.MAIL_AVISOS || CORREO, {
    subject: `Tu semana en TodoBeca®: ${plural(n("visita"), "visita", "visitas")}, ${plural(n("reunion"), "reunión", "reuniones")}`,
    text: `En los últimos 7 días: ${frase}\n\n${datos.pasos.map((p) => `${p.nombre}: ${p.ahora}`).join("\n")}\n\nVer todo: ${enlace}\n\nAdjunta va la copia de seguridad de tus ${copia.cantidad} becas. Guardá este correo.`,
    html: marco({
      adelanto: `En los últimos 7 días: ${frase}`,
      titulo: "Tu semana en TodoBeca®",
      texto: `En los últimos 7 días: ${frase}`,
      boton: "Ver los números",
      enlace,
      extra: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:34px;">${datos.pasos
        .map(
          (p) => `<tr><td align="left" style="padding:12px 0;border-top:1px solid #e3e8ee;${LETRA}color:#56606e;font-size:15px;line-height:1.4;">${p.nombre}${
            datos.comparable ? `<br /><span style="color:#6b7482;font-size:13px;">La semana anterior: ${p.antes}</span>` : ""
          }</td><td align="right" style="padding:12px 0;border-top:1px solid #e3e8ee;${LETRA}color:#050f45;font-size:20px;font-weight:800;">${p.ahora}</td></tr>`
        )
        .join("")}</table>${
        datos.becas.length
          ? `<p style="margin:26px 0 0;color:#56606e;font-size:15px;line-height:1.6;">La beca más vista: <strong style="color:#050f45;">${escapar(datos.becas[0][0])}</strong>.</p>`
          : ""
      }<p style="margin:26px 0 0;padding:16px 18px;border-radius:12px;background:#f3f8f8;color:#56606e;font-size:14px;line-height:1.6;text-align:left;"><strong style="color:#050f45;">Copia de seguridad.</strong> Adjuntas van tus ${copia.cantidad} becas. No hace falta que abras el archivo: con guardar este correo alcanza.</p>`,
      pie: "Llega los lunes. Contamos visitas, no personas: no guardamos quién entró.",
    }),
    attachments: [copia.adjunto],
  });
};

const mandar = async (para, mail) => {
  if (CLAVE_RESEND) return enviarPorResend(para, mail);
  const { reply_to: replyTo, attachments = [], ...resto } = mail;
  await transporter.sendMail({
    from: { name: "TodoBeca®", address: REMITENTE }, to: para, replyTo, ...resto,
    attachments: attachments.map((a) => ({ filename: a.filename, content: a.content, encoding: "base64", contentType: a.content_type })),
  });
};

const cuandoEs = (inicio, zona) => {
  const f = new Date(inicio);
  const dia = f.toLocaleDateString("es-AR", { timeZone: zona, weekday: "long", day: "numeric", month: "long" }).replace(",", "");
  const hora = f.toLocaleTimeString("es-AR", { timeZone: zona, hour: "2-digit", minute: "2-digit", hour12: false });
  return { dia, hora };
};
const BUE = "America/Argentina/Buenos_Aires";

// Invitación para el calendario de la persona: Gmail, Outlook y Apple la reconocen solos.
// Quien invita es info@todobeca.com, no la cuenta de Google.
const paraIcs = (t) => String(t).replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
const doblar = (linea) => {
  const partes = [];
  let actual = "";
  for (const c of linea) {
    if (Buffer.byteLength(actual + c) > 73) {
      partes.push(actual);
      actual = "";
    }
    actual += c;
  }
  return [...partes, actual].join("\r\n ");
};
const fechaIcs = (t) => new Date(t).toISOString().replace(/[-:]|\.\d+/g, "");
function invitacion({ id, inicio, fin, meet, nombre, email }, cancela) {
  const metodo = cancela ? "CANCEL" : "REQUEST";
  const lineas = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//TodoBeca//Reuniones//ES", "CALSCALE:GREGORIAN", `METHOD:${metodo}`, "BEGIN:VEVENT",
    `UID:${id}@todobeca.com`, `SEQUENCE:${cancela ? 1 : 0}`, `STATUS:${cancela ? "CANCELLED" : "CONFIRMED"}`,
    `DTSTAMP:${fechaIcs(Date.now())}`, `DTSTART:${fechaIcs(inicio)}`, `DTEND:${fechaIcs(fin)}`, "SUMMARY:Reunión con TodoBeca®",
    `ORGANIZER;CN="TodoBeca®":mailto:${CORREO}`,
    `ATTENDEE;CN="${String(nombre).replace(/["\r\n]/g, "")}";ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:${email}`,
    ...(meet ? [`LOCATION:${meet}`, `DESCRIPTION:${paraIcs(`Entrá a la videollamada desde ${meet}`)}`] : []),
    ...(cancela ? [] : ["BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Reunión con TodoBeca®", "TRIGGER:-PT30M", "END:VALARM"]),
    "END:VEVENT", "END:VCALENDAR", "",
  ];
  return {
    filename: "reunion-todobeca.ics",
    content: Buffer.from(lineas.map(doblar).join("\r\n")).toString("base64"),
    content_type: `text/calendar; charset=utf-8; method=${metodo}`,
  };
}

// A quien pidió la reunión
const enviarReunion = async (r) => {
  const { dia, hora } = cuandoEs(r.inicio, r.zona);
  const lugar = r.zona === BUE ? "hora de Argentina" : `hora de ${r.zona.split("/").pop().replace(/_/g, " ")}`;
  const cancelar = `${process.env.API_URL || "https://backend-8vsm.onrender.com"}/agenda/cancelar?token=${r.token}`;
  const enGoogle = `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE", text: "Reunión con TodoBeca®", dates: `${fechaIcs(r.inicio)}/${fechaIcs(r.fin)}`,
    details: `Entrá a la videollamada desde ${r.meet}`, location: r.meet, ctz: r.zona,
  })}`;
  const texto = `Nos vemos el ${dia} a las ${hora} (${lugar}). Son 20 minutos, por videollamada.`;
  await mandar(r.email, {
    subject: `Tu reunión con TodoBeca®: ${dia}, ${hora}`,
    text: `${texto}\n\nEntrá desde: ${r.meet}\n\nAgregar a Google Calendar: ${enGoogle}\n\n¿No podés? Cancelala: ${cancelar}`,
    html: marco({
      adelanto: texto,
      titulo: "Tu reunión está confirmada",
      texto: escapar(texto),
      boton: "Entrar a la reunión",
      enlace: r.meet,
      extra: `<p style="margin:26px 0 0;color:#56606e;font-size:15px;line-height:1.6;">Guardá este correo: el botón te lleva a la videollamada ese día. Tené a mano tu CV, si tenés uno.</p>
      <p style="margin:18px 0 0;color:#56606e;font-size:15px;line-height:1.6;">Si no la ves en tu calendario, <a href="${escapar(enGoogle)}" style="color:#1d8577;font-weight:700;">agregala a Google Calendar</a> o abrí el archivo adjunto.</p>
      <p style="margin:14px 0 0;font-size:15px;"><a href="${cancelar}" style="color:#1d8577;font-weight:700;">No puedo, quiero cancelarla</a></p>`,
      pie: "Recibiste este correo porque alguien pidió una reunión en TodoBeca® con esta dirección. Si no fuiste vos, cancelala o ignoralo.",
    }),
    attachments: [invitacion(r)],
  });
};

// Al cancelar: saca la reunión del calendario de la persona
const enviarCancelacion = async (r) => {
  const { dia, hora } = cuandoEs(r.inicio, r.zona || BUE);
  const texto = `Cancelamos la reunión del ${dia} a las ${hora}. Podés elegir otro horario cuando quieras.`;
  await mandar(r.email, {
    subject: `Reunión cancelada: ${dia}, ${hora}`,
    text: `${texto}\n\n${SITIO}/#contact-section`,
    html: marco({ adelanto: texto, titulo: "Reunión cancelada", texto: escapar(texto), boton: "Elegir otro horario", enlace: `${SITIO}/#contact-section`,
      pie: "Recibiste este correo porque tenías una reunión con TodoBeca®." }),
    attachments: [invitacion(r, true)],
  });
};

// Al dueño del sitio: reunión nueva o cancelada
const avisarReunion = async (r) => {
  const { dia, hora } = r.inicio ? cuandoEs(r.inicio, BUE) : { dia: "", hora: "" };
  const titulo = r.cancelada ? "Cancelaron una reunión" : "Tenés una reunión nueva";
  const linea = `${r.nombre || "Alguien"}, ${dia} a las ${hora}.`;
  await mandar(process.env.MAIL_AVISOS || CORREO, {
    subject: `${titulo}: ${r.nombre || ""}, ${dia} ${hora}`,
    text: [linea, r.email, r.mensaje, r.meet].filter(Boolean).join("\n\n"),
    ...(r.email ? { reply_to: r.email } : {}),
    html: marco({
      adelanto: escapar(linea),
      titulo,
      texto: [linea, r.email, r.mensaje].filter(Boolean).map(escapar).join("<br /><br />").replace(/\n/g, "<br />"),
      boton: r.meet ? "Entrar a la reunión" : "Ver mi calendario",
      enlace: r.meet || "https://calendar.google.com",
      pie: "Podés responder este correo para escribirle a la persona.",
    }),
  });
};

const sendMail = async (email, token, firstName, type = "verify") => {
  const reset = type === "reset";
  const enlace = `${SITIO}/${reset ? "reset-password" : "confirmar"}.html?token=${token}`;
  const mail = reset ? mailClave(enlace) : await mailConfirmar(enlace, firstName);

  if (CLAVE_RESEND) return enviarPorResend(email, mail);

  await transporter.sendMail({
    from: { name: "TodoBeca®", address: REMITENTE },
    to: email,
    ...mail,
  });
};

module.exports = sendMail;
module.exports.enviarAvisoBecas = enviarAvisoBecas;
module.exports.enviarAvisoSaldo = enviarAvisoSaldo;
module.exports.enviarRecordatorio = enviarRecordatorio;
module.exports.enviarSemana = enviarSemana;
module.exports.enviarResumenPostulaciones = enviarResumenPostulaciones;
module.exports.enviarReunion = enviarReunion;
module.exports.avisarReunion = avisarReunion;
module.exports.enviarCancelacion = enviarCancelacion;
