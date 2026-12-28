// Filtro "¿Qué querés estudiar?": en lugar de descartar, ordena por cercanía.
// 1 = de la carrera elegida · 2 = de un área cercana (nunca en grado) · 3 = abierta a distintas áreas · 0 = no va
const AREAS_ABIERTAS = [
  "Abierto",
  "Proyectos multidisciplinarios",
  "Intercambios o movilidad académica sin restricción disciplinaria",
];

// Áreas cargadas con dos nombres
const MISMA_AREA = { Negocios: "Economía y Negocios" };

// Cada relación vale en los dos sentidos: alcanza con anotarla una vez
const CERCANAS = {
  Salud: ["Medicina", "Psicología", "Biología"],
  Medicina: ["Biología", "Psicología"],
  Biología: ["Química", "Ciencias Ambientales"],
  Química: ["Física", "Ciencias Ambientales"],
  Física: ["Astronomía", "Matemáticas", "Ingeniería"],
  Astronomía: ["Matemáticas"],
  Informática: ["Tecnología", "Ingeniería", "Matemáticas"],
  Ingeniería: ["Tecnología", "Construcción", "Ciencias Ambientales", "Mecánica", "Electrónica", "Electricidad", "Automatización", "Robótica", "Diseño industrial"],
  Tecnología: ["Electrónica", "Automatización", "Robótica"],
  Mecánica: ["Robótica", "Automatización"],
  Electrónica: ["Electricidad", "Robótica", "Automatización"],
  "Economía y Negocios": ["Relaciones Internacionales", "Matemáticas"],
  "Relaciones Internacionales": ["Ciencias Políticas", "Derecho"],
  "Ciencias Políticas": ["Derecho", "Ciencias Sociales"],
  "Ciencias Sociales": ["Sociología", "Antropología", "Historia", "Psicología", "Educación", "Comunicación"],
  Sociología: ["Antropología", "Ciencias Políticas"],
  Educación: ["Psicología", "Idiomas"],
  Historia: ["Antropología", "Arte", "Filosofía", "Literatura"],
  Arte: ["Comunicación", "Diseño industrial", "Literatura"],
  Literatura: ["Filosofía", "Idiomas"],
};

const areaUnica = (area) => MISMA_AREA[area] || area;

function sonCercanas(a, b) {
  return !!(CERCANAS[a]?.includes(b) || CERCANAS[b]?.includes(a));
}

const sinTildes = (texto) =>
  (texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// ¿El nombre de la beca menciona la carrera? Las palabras valen como comienzo ("agro" → "agronomía")
const nombraCarrera = (beca, carrera) => {
  const nombre = ` ${sinTildes(beca.nombreBeca).replace(/[^a-z0-9ñ-]+/g, " ")}`;
  return carrera.palabras.some((p) => nombre.includes(` ${p}`));
};

function cercaniaCarrera(beca, elegida) {
  const area = areaUnica(beca.areaEstudio);
  const carrera = CARRERA.get(elegida) || { propia: elegida, areas: [elegida], palabras: [] };
  if (area === carrera.propia) return 1;
  if (AREAS_ABIERTAS.includes(area)) return 3;
  const deSusAreas = carrera.areas.includes(area);
  if (deSusAreas && nombraCarrera(beca, carrera)) return 1;
  if (deSusAreas) return 2;
  // Lo cercano a un área entera (Biología) sirve; a una carrera puntual (Zoología) ya no
  if (carrera.propia && beca.tipoBeca !== "Grado" && sonCercanas(carrera.propia, area)) return 2;
  return 0;
}

// Con varias elegidas vale la más cercana
function cercaniaArea(beca, elegidas) {
  const niveles = elegidas.map((e) => cercaniaCarrera(beca, e)).filter(Boolean);
  return niveles.length ? Math.min(...niveles) : 0;
}

// Título de cada grupo de tarjetas. "todas" son las becas del grupo, no solo las de la página.
function tituloGrupoArea(nivel, todas, elegidas) {
  const lista = (nombres) =>
    new Intl.ListFormat("es", { type: "conjunction" }).format(nombres);
  const texto = {
    1: [lista(elegidas), ""],
    2: ["Áreas cercanas", lista([...new Set(todas.map((b) => areaUnica(b.areaEstudio)))].sort((a, b) => a.localeCompare(b)))],
    3: ["Abiertas a distintas áreas", "Confirmá que la universidad ofrezca tu especialidad."],
  }[nivel];
  const div = document.createElement("div");
  div.className = "grupo-area";
  div.innerHTML = "<h4></h4><p></p>";
  div.firstChild.textContent = `${texto[0]} (${todas.length})`;
  div.lastChild.textContent = texto[1];
  return div;
}

// ---------- Región y nacionalidad ----------

// Dos regiones que se muestran juntas en el filtro
const REGION_JUNTA = { Centroamérica: "Centroamérica y Caribe", Caribe: "Centroamérica y Caribe" };
const regionesDe = (beca) =>
  [].concat(beca.regionDestino || []).map((r) => REGION_JUNTA[r] || r);

// En el filtro de nacionalidad solo van países de América
const AMERICA = new Set(
  "Antigua y Barbuda|Argentina|Bahamas|Barbados|Belice|Bolivia|Brasil|Canadá|Chile|Colombia|Costa Rica|Cuba|Dominica|Ecuador|El Salvador|Estados Unidos|Granada|Guatemala|Guyana|Haití|Honduras|Jamaica|México|Nicaragua|Panamá|Paraguay|Perú|Puerto Rico|República Dominicana|San Cristóbal y Nieves|San Vicente y las Granadinas|Santa Lucía|Surinam|Trinidad y Tobago|Uruguay|Venezuela".split("|")
);
