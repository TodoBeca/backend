const express = require("express");
const rateLimit = require("express-rate-limit");
const { pedirSesion } = require("../middlewares/sesion");
const { leerCv } = require("../services/leerCv");

const { medir } = require("../services/medicion");

const routerPerfil = express.Router();

// Cada lectura tiene un costo: hasta 8 por persona por día
const limite = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  max: 8,
  keyGenerator: (req) => String(req.sesion.userId),
  message: { codigo: "limite" },
  standardHeaders: true,
  legacyHeaders: false,
});

// Recibe el texto, no el archivo: el PDF nunca sale de la computadora de la persona
routerPerfil.post("/leerCv", pedirSesion, limite, async (req, res) => {
  const texto = typeof req.body?.texto === "string" ? req.body.texto.trim() : "";
  if (texto.length < 80) return res.status(400).json({ codigo: "sin_texto" });
  try {
    const datos = await leerCv(texto);
    if (!datos) return res.status(422).json({ codigo: "no_es_cv" });
    medir("cv");
    res.status(200).json(datos);
  } catch (error) {
    // Solo el motivo: el contenido del CV no va a los registros
    console.error("Leer CV:", error.status || "", error.code || error.name);
    res.status(502).json({ codigo: "error" });
  }
});

module.exports = routerPerfil;
