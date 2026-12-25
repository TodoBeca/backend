const jwt = require("jsonwebtoken");
const crypto = require("crypto");

// Sin JWT_SECRET configurado se usa una clave al azar: las sesiones se cierran
// al reiniciar el servidor, pero nadie puede fabricar una.
if (!process.env.JWT_SECRET) {
  console.warn("⚠️ Falta JWT_SECRET: se usa una clave temporal");
}
const CLAVE = process.env.JWT_SECRET || crypto.randomBytes(48).toString("hex");

const esAdmin = (sesion) => /admin/i.test(sesion?.role || "");

const crearToken = (user) =>
  jwt.sign({ userId: user._id, role: user.role }, CLAVE, {
    expiresIn: esAdmin(user) ? "12h" : "7d",
  });

function leerSesion(req) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  try {
    return jwt.verify(token, CLAVE);
  } catch {
    return null;
  }
}

const pedirSesion = (req, res, next) => {
  req.sesion = leerSesion(req);
  if (!req.sesion) {
    return res
      .status(401)
      .json({ message: "Tu sesión venció. Volvé a iniciar sesión." });
  }
  next();
};

const pedirAdmin = (req, res, next) =>
  pedirSesion(req, res, () =>
    esAdmin(req.sesion)
      ? next()
      : res.status(403).json({ message: "No tenés permiso para hacer esto." })
  );

// Cada persona accede solo a lo suyo; quien administra, a todo
const puedeVer = (sesion, id) =>
  esAdmin(sesion) || String(sesion.userId) === String(id);

module.exports = { crearToken, leerSesion, pedirSesion, pedirAdmin, puedeVer, esAdmin };
