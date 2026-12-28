const express = require("express");
const {
  crearPais,
  getPaises,
  getPaisByNombre,
  updatePais,
  deletePais,
} = require("../controllers/pais.controllers");

const { pedirAdmin } = require("../middlewares/sesion");

const routerPais = express.Router();

routerPais.post("/crearPais", pedirAdmin, crearPais);
routerPais.get("/getPaises", getPaises);
routerPais.get("/getPaisByNombre/:nombre", getPaisByNombre);
routerPais.put("/updatePais/:id", pedirAdmin, updatePais);
routerPais.delete("/deletePais/:id", pedirAdmin, deletePais);

module.exports = routerPais;
