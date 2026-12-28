const { Schema, model } = require("mongoose");

// Cuándo corrió por última vez cada tarea automática
const tareaSchema = new Schema({
  nombre: { type: String, required: true, unique: true },
  ultima: { type: Date, required: true },
});

module.exports = model("Tarea", tareaSchema);
