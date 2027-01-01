// Guarda en memoria la lista de becas ya armada, para no pedirla entera a la
// base en cada visita. Se vacía al crear, editar o borrar una beca. Además se
// renueva sola cada 10 minutos, por si algo se cambia directamente en la base.
const slugify = require("slugify");
const Becas = require("../models/beca-model");

// La convocatoria oficial y su contacto son solo para el panel: no viajan al sitio
const sinEnlace = (clave, valor) => (clave === "informacionAdicional" ? undefined : valor);

// La dirección propia de cada beca (todobeca.com/nombre-de-la-beca). Si dos se llaman igual
// no se manda: el sitio las enlaza con su identificador, para no abrir la otra.
function conDireccion(becas) {
  const lista = becas.map((b) => ({ ...(b.toObject ? b.toObject() : b), slug: slugify(b.nombreBeca || "", { lower: true, strict: true }) }));
  const veces = {};
  lista.forEach((b) => (veces[b.slug] = (veces[b.slug] || 0) + 1));
  return lista.map(({ slug, ...b }) => (slug && veces[slug] === 1 ? { ...b, slug } : b));
}

const VIGENCIA = 10 * 60 * 1000;

let guardada = null; // { texto, hora }
let enCurso = null; // pedido a la base que todavía no terminó
let version = 0;

function pedir() {
  if (enCurso) return enCurso;

  const versionPedida = version;
  const pedido = Becas.find()
    .then((becas) => {
      const texto = becas.length ? JSON.stringify(conDireccion(becas), sinEnlace) : null;
      // Si hubo un cambio mientras tanto, esta lista ya es vieja: no se guarda
      if (texto && versionPedida === version) {
        guardada = { texto, hora: Date.now() };
      }
      return texto;
    })
    .finally(() => {
      if (enCurso === pedido) enCurso = null;
    });

  enCurso = pedido;
  return pedido;
}

async function obtener() {
  if (!guardada) return pedir();

  if (Date.now() - guardada.hora > VIGENCIA) {
    // Se entrega la que hay y se renueva por detrás
    pedir().catch((error) => console.error("Lista de becas:", error));
  }
  return guardada.texto;
}

function vaciar() {
  version++;
  guardada = null;
  enCurso = null;
}

module.exports = { obtener, vaciar };
