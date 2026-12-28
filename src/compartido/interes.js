// Qué busca cada persona: si una beca le interesa, y cuánto.
// 1 = de lo que quiere estudiar · 2 = de un área cercana · 3 = abierta a distintas áreas · 0 = no va
// (el servidor usa una copia de este archivo para los avisos por mail)
const TIPOS_CERCANOS = { "Estancia de investigación": ["Fondos para investigación"] };

const tieneBusqueda = (usuario) => {
  const s = usuario.scholarshipProfile || {};
  return !!(s.areasOfInterest?.length || s.scholarshipTypes?.length || s.regionsOfInterest?.length || s.when);
};

function interesBeca(usuario, beca) {
  const { areasOfInterest: areas = [], scholarshipTypes: tipos = [], regionsOfInterest: regiones = [] } =
    usuario.scholarshipProfile || {};
  if (tipos.length && !tipos.some((t) => t === beca.tipoBeca || TIPOS_CERCANOS[t]?.includes(beca.tipoBeca))) return 0;
  if (regiones.length && !regionesDe(beca).some((r) => regiones.includes(r))) return 0;
  return areas.length ? cercaniaArea(beca, areas) : 3;
}
