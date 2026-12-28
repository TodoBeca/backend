// Reuniones de 20 minutos. Un programita en la cuenta de Google del dueño (AGENDA_URL) dice qué
// está ocupado y crea la reunión con Meet; los horarios que se ofrecen se deciden acá.
const REGLAS = {
  dias: [1, 2, 3, 4, 5], // lunes a viernes
  franjas: [["09:00", "18:00"]], // hora argentina
  duracion: 20,
  cada: 30, // se ofrece a las 9:00, 9:30, 10:00…
  margen: 20, // minutos libres antes y después de cualquier cosa del calendario
  anticipacion: 24, // horas
  ventana: 21, // días hacia adelante
  porDia: 4,
};
const MIN = 60e3;
const DIA = 864e5;
const ARG = -3 * 60 * MIN; // Argentina no cambia la hora
const fechaArg = (t) => new Date(+t + ARG).toISOString().slice(0, 10);
const activa = () => !!process.env.AGENDA_URL;

async function pedir(datos) {
  const r = await fetch(process.env.AGENDA_URL.trim(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
    signal: AbortSignal.timeout(30000),
  });
  const texto = await r.text();
  let json;
  try {
    json = JSON.parse(texto);
  } catch {
    throw new Error(`Google respondió ${r.status} sin datos`);
  }
  if (json.error === "interno") throw new Error(json.detalle);
  return json;
}

function armarHorarios({ ocupado = [], turnos = [], feriados = [] }, ahora = Date.now()) {
  const tomado = ocupado.map(([a, b]) => [+new Date(a) - REGLAS.margen * MIN, +new Date(b) + REGLAS.margen * MIN]);
  const porDia = {};
  turnos.forEach((t) => (porDia[fechaArg(new Date(t))] = (porDia[fechaArg(new Date(t))] || 0) + 1));
  const libres = [];
  for (let n = 0; n <= REGLAS.ventana; n++) {
    const dia = fechaArg(ahora + n * DIA);
    if (!REGLAS.dias.includes(new Date(`${dia}T12:00:00Z`).getUTCDay())) continue;
    if (feriados.includes(dia) || (porDia[dia] || 0) >= REGLAS.porDia) continue;
    for (const [desde, hasta] of REGLAS.franjas) {
      const fin = +new Date(`${dia}T${hasta}:00-03:00`);
      for (let t = +new Date(`${dia}T${desde}:00-03:00`); t + REGLAS.duracion * MIN <= fin; t += REGLAS.cada * MIN) {
        const termina = t + REGLAS.duracion * MIN;
        if (t < ahora + REGLAS.anticipacion * 60 * MIN) continue;
        if (tomado.some(([a, b]) => t < b && termina > a)) continue;
        libres.push(new Date(t).toISOString());
      }
    }
  }
  return libres;
}

let copia = null;
async function horarios(alDia) {
  if (!alDia && copia && Date.now() - copia.cuando < 2 * MIN) return copia.lista;
  const ahora = Date.now();
  const datos = await pedir({
    accion: "ocupado",
    desde: new Date(ahora).toISOString(),
    hasta: new Date(ahora + (REGLAS.ventana + 1) * DIA).toISOString(),
  });
  copia = { cuando: ahora, lista: armarHorarios(datos, ahora) };
  return copia.lista;
}

async function reservar({ inicio, nombre, email, mensaje }) {
  if (!(await horarios(true)).includes(inicio)) return { error: "ocupado" };
  const fin = new Date(+new Date(inicio) + REGLAS.duracion * MIN).toISOString();
  const r = await pedir({ accion: "reservar", inicio, fin, margen: REGLAS.margen, nombre, email, mensaje });
  copia = null;
  if (r.error && !["ocupado", "ya_tiene"].includes(r.error)) throw new Error(r.error);
  return { ...r, inicio, fin };
}

async function cancelar(id) {
  copia = null;
  const r = await pedir({ accion: "cancelar", id });
  if (r.error) throw new Error(r.error);
  return r;
}

module.exports = { activa, horarios, armarHorarios, reservar, cancelar, REGLAS };
