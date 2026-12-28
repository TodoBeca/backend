const express = require("express");
const {
  getParametros,
  addIdioma,
  addMultiplesIdiomas,
  updateIdioma,
  deleteIdioma,
  addPais,
  addMultiplesPaises,
  updatePais,
  deletePais,
} = require("../controllers/parametros.controllers");

const { pedirAdmin } = require("../middlewares/sesion");

const routerParametros = express.Router();

routerParametros.get("/getParametros", getParametros);

routerParametros.post("/addIdioma", pedirAdmin, addIdioma);
routerParametros.post("/addMultiplesIdiomas", pedirAdmin, addMultiplesIdiomas);
routerParametros.put("/updateIdioma/:oldName", pedirAdmin, updateIdioma);
routerParametros.delete("/deleteIdioma/:nombre", pedirAdmin, deleteIdioma);

routerParametros.post("/addPais", pedirAdmin, addPais);
routerParametros.post("/addMultiplesPaises", pedirAdmin, addMultiplesPaises);
routerParametros.put("/addPais/:oldName", pedirAdmin, updatePais);
routerParametros.delete("/deletePais/:nombre", pedirAdmin, deletePais);

module.exports = routerParametros;
