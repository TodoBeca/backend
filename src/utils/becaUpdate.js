// Convertir objetos parciales en herramientas $set exclusivamente sobre campos del esquema.
const simple = new Set([
  "paisDestino", "regionDestino", "nombreBeca", "cantCupos", "nivelAcademico",
  "areaEstudio", "universidadDestino", "paisPostulante", "entidadBecaria",
  "fechaInicioAplicacion", "fechaFinAplicacion", "fechaInicioPrograma",
  "tipoBeca", "destacada", "dificultad", "imagen", "slug"
]);
const groups = {
  duracion: new Set(["duracionMinima", "duracionMaxima", "duracionUnidad"]),
  requisitos: new Set(["nivelAcademicoMin", "idiomaCondicion", "idiomasRequeridos",
    "avalUnivProcedencia", "avalUnivDestino", "edadMax", "cartaRecomendacion",
    "promedioCondicion", "promedioMin", "necesidadEconom",
    "examenesRequeridos", "otros"]),
  cobertura: new Set(["matricula", "estipendio", "pasajes", "seguroMedico",
    "alojamiento", "montoMensualMin", "montoMensualMax"]),
  informacionAdicional: new Set(["sitioWeb", "correoContacto"])
};
class BecaUpdateError extends Error {}
function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
// Nunca sustituir subdocumentos completos: los formularios pueden omitir campos.
function buildBecaUpdate(body) {
  if (!isObject(body)) throw new BecaUpdateError("Se requiere un objeto");
  const update = {};
  for (const [key, value] of Object.entries(body)) {
    if (value === undefined) continue;
    if (simple.has(key)) {
      update[key] = value;
    } else if (Object.hasOwn(groups, key)) {
      if (!isObject(value)) throw new BecaUpdateError("Grupo inválido");
      for (const [field, subvalue] of Object.entries(value)) {
        if (subvalue !== undefined && groups[key].has(field)) {
          update[key + "." + field] = subvalue;
        }
      }
    }
    // Compatibilidad: propiedades auxiliares de formularios e identificadores no se escriben.
  }
  if (!Object.keys(update).length) throw new BecaUpdateError("Actualización vacía");
  return update;
}
module.exports = { buildBecaUpdate, BecaUpdateError };
