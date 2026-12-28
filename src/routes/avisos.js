const express = require("express");
const Users = require("../models/user-model");
const { enviarAvisos } = require("../services/avisos");
const { leerBaja } = require("../middlewares/sesion");

const routerAvisos = express.Router();

routerAvisos.post("/enviar", async (req, res) => {
  try {
    res.status(200).json(await enviarAvisos());
  } catch (error) {
    console.error("Avisos:", error.message);
    res.status(500).json({ estado: "error" });
  }
});

// Desde el enlace del mail, sin iniciar sesión
routerAvisos.post("/baja", async (req, res) => {
  const id = leerBaja(req.body?.token || req.query.token);
  if (!id) return res.status(400).json({ codigo: "enlace" });
  try {
    await Users.updateOne({ _id: id }, { $set: { "scholarshipProfile.alerts": false } });
    res.status(200).json({ ok: true });
  } catch (error) {
    console.error("Baja de avisos:", error.message);
    res.status(500).json({ codigo: "error" });
  }
});

module.exports = routerAvisos;
