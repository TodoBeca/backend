const Postulacion = require("../models/postulacion-model");
const Users = require("../models/user-model");
const Becas = require("../models/beca-model");
const { hoyArgentina, sigueAbierta } = require("../compartido");
const { enviarRecordatorio, enviarResumenPostulaciones } = require("./emailService");
const { firmarBaja } = require("../middlewares/sesion");

// De la más lejana a la más cercana al cierre
const ETAPAS = [
  { nombre: "mes", dias: 30 },
  { nombre: "quincena", dias: 14 },
  { nombre: "final", dias: 3 },
];

const cierre = (beca) => (beca.fechaFinAplicacion || "").slice(0, 10);
const diasHasta = (beca) =>
  cierre(beca) ? Math.round((Date.parse(cierre(beca)) - Date.parse(hoyArgentina())) / 864e5) : null;

// En qué etapa está hoy la beca, o null si todavía falta más de un mes, ya cerró o no tiene fecha
function etapaDeHoy(beca) {
  const dias = diasHasta(beca);
  if (dias === null || Number.isNaN(dias) || dias < 0) return null;
  return ETAPAS.filter((e) => dias <= e.dias).at(-1)?.nombre || null;
}
const marca = (etapa, beca) => `${etapa}:${cierre(beca)}`;

// Los recordatorios de hoy: un solo correo por persona, aunque tenga varias becas por cerrar
async function enviarRecordatorios(cupo) {
  const todas = await Postulacion.find({ avisar: true }).lean();
  if (!todas.length) return 0;
  const becas = new Map(
    (await Becas.find({ _id: { $in: todas.map((p) => p.beca) } }).lean()).map((b) => [String(b._id), b])
  );
  const porPersona = new Map();
  for (const p of todas) {
    const beca = becas.get(String(p.beca));
    const etapa = beca && etapaDeHoy(beca);
    if (!etapa || p.avisados.includes(marca(etapa, beca))) continue;
    const id = String(p.usuario);
    if (!porPersona.has(id)) porPersona.set(id, []);
    porPersona.get(id).push({ id: p._id, beca, etapa, dias: diasHasta(beca) });
  }
  const orden = [...porPersona].map(([id, lista]) => [id, lista.sort((a, b) => a.dias - b.dias)]).sort((a, b) => a[1][0].dias - b[1][0].dias);

  let enviados = 0;
  for (const [id, lista] of orden) {
    if (enviados >= cupo) break;
    const persona = await Users.findOne({ _id: id, emailVerified: true }).lean();
    if (!persona) continue;
    try {
      await enviarRecordatorio(persona, lista, firmarBaja(id, "postulaciones"));
      enviados++;
      for (const x of lista) await Postulacion.updateOne({ _id: x.id }, { $addToSet: { avisados: marca(x.etapa, x.beca) } });
    } catch (error) {
      console.error("Recordatorio:", error.message);
      if (/Resend 4(01|03|29)/.test(error.message)) break; // sin cupo o sin permiso: sigue mañana
    }
  }
  return enviados;
}

// Al equipo: quiénes se quieren presentar desde el último resumen
async function enviarResumen() {
  const nuevas = await Postulacion.find({ informada: { $ne: true } }).sort({ creada: 1 }).limit(60).lean();
  if (!nuevas.length) return 0;
  const [personas, becas] = await Promise.all([
    Users.find({ _id: { $in: nuevas.map((p) => p.usuario) } }).select("email personalData.firstName personalData.lastName").lean(),
    Becas.find({ _id: { $in: nuevas.map((p) => p.beca) } }).lean(),
  ]);
  const buscar = (lista, id) => lista.find((x) => String(x._id) === String(id));
  const filas = nuevas
    .map((p) => ({ persona: buscar(personas, p.usuario), beca: buscar(becas, p.beca) }))
    .filter((f) => f.persona && f.beca);
  if (filas.length) await enviarResumenPostulaciones(filas);
  await Postulacion.updateMany({ _id: { $in: nuevas.map((p) => p._id) } }, { $set: { informada: true } });
  return filas.length;
}

module.exports = { enviarRecordatorios, enviarResumen, etapaDeHoy, diasHasta, marca, sigueAbierta };
