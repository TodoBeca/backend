const express = require("express");
const { isValidObjectId } = require("mongoose");
const Postulacion = require("../models/postulacion-model");
const Becas = require("../models/beca-model");
const { pedirSesion } = require("../middlewares/sesion");
const { etapaDeHoy, marca, sigueAbierta } = require("../services/postulaciones");

const { medir } = require("../services/medicion");

const routerPostulaciones = express.Router();
const MAXIMO = 40;

const mostrar = (p, b) => ({
  beca: String(b._id),
  nombre: b.nombreBeca,
  slug: b.slug || "",
  cierre: (b.fechaFinAplicacion || "").slice(0, 10),
  avisar: p.avisar,
});

const conErrores = (accion) => async (req, res) => {
  try {
    await accion(req, res);
  } catch (error) {
    console.error("Postulaciones:", error.message);
    res.status(500).json({ codigo: "error" });
  }
};

routerPostulaciones.use(pedirSesion);

// Cada persona ve y cambia solo las suyas: el usuario sale siempre de la sesión
routerPostulaciones.get("/", conErrores(async (req, res) => {
  const mias = await Postulacion.find({ usuario: req.sesion.userId }).lean();
  const becas = await Becas.find({ _id: { $in: mias.map((p) => p.beca) } }).select("nombreBeca slug fechaFinAplicacion").lean();
  const lista = mias.flatMap((p) => {
    const b = becas.find((x) => String(x._id) === String(p.beca));
    return b ? [mostrar(p, b)] : [];
  });
  res.set("Cache-Control", "no-store").json(lista);
}));

routerPostulaciones.post("/:beca", conErrores(async (req, res) => {
  const { beca: id } = req.params;
  if (!isValidObjectId(id)) return res.status(400).json({ codigo: "beca" });
  const beca = await Becas.findById(id).lean();
  if (!beca) return res.status(404).json({ codigo: "beca" });
  if (!sigueAbierta(beca)) return res.status(409).json({ codigo: "cerrada" });
  const usuario = req.sesion.userId;
  if ((await Postulacion.countDocuments({ usuario, beca: { $ne: id } })) >= MAXIMO) return res.status(409).json({ codigo: "maximo" });

  // Si hoy ya empezó una etapa no se manda ese correo: se acaba de anotar
  const etapa = etapaDeHoy(beca);
  const p = await Postulacion.findOneAndUpdate(
    { usuario, beca: id },
    { $set: { avisar: true }, $setOnInsert: { creada: new Date(), avisados: etapa ? [marca(etapa, beca)] : [], informada: false } },
    { upsert: true, new: true }
  );
  if (Date.now() - p.creada < 5000) medir("postulacion"); // recién anotada, no un segundo toque
  res.json(mostrar(p, beca));
}));

routerPostulaciones.delete("/:beca", conErrores(async (req, res) => {
  if (!isValidObjectId(req.params.beca)) return res.status(400).json({ codigo: "beca" });
  await Postulacion.deleteOne({ usuario: req.sesion.userId, beca: req.params.beca });
  res.json({ ok: true });
}));

module.exports = routerPostulaciones;
