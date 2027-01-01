// Quiénes son y qué buscan las personas con cuenta, en totales. Es la base de los informes para
// universidades: de acá nunca sale un nombre, un correo ni ningún dato de una sola persona.
const Users = require("../models/user-model");
const Becas = require("../models/beca-model");
const Medicion = require("../models/medicion-model");
const Postulacion = require("../models/postulacion-model");
const { hoyArgentina } = require("../compartido");

const MINIMO = 10; // un grupo más chico no se comparte: se podría reconocer a alguien
const NIVELES = ["Secundario", "Grado", "Posgrado", "Maestría", "Doctorado", "Posdoctorado"];
const MCER = ["A1", "A2", "B1", "B2", "C1", "C2"];
const PAGO = { 0: "Nada: beca completa", 25: "Hasta el 25%", 50: "Hasta el 50%", 75: "Hasta el 75%", 100: "Todo" };
const GENERO = { F: "Femenino", M: "Masculino", O: "Otro" };
const EDADES = [[18, "Menos de 18"], [23, "18 a 22"], [28, "23 a 27"], [33, "28 a 32"], [39, "33 a 38"], [Infinity, "39 o más"]];

const normal = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const lista = (v) => [...new Set([].concat(v || []).filter(Boolean))];

function edad(nacio, hoy) {
  if (!nacio) return null;
  const n = new Date(nacio).toISOString().slice(0, 10);
  const anios = hoy.slice(0, 4) - n.slice(0, 4) - (hoy.slice(5) < n.slice(5) ? 1 : 0);
  return anios > 5 && anios < 100 ? anios : null;
}
const titulo = (u) => lista(u.academicData?.map((e) => e.degree)).sort((a, b) => NIVELES.indexOf(b) - NIVELES.indexOf(a))[0];
const ingles = (u) => {
  const nivel = u.languages?.find((l) => l.language === "Inglés")?.level;
  return nivel || (u.languages?.length ? "No lo cargó" : null);
};

// Cada tema: qué contesta cada persona (una o varias cosas) y, si tiene, el orden de las respuestas
const TEMAS = [
  ["carreras", "Qué quieren estudiar", (u) => lista(u.scholarshipProfile?.areasOfInterest)],
  ["niveles", "Qué nivel buscan", (u) => lista(u.scholarshipProfile?.scholarshipTypes)],
  ["regiones", "Dónde quieren estudiar", (u) => lista(u.scholarshipProfile?.regionsOfInterest)],
  ["cuando", "Cuándo quieren empezar", (u) => lista(u.scholarshipProfile?.when)],
  ["pago", "Qué parte de la cuota podrían pagar", (u) => lista(PAGO[u.scholarshipProfile?.payShare]), Object.values(PAGO)],
  ["nacionalidad", "Nacionalidad", (u) => lista(u.personalData?.nationality)],
  ["residencia", "País donde viven", (u) => lista(u.personalData?.residenceCountry)],
  ["edad", "Edad", (u, hoy) => { const a = edad(u.personalData?.birthDate, hoy); return a === null ? [] : [EDADES.find(([tope]) => a < tope)[1]]; }, EDADES.map(([, t]) => t)],
  ["genero", "Género", (u) => lista(GENERO[u.personalData?.gender])],
  ["titulo", "Título más alto, terminado o en curso", (u) => lista(titulo(u)), NIVELES],
  ["estudios", "Qué estudiaron", (u) => lista(u.academicData?.filter((e) => e.degree !== "Secundario").map((e) => e.discipline))],
  ["universidades", "De qué universidades vienen", (u) => lista(u.academicData?.filter((e) => e.degree !== "Secundario").map((e) => e.institution))],
  ["ingles", "Nivel de inglés", (u) => lista(ingles(u)), [...MCER, "No lo cargó"]],
];

