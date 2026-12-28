const express = require("express");
const Users = require("../models/user-model");
const { enviarAvisos } = require("../services/avisos");
const { saldoCargado } = require("../services/ia");
const { leerBaja, leerSaldo } = require("../middlewares/sesion");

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

// Página del mail de saldo. El cambio se hace al tocar el botón, no al abrir el enlace:
// algunos correos abren los enlaces solos para revisarlos.
const pagina = (titulo, cuerpo) => `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><meta name="robots" content="noindex" /><title>${titulo}</title>
<style>body{margin:0;padding:90px 20px;background:#f3f8f8;color:#56606e;font:17px/1.6 Inter,"Segoe UI",Arial,sans-serif;text-align:center}main{max-width:440px;margin:0 auto;padding:38px 30px;border-radius:20px;background:#fff}h1{margin:0 0 12px;color:#050f45;font-size:27px;line-height:1.2}label{display:block;margin:0 0 20px}input{width:110px;margin-top:8px;padding:10px;border:1px solid #ccd5e0;border-radius:10px;font:inherit;text-align:center}button{padding:14px 32px;border:0;border-radius:30px;background:#050f45;color:#fff;font:700 16px/1 inherit;font-family:inherit;cursor:pointer}</style></head><body><main><h1>${titulo}</h1>${cuerpo}</main></body></html>`;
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
