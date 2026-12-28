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
    const sesion = jwt.verify(token, CLAVE);
    return sesion.userId ? sesion : null;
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

// Enlace para dejar de recibir avisos: solo sirve para eso y no vence
const firmarBaja = (id, de = "becas") => jwt.sign({ baja: String(id), de }, CLAVE);
function leerBaja(token) {
  try {
    const { baja, de } = jwt.verify(String(token || ""), CLAVE);
    return typeof baja === "string" ? { id: baja, de } : null;
  } catch {
    return null;
  }
}

// Enlace del mail de saldo: solo sirve para avisar que se cargó
const firmarSaldo = () => jwt.sign({ saldo: true }, CLAVE, { expiresIn: "120d" });
function leerSaldo(token) {
  try {
    return jwt.verify(String(token || ""), CLAVE).saldo === true;
  } catch {
    return false;
  }
}

// Enlace del correo semanal: solo sirve para ver los números
const firmarMedicion = () => jwt.sign({ medicion: true }, CLAVE, { expiresIn: "400d" });
function leerMedicion(token) {
  try {
    return jwt.verify(String(token || ""), CLAVE).medicion === true;
  } catch {
    return false;
  }
}

// Enlace del mail de la reunión: solo sirve para cancelarla
const firmarTurno = (turno) => jwt.sign({ turno }, CLAVE, { expiresIn: "60d" });
function leerTurno(token) {
  try {
    const { turno } = jwt.verify(String(token || ""), CLAVE);
    if (typeof turno === "string") return { id: turno }; // enlaces de los primeros correos
    return turno?.id ? turno : null;
  } catch {
    return null;
  }
}

module.exports = { firmarMedicion, leerMedicion, firmarTurno, leerTurno, firmarSaldo, leerSaldo, firmarBaja, leerBaja, crearToken, leerSesion, pedirSesion, pedirAdmin, puedeVer, esAdmin };
