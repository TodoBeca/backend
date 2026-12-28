const { Schema, model } = require("mongoose");

// Cuánto se lleva gastado del saldo cargado en OpenAI (un solo documento)
const creditoSchema = new Schema({
  nombre: { type: String, required: true, unique: true },
  cargado: { type: Number, default: 5 },
  gastado: { type: Number, default: 0 },
  avisoCerca: { type: Date, default: null },
  avisoAgotado: { type: Date, default: null },
});

module.exports = model("CreditoIA", creditoSchema);
