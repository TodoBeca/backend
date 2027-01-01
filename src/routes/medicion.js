const express = require("express");
const { medirDesdeSitio, resumen } = require("../services/medicion");
const { leerMedicion, pedirAdmin } = require("../middlewares/sesion");
const pagina = require("../utils/pagina");
const informe = require("../services/informe");

const rateLimit = require("express-rate-limit");

const routerMedicion = express.Router();
const limite = rateLimit({ windowMs: 15 * 60 * 1000, max: 120 });

// El navegador lo manda como texto, sin esperar respuesta
routerMedicion.post("/", limite, express.text({ limit: "1kb" }), async (req, res) => {
  try {
    const datos = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    await medirDesdeSitio(datos || {});
  } catch {} // lo que no se entiende, no se cuenta
  res.status(204).end();
});

const escapar = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ORIGEN = { google: "Google", instagram: "Instagram", linkedin: "LinkedIn", facebook: "Facebook", whatsapp: "WhatsApp", ia: "Un asistente de IA", correo: "Nuestros correos", directo: "Escribieron la dirección", otro: "Otros sitios" };
const PAGINA = { inicio: "Inicio", "quienes-somos": "Quiénes somos", informes: "Informes de países", faq: "Preguntas frecuentes", asesoramiento: "Quiero asesoramiento", registro: "Crear cuenta", beca: "Página de una beca" };
const tabla = (filas, vacio) =>
  filas.length ? `<table>${filas.map(([n, v]) => `<tr><td>${escapar(n)}</td><th>${v}</th></tr>`).join("")}</table>` : `<p>${vacio}</p>`;

// Desde el enlace del correo semanal
routerMedicion.get("/ver", async (req, res) => {
  if (!leerMedicion(req.query.token)) return res.status(400).send(pagina("El enlace no sirve", "<p>Buscá el último correo semanal y entrá desde ahí.</p>"));
  const dias = req.query.dias === "28" ? 28 : 7;
  try {
    const r = await resumen(dias);
    const enlace = (n) => (n === dias ? `<strong>Últimos ${n} días</strong>` : `<a href="?dias=${n}&token=${encodeURIComponent(req.query.token)}">Últimos ${n} días</a>`);
    const cuerpo = `<style>main{max-width:560px}h2{margin:34px 0 8px;color:#050f45;font-size:20px;text-align:left}table{width:100%;border-collapse:collapse;text-align:left}td,th{padding:11px 0;border-top:1px solid #e3e8ee}th{color:#050f45;font-size:19px;text-align:right}small{display:block;color:#6b7482}a{color:#1d8577;font-weight:700}</style>
<p>${enlace(7)} &nbsp;·&nbsp; ${enlace(28)}</p>
<table>${r.pasos.map((p) => `<tr><td>${p.nombre}${r.comparable ? `<small>Antes: ${p.antes}</small>` : ""}</td><th>${p.ahora}</th></tr>`).join("")}</table>
<h2>De dónde llegan</h2>${tabla(r.origenes.map(([o, n]) => [ORIGEN[o] || o, n]), "Todavía no hay visitas.")}
<h2>Qué páginas miran</h2>${tabla(r.paginas.map(([p, n]) => [PAGINA[p] || p, n]), "Todavía no hay visitas.")}
<h2>Las becas más vistas</h2>${tabla(r.becas, "Todavía nadie abrió una beca.")}`;
    res.set("Cache-Control", "no-store").set("Referrer-Policy", "no-referrer").send(pagina("Cómo viene TodoBeca®", cuerpo));
  } catch (error) {
    console.error("Ver medición:", error.message);
    res.status(500).send(pagina("No se pudo cargar", "<p>Probá de nuevo en un rato.</p>"));
  }
});

// Los totales para los informes a universidades, en el panel
routerMedicion.get("/informe", pedirAdmin, async (req, res) => {
  try {
    res.set("Cache-Control", "no-store").json(await informe(req.query));
  } catch (error) {
    console.error("Informe:", error.message);
    res.status(500).json({ message: "No se pudo armar el informe." });
  }
});

module.exports = routerMedicion;
