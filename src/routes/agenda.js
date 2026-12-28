const express = require("express");
const rateLimit = require("express-rate-limit");
const agenda = require("../services/agenda");
const { enviarReunion, enviarCancelacion, avisarReunion } = require("../services/emailService");
const { firmarTurno, leerTurno } = require("../middlewares/sesion");
const pagina = require("../utils/pagina");

const { medir } = require("../services/medicion");

const routerAgenda = express.Router();
const texto = (v, largo) => (typeof v === "string" ? v.replace(/[\u0000-\u0009\u000b-\u001f]/g, " ").trim().slice(0, largo) : "");

routerAgenda.get("/horarios", async (req, res) => {
  if (!agenda.activa()) return res.json({ horarios: [] });
  try {
    res.set("Cache-Control", "no-store").json({ horarios: await agenda.horarios(), duracion: agenda.REGLAS.duracion });
  } catch (error) {
    console.error("Agenda:", error.message);
    res.status(502).json({ codigo: "error" });
  }
});

// Cada pedido manda un mail: pocos por persona
const limite = rateLimit({ windowMs: 60 * 60 * 1000, max: 5, message: { codigo: "limite" }, standardHeaders: true, legacyHeaders: false });

routerAgenda.post("/reservar", limite, async (req, res) => {
  const nombre = texto(`${texto(req.body?.nombre, 60)} ${texto(req.body?.apellido, 60)}`, 120).replace(/\s+/g, " ");
  const email = texto(req.body?.email, 160).toLowerCase();
  const mensaje = texto(req.body?.mensaje, 2000);
  let zona = texto(req.body?.zona, 60);
  try {
    new Intl.DateTimeFormat("es", { timeZone: zona || undefined });
  } catch {
    zona = "";
  }
  if (!nombre || !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return res.status(400).json({ codigo: "datos" });
  if (!agenda.activa()) return res.status(503).json({ codigo: "error" });
  let turno;
  try {
    turno = await agenda.reservar({ inicio: String(req.body?.inicio || ""), nombre, email, mensaje });
  } catch (error) {
    console.error("Reservar reunión:", error.message);
    return res.status(502).json({ codigo: "error" });
  }
  if (turno.error) return res.status(409).json({ codigo: turno.error });
  medir("reunion");
  const datos = { id: turno.id, meet: turno.meet, inicio: turno.inicio, fin: turno.fin, nombre, email, mensaje, zona: zona || "America/Argentina/Buenos_Aires" };
  datos.token = firmarTurno({ id: datos.id, inicio: datos.inicio, fin: datos.fin, nombre, email, zona: datos.zona });
  avisarReunion(datos).catch((error) => console.error("Aviso de reunión:", error.message));
  try {
    await enviarReunion(datos);
    res.json({ ok: true, correo: true });
  } catch (error) {
    console.error("Mail de reunión:", error.message);
    res.json({ ok: true, correo: false, meet: turno.meet }); // la reunión quedó igual: se muestra el enlace en pantalla
  }
});

const VENCIDO = pagina("El enlace no sirve", "<p>Escribinos a info@todobeca.com y lo resolvemos.</p>");
routerAgenda.get("/cancelar", (req, res) => {
  if (!leerTurno(req.query.token)) return res.status(400).send(VENCIDO);
  res.send(pagina("¿Cancelás la reunión?", '<p>Después podés pedir otra cuando quieras.</p><form method="post"><button type="submit">Sí, cancelar</button></form>'));
});
routerAgenda.post("/cancelar", async (req, res) => {
  const turno = leerTurno(req.query.token);
  if (!turno) return res.status(400).send(VENCIDO);
  try {
    const r = await agenda.cancelar(turno.id);
    if (!r.ya) {
      const queja = (error) => console.error("Aviso de reunión:", error.message);
      avisarReunion({ cancelada: true, nombre: r.nombre, inicio: r.inicio }).catch(queja);
      if (turno.email) enviarCancelacion(turno).catch(queja);
    }
    res.send(pagina("Reunión cancelada", '<p>Gracias por avisar. <a href="https://todobeca.com/#contact-section">Elegir otro horario</a></p>'));
  } catch (error) {
    console.error("Cancelar reunión:", error.message);
    res.status(502).send(pagina("No se pudo cancelar", "<p>Probá de nuevo o escribinos a info@todobeca.com.</p>"));
  }
});

module.exports = routerAgenda;