// Junta lo que es igual salvo mayúsculas o tildes ("abogacia", "Abogacía") y se queda con la forma más usada
function contar(personas, respuestas, orden, hoy) {
  const grupos = new Map();
  let base = 0;
  for (const u of personas) {
    const dadas = new Map(respuestas(u, hoy).map((t) => [normal(t), String(t).trim()]).filter(([k]) => k));
    if (dadas.size) base++;
    for (const [clave, texto] of dadas) {
      const g = grupos.get(clave) || { n: 0, formas: {} };
      g.n++;
      g.formas[texto] = (g.formas[texto] || 0) + 1;
      grupos.set(clave, g);
    }
  }
  const filas = [...grupos.values()].map((g) => [Object.entries(g.formas).sort((a, b) => b[1] - a[1])[0][0], g.n]);
  filas.sort(orden ? (a, b) => orden.indexOf(a[0]) - orden.indexOf(b[0]) : (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es"));
  return { base, filas };
}

// Para compartir: sin grupos chicos, con el total redondeado para abajo y porcentajes sin decimales,
// así no se puede deducir por resta cuántos faltan
function cuidar({ base, filas }) {
  const alcanza = base >= MINIMO;
  const quedan = alcanza ? filas.filter(([, n]) => n >= MINIMO) : [];
  return {
    base: alcanza ? Math.floor(base / 10) * 10 : 0,
    filas: quedan.map(([t, n]) => [t, null, Math.round((n / base) * 100)]),
    ocultas: filas.length > quedan.length,
  };
}
const abrir = ({ base, filas }) => ({ base, filas: filas.map(([t, n]) => [t, n, Math.round((n / base) * 100)]), ocultas: false });

async function informe({ carrera = "", nivel = "", region = "", nacionalidad = "", compartir } = {}) {
  const hoy = hoyArgentina();
  const paraCompartir = compartir === "1";
  const todas = await Users.find({ emailVerified: true, fueraDeInformes: { $ne: true }, role: { $not: /admin/i } })
    .select("personalData.birthDate personalData.gender personalData.nationality personalData.residenceCountry academicData languages scholarshipProfile")
    .lean();
  const pide = (valores, buscado) => !buscado || lista(valores).some((v) => normal(v) === normal(buscado));
  const elegidas = todas.filter((u) => {
    const s = u.scholarshipProfile || {};
    return pide(s.areasOfInterest, carrera) && pide(s.scholarshipTypes, nivel) && pide(s.regionsOfInterest, region) && pide(u.personalData?.nationality, nacionalidad);
  });
  const completo = (u) => !!(u.personalData?.birthDate && u.personalData?.nationality && u.academicData?.length && u.languages?.length);
  const opciones = (respuestas) => contar(todas, respuestas, null, hoy).filas.map(([t]) => t).sort((a, b) => a.localeCompare(b, "es"));
  const tema = (id) => TEMAS.find(([x]) => x === id)[2];
  const cuenta = (n) => (!paraCompartir ? n : n >= MINIMO ? Math.floor(n / 10) * 10 : null);

  const respuesta = {
    fecha: hoy,
    minimo: MINIMO,
    paraCompartir,
    personas: cuenta(elegidas.length),
    completos: cuenta(elegidas.filter(completo).length),
    opciones: { carrera: opciones(tema("carreras")), nivel: opciones(tema("niveles")), region: opciones(tema("regiones")), nacionalidad: opciones(tema("nacionalidad")) },
    temas: TEMAS.map(([id, nombre, respuestas, orden]) => ({ id, nombre, ...(paraCompartir ? cuidar : abrir)(contar(elegidas, respuestas, orden, hoy)) })),
  };

  // Lo que se busca en el sitio, con cuenta o sin ella. No depende de los filtros: no se sabe quién buscó.
  const desde = new Date(Date.parse(`${hoy}T12:00:00Z`) - 89 * 864e5).toISOString().slice(0, 10);
  const buscado = async (evento) =>
    (await Medicion.aggregate([
      { $match: { evento, dia: { $gte: desde } } },
      { $group: { _id: "$detalle", n: { $sum: "$cantidad" } } },
      { $sort: { n: -1, _id: 1 } },
      { $limit: 30 },
    ])).map((x) => [x._id, x.n]);
  const visibles = (filas) => (paraCompartir ? filas.filter(([, n]) => n >= MINIMO) : filas);
  const [carreras, paises, cobertura, guardadas] = await Promise.all([
    buscado("busca_carrera"),
    buscado("busca_pais"),
    buscado("busca_cobertura"),
    Postulacion.aggregate([{ $group: { _id: "$beca", n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 20 }]),
  ]);
  const nombres = new Map((await Becas.find({ _id: { $in: guardadas.map((g) => g._id) } }).select("nombreBeca").lean()).map((b) => [String(b._id), b.nombreBeca]));
  respuesta.sitio = [
    { id: "busca_carrera", nombre: "Carreras más buscadas en el sitio", filas: visibles(carreras) },
    { id: "busca_pais", nombre: "Países más buscados en el sitio", filas: visibles(paises) },
    { id: "busca_cobertura", nombre: "Buscan solo cobertura completa", filas: visibles(cobertura).map(([, n]) => ["Veces que usaron el filtro", n]) },
    { id: "favoritas", nombre: "Becas más guardadas", filas: visibles(guardadas.filter((g) => nombres.has(String(g._id))).map((g) => [nombres.get(String(g._id)), g.n])) },
  ];
  return respuesta;
}

module.exports = informe;
