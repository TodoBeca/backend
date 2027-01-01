const { Schema, model } = require("mongoose");

// Las becas favoritas de cada persona. Con "avisar", además se le recuerda el cierre por correo. Va aparte: no cambia los usuarios ni las becas.
const postulacionSchema = new Schema({
  usuario: { type: Schema.Types.ObjectId, ref: "User", required: true },
  beca: { type: Schema.Types.ObjectId, ref: "Beca", required: true },
  creada: { type: Date, default: Date.now },
  avisar: { type: Boolean, default: true },
  // Correos ya mandados: "etapa:fecha de cierre". Si la beca se extiende, vuelve a avisar.
  avisados: { type: [String], default: [] },
  // Si ya salió en el resumen para el equipo
  informada: { type: Boolean, default: false },
});
postulacionSchema.index({ usuario: 1, beca: 1 }, { unique: true });

module.exports = model("Postulacion", postulacionSchema);
