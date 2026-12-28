const express = require("express");
const {
  crearBeca,
  getBecas,
  getBecasAdmin,
  getBecaById,
  updateBeca,
  deleteBeca,
  getBecasBySlug,
} = require("../controllers/beca.controllers");

const { pedirAdmin } = require("../middlewares/sesion");

const routerBeca = express.Router();

routerBeca.post("/crearBeca", pedirAdmin, crearBeca);
routerBeca.get("/getBecas", getBecas);
routerBeca.get("/getBecasAdmin", pedirAdmin, getBecasAdmin);
routerBeca.get("/getBecaById/:id", getBecaById);
routerBeca.put("/updateBeca/:id", pedirAdmin, updateBeca);
routerBeca.delete("/deleteBeca/:id", pedirAdmin, deleteBeca);
routerBeca.get("/getBecasBySlug/:slug", getBecasBySlug);

module.exports = routerBeca;
