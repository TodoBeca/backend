const express = require("express");
const Users = require("../models/user-model");
const Postulacion = require("../models/postulacion-model");
const { enviarAvisos } = require("../services/avisos");
const { saldoCargado } = require("../services/ia");
const { leerBaja, leerSaldo } = require("../middlewares/sesion");

const pagina = require("../utils/pagina");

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
  const baja = leerBaja(req.body?.token || req.query.token);
  if (!baja) return res.status(400).json({ codigo: "enlace" });
  try {
    if (baja.de === "postulaciones") await Postulacion.updateMany({ usuario: baja.id }, { $set: { avisar: false } });
    else await Users.updateOne({ _id: baja.id }, { $set: { "scholarshipProfile.alerts": false } });
    res.status(200).json({ ok: true });
  } catch (error) {
    console.error("Baja de avisos:", error.message);
    res.status(500).json({ codigo: "error" });
  }
});

// Página del mail de saldo. El cambio se hace al tocar el botón, no al abrir el enlace:
// algunos correos abren los enlaces solos para revisarlos.
const VENCIDO = pagina("El enlace no sirve", "<p>Buscá el último correo de saldo y probá desde ahí.</p>");

routerAvisos.get("/saldo", (req, res) => {
  if (!leerSaldo(req.query.token)) return res.status(400).send(VENCIDO);
  res.send(
    pagina(
      "¿Ya cargaste saldo?",
      `<form method="post"><label>¿Cuánto saldo tenés ahora en OpenAI, en dólares?<br /><input type="number" name="monto" value="5" min="1" max="1000" step="0.01" required /></label><button type="submit">Listo, ya cargué</button></form>`
    )
  );
});
routerAvisos.post("/saldo", express.urlencoded({ extended: false }), async (req, res) => {
  if (!leerSaldo(req.query.token)) return res.status(400).send(VENCIDO);
  const monto = Number(req.body?.monto);
  if (!(monto >= 1 && monto <= 1000)) return res.status(400).send(pagina("Revisá el monto", "<p>Volvé atrás y escribí cuántos dólares hay.</p>"));
  try {
    await saldoCargado(monto);
    res.send(pagina("¡Listo!", "<p>Te avisamos cuando vuelva a quedar poco.</p>"));
  } catch (error) {
    console.error("Saldo:", error.message);
    res.status(500).send(pagina("No se pudo guardar", "<p>Probá de nuevo en un rato.</p>"));
  }
});

module.exports = routerAvisos;
