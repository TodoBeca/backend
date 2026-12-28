const express = require("express");
const {
  chatWithGPT,
  getActiveSettings,
  createSettings,
  updateSettings,
  getAllSettings,
} = require("../controllers/chatController");

const { pedirAdmin } = require("../middlewares/sesion");

const routerChat = express.Router();

routerChat.post("/chat", chatWithGPT);
routerChat.get("/getActiveSettings/active", pedirAdmin, getActiveSettings);
routerChat.get("/getAllSettings", pedirAdmin, getAllSettings);
routerChat.post("/createSettings", pedirAdmin, createSettings);
routerChat.put("/updateSettings/:id", pedirAdmin, updateSettings);

module.exports = routerChat;
