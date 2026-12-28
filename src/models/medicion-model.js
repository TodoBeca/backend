const { Schema, model } = require("mongoose");

// Contadores por día. No guarda quién es la persona: solo cuántas veces pasó cada cosa.
const medicionSchema = new Schema({
  dia: { type: String, required: true }, // "2026-12-28", hora de Argentina
  evento: { type: String, required: true },
  detalle: { type: String, default: "" },
  cantidad: { type: Number, default: 0 },
  vence: { type: Date, expires: 0 }, // se borra solo al año y un mes
});
medicionSchema.index({ dia: 1, evento: 1, detalle: 1 }, { unique: true });

module.exports = model("Medicion", medicionSchema);
