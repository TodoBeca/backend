const zlib = require("zlib");
const { isValidObjectId } = require("mongoose");
const Medicion = require("../models/medicion-model");
const Becas = require("../models/beca-model");
const Pais = require("../models/pais-model");
const Tarea = require("../models/tarea-model");
const { hoyArgentina, CARRERAS, ESPECIALIDADES } = require("../compartido");

const DIA = 864e5;

// Suma uno. Medir nunca frena ni rompe lo que la persona está haciendo.
function medir(evento, detalle = "") {
  const clave = { dia: hoyArgentina(), evento, detalle };
  const sumar = () => Medicion.updateOne(clave, { $inc: { cantidad: 1 }, $setOnInsert: { vence: new Date(Date.now() + 400 * DIA) } }, { upsert: true });
  return sumar()
    .catch((error) => (error.code === 11000 ? sumar() : Promise.reject(error))) // dos a la vez
    .catch((error) => console.error("Medición:", error.message));
}

// Lo que puede mandar el sitio. Cualquier otra cosa se descarta.
const ORIGENES = ["google", "instagram", "linkedin", "facebook", "whatsapp", "ia", "correo", "directo", "otro"];
const PAGINAS = ["inicio", "quienes-somos", "informes", "faq", "asesoramiento", "registro", "beca"];
const BUSCABLES = new Set([...CARRERAS, ...ESPECIALIDADES].map((c) => c.nombre));
async function medirDesdeSitio({ evento, detalle } = {}) {
  if (typeof detalle !== "string") return false;
  if (evento === "visita" && ORIGENES.includes(detalle)) return medir(evento, detalle), true;
  if (evento === "pagina" && PAGINAS.includes(detalle)) return medir(evento, detalle), true;
  if (evento === "beca" && /^[a-f0-9]{24}$/.test(detalle) && isValidObjectId(detalle) && (await Becas.exists({ _id: detalle }))) return medir(evento, detalle), true;
  if (evento === "busca_carrera" && BUSCABLES.has(detalle)) return medir(evento, detalle), true;
  if (evento === "busca_cobertura" && detalle === "completa") return medir(evento, detalle), true;
  if (evento === "busca_pais" && detalle.length < 60 && (await Becas.exists({ paisDestino: detalle }))) return medir(evento, detalle), true;
  return false;
}

const restar = (dia, n) => new Date(Date.parse(`${dia}T12:00:00Z`) - n * DIA).toISOString().slice(0, 10);

// Los números de los últimos días y los del período anterior, para comparar
async function resumen(dias) {
  const hoy = hoyArgentina();
  const desde = restar(hoy, dias - 1);
  const antes = restar(hoy, dias * 2 - 1);
  const filas = await Medicion.find({ dia: { $gte: antes } }).lean();
  const sumar = (evento, actual, detalle) =>
    filas
      .filter((f) => f.evento === evento && f.dia >= desde === actual && (detalle === undefined || f.detalle === detalle))
      .reduce((t, f) => t + f.cantidad, 0);
  const PASOS = [
    ["visita", "Visitas al sitio"],
    ["beca", "Fichas de becas vistas"],
    ["cuenta", "Cuentas creadas"],
    ["cuenta_confirmada", "Cuentas confirmadas"],
    ["cv", "CV subidos"],
    ["postulacion", "Becas guardadas"],
    ["reunion", "Reuniones reservadas"],
  ];
  const ranking = (evento) => {
    const total = new Map();
    for (const f of filas) if (f.evento === evento && f.dia >= desde) total.set(f.detalle, (total.get(f.detalle) || 0) + f.cantidad);
    return [...total].sort((a, b) => b[1] - a[1]);
  };
  const masVistas = ranking("beca").slice(0, 10);
  const nombres = new Map(
    (await Becas.find({ _id: { $in: masVistas.map(([id]) => id) } }).select("nombreBeca").lean()).map((b) => [String(b._id), b.nombreBeca])
  );
  return {
    dias,
    // Sin datos de todo el período anterior no hay con qué comparar
    comparable: filas.some((f) => f.dia <= antes),
    pasos: PASOS.map(([evento, nombre]) => ({ evento, nombre, ahora: sumar(evento, true), antes: sumar(evento, false) })),
    origenes: ranking("visita"),
    paginas: ranking("pagina"),
    becas: masVistas.map(([id, n]) => [nombres.get(id) || "Beca borrada", n]),
  };
}

// Una vez por semana, los lunes. El primero sale enseguida.
async function tocaSemanal(ahora = new Date()) {
  const previa = await Tarea.findOne({ nombre: "semanal" }).lean();
  if (!previa) return true;
  const pasaron = ahora - previa.ultima;
  const lunes = new Date(`${hoyArgentina()}T12:00:00Z`).getUTCDay() === 1;
  return (lunes && pasaron > 2 * DIA) || pasaron > 8 * DIA;
}
const anotarSemanal = () => Tarea.updateOne({ nombre: "semanal" }, { $set: { ultima: new Date() } }, { upsert: true });

// Copia de seguridad: becas y países completos. Sin datos de usuarios, porque viaja por correo.
async function copiaDeSeguridad() {
  const [becas, paises] = await Promise.all([Becas.find().lean(), Pais.find().lean()]);
  if (!becas.length) throw new Error("copia vacía");
  const texto = JSON.stringify({ fecha: new Date().toISOString(), becas, paises });
  return {
    cantidad: becas.length,
    adjunto: {
      filename: `copia-becas-${hoyArgentina()}.json.gz`,
      content: zlib.gzipSync(texto, { level: 9 }).toString("base64"),
      content_type: "application/gzip",
    },
  };
}

async function enviarSemanal() {
  if (!(await tocaSemanal())) return false;
  const { enviarSemana } = require("./emailService");
  const { firmarMedicion } = require("../middlewares/sesion");
  const [datos, copia] = await Promise.all([resumen(7), copiaDeSeguridad()]);
  await enviarSemana(datos, copia, `https://backend-8vsm.onrender.com/medicion/ver?token=${firmarMedicion()}`);
  await anotarSemanal();
  return true;
}

module.exports = { medir, medirDesdeSitio, resumen, copiaDeSeguridad, enviarSemanal };
