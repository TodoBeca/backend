const jwt = require("jsonwebtoken");
const Users = require("../models/user-model");
const Becas = require("../models/beca-model");
const Tarea = require("../models/tarea-model");
const { evaluarRequisitos, sigueAbierta, interesBeca } = require("../compartido");
const { enviarAvisoBecas } = require("./emailService");
const { firmarBaja } = require("../middlewares/sesion");
const { enviarRecordatorios, enviarResumen } = require("./postulaciones");
const { enviarSemanal } = require("./medicion");

const DIA = 864e5;
const ENTRE_MAILS = 7 * DIA; // como mucho un mail por semana a cada persona
const POR_VUELTA = 50; // el plan gratis de envíos permite 100 por día

// Se puede llamar cuantas veces se quiera: trabaja una sola vez por día
async function tomarTurno() {
  const ahora = new Date();
  try {
    const r = await Tarea.findOneAndUpdate(
      { nombre: "avisos", ultima: { $lt: new Date(ahora - 20 * 36e5) } },
      { $set: { ultima: ahora } },
      { upsert: true, new: true }
    );
    return !!r;
  } catch (error) {
    if (error.code === 11000) return false; // ya corrió hoy
    throw error;
  }
}

async function enviarAvisos() {
  if (!(await tomarTurno())) return { estado: "ya_corrio" };
  // Primero lo que tiene fecha. Si algo falla, lo demás sale igual.
  const sinFrenar = (nombre, tarea) =>
    tarea.catch((error) => {
      console.error(`${nombre}:`, error.message);
      return 0;
    });
  const recordatorios = await sinFrenar("Recordatorios", enviarRecordatorios(POR_VUELTA));
  await sinFrenar("Resumen", enviarResumen());
  await sinFrenar("Semanal", enviarSemanal());
  const { enviados } = await enviarBecasNuevas(POR_VUELTA - recordatorios);
  return { estado: "ok", enviados, recordatorios };
}

async function enviarBecasNuevas(cupo) {
  const ahora = new Date();
  const personas = await Users.find({
    "scholarshipProfile.alerts": true,
    emailVerified: true,
    $or: [{ "avisos.ultimo": null }, { "avisos.ultimo": { $lt: new Date(ahora - ENTRE_MAILS) } }],
  })
    .sort({ "avisos.ultimo": 1 })
    .lean();
  if (!personas.length) return { enviados: 0 };

  const abiertas = (await Becas.find().lean()).filter(sigueAbierta);
  let enviados = 0;
  for (const persona of personas) {
    if (enviados >= cupo) break;
    // La primera vez solo se anota desde cuándo mirar: lo ya cargado lo vio en su perfil
    const desde = persona.avisos?.desde;
    if (!desde) {
      await Users.updateOne({ _id: persona._id }, { $set: { "avisos.desde": ahora } });
      continue;
    }
    const nuevas = abiertas
      .filter((b) => b._id.getTimestamp() > desde && evaluarRequisitos(persona, b).estado === "si")
      .map((b) => ({ beca: b, interes: interesBeca(persona, b) }))
      .filter((x) => x.interes)
      .sort((a, b) => a.interes - b.interes || (a.beca.fechaFinAplicacion || "9").localeCompare(b.beca.fechaFinAplicacion || "9"))
      .map((x) => x.beca);
    if (!nuevas.length) continue;
    try {
      await enviarAvisoBecas(persona, nuevas, firmarBaja(persona._id));
      enviados++;
      await Users.updateOne({ _id: persona._id }, { $set: { "avisos.desde": ahora, "avisos.ultimo": ahora } });
    } catch (error) {
      console.error("Aviso de becas:", error.message);
      if (/Resend 4(01|03|29)/.test(error.message)) break; // sin cupo o sin permiso: sigue mañana
    }
  }
  return { enviados };
}

module.exports = { enviarAvisos };
