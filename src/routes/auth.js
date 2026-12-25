const express = require("express");
const {
  createUser,
  verifyEmail,
  confirmarEmail,
  userLogin,
  getUserByEmail,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
  sendPasswordResetEmail,
  sendVerificationEmail,
  resetPassword,
  generarSitemapController,
} = require("../controllers/auth.controllers");

const { pedirSesion, pedirAdmin } = require("../middlewares/sesion");

const routerAuth = express.Router();

routerAuth.post("/createUser", createUser);
routerAuth.get("/verifyEmail", verifyEmail);
routerAuth.post("/confirmarEmail", confirmarEmail);
routerAuth.post("/userLogin", userLogin);
routerAuth.get("/getUserByEmail", pedirSesion, getUserByEmail);
routerAuth.get("/getUsers", pedirAdmin, getUsers);
routerAuth.get("/getUserById/:id", pedirSesion, getUserById);
routerAuth.put("/updateUser/:id", pedirSesion, updateUser);
routerAuth.delete("/deleteUser/:id", pedirAdmin, deleteUser);
routerAuth.post("/sendPasswordResetEmail", sendPasswordResetEmail);
routerAuth.post("/sendVerificationEmail", sendVerificationEmail);
routerAuth.put("/resetPassword", resetPassword);
routerAuth.get("/sitemap.xml", generarSitemapController);

module.exports = routerAuth;
