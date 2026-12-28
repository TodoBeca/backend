// Compartido por la home, las fichas, el perfil y Quiénes somos

// "2026-12-25" según la hora de Argentina: una beca se ve hasta la medianoche de su último día
const hoyArgentina = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

const sigueAbierta = (beca) =>
  !beca.fechaFinAplicacion || beca.fechaFinAplicacion.slice(0, 10) >= hoyArgentina();

// Becas cargadas con todos los países de Europa, uno por uno
const esTodaEuropa = (beca) =>
  new Set([].concat(beca.paisDestino || [])).size > 30 &&
  [].concat(beca.regionDestino).includes("Europa");
