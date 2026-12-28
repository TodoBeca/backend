const Users = require("../models/user-model");
const Postulacion = require("../models/postulacion-model");
const { medir } = require("../services/medicion");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const sendMail = require("../services/emailService");
const generarSitemap = require("../services/generarSitemap");
const {
  crearToken,
  leerSesion,
  puedeVer,
  esAdmin,
} = require("../middlewares/sesion");

// Nunca salen del servidor
const OCULTOS =
  "-password -verificationToken -resetToken -resetTokenExpiration";

// Lo que cada persona puede cambiar de su propio perfil
const EDITABLES = [
  "personalData",
  "academicData",
  "workData",
  "hobbies",
  "languages",
  "exams",
  "experience",
  "socialMedia",
  "scholarshipProfile",
  "imagen",
];

const emailRegex = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const createUser = async (req, res) => {
  let { email, password, firstName, lastName, ...rest } = req.body;

  if (typeof email !== "string" || !emailRegex.test(email)) {
    return res.status(400).json({ msg: "Email inválido" });
  }
  if (typeof password !== "string" || password.length < 8) {
    return res
      .status(400)
      .json({ msg: "Contraseña inválida. Debe tener al menos 8 caracteres." });
  }
  if (typeof firstName !== "string" || firstName.trim().length < 2) {
    return res
      .status(400)
      .json({ msg: "Nombre inválido. Debe tener al menos 2 caracteres." });
  }
  if (typeof lastName !== "string" || lastName.trim().length < 2) {
    return res
      .status(400)
      .json({ msg: "Apellido inválido. Debe tener al menos 2 caracteres." });
  }
  firstName = firstName.trim();
  lastName = lastName.trim();

  try {
    let user = await Users.findOne({ email });

    if (user) {
      return res.status(400).json({
        msg: "El usuario ya se encuentra registrado",
        codigo: user.emailVerified ? "registrado" : "sin_confirmar",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const verificationToken = crypto.randomBytes(32).toString("hex");

    user = new Users({
      email,
      password: hashedPassword,
      personalData: { firstName, lastName },
      ...rest,
      verificationToken,
      emailVerified: false,
      // Solo quien administra puede dar de alta a otro administrador
      role: esAdmin(leerSesion(req)) && rest.role ? rest.role : "user",
    });

    await user.save();
    medir("cuenta");

    // La cuenta ya existe: si el mail falla, se puede volver a pedir desde el sitio
    let mailEnviado = true;
    try {
      await sendMail(email, verificationToken, firstName);
    } catch (error) {
      console.error("No se pudo enviar el mail de confirmación:", error);
      mailEnviado = false;
    }

    res.status(201).json({
      msg: "Usuario registrado. Verifica tu email antes de iniciar sesión.",
      mailEnviado,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      msg: "Hubo un problema al registrar el usuario",
    });
  }
};

const verifyEmail = async (req, res) => {
  try {
    const { token } = req.query;

    if (typeof token !== "string" || !/^[a-f0-9]{32,}$/.test(token)) {
      return res.status(400).json({ msg: "Token inválido" });
    }

    const user = await Users.findOne({ verificationToken: token });

    if (!user) {
      return res.status(400).json({ msg: "Token inválido o expirado." });
    }

    user.emailVerified = true;
    user.verificationToken = undefined;
    await user.save();
    medir("cuenta_confirmada");

    res.send(`
  <html>
    <head>
      <script>
        setTimeout(function() {
          window.location.href = "${process.env.FRONTEND_LOGIN_URL}";
        }, 3000);
      </script>
    </head>
    <body>
      <h2>✅ ¡Email verificado con éxito!</h2>
      <p>Redirigiéndote a la página principal...</p>
    </body>
  </html>
`);
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: "Error al verificar el email." });
  }
};

// Confirma el correo desde confirmar.html y deja a la persona con la sesión iniciada
const confirmarEmail = async (req, res) => {
  try {
    const { token } = req.body;

    if (typeof token !== "string" || !/^[a-f0-9]{32,}$/.test(token)) {
      return res.status(400).json({ msg: "Enlace inválido" });
    }

    const user = await Users.findOne({ verificationToken: token });

    if (!user) {
      return res.status(400).json({ msg: "El enlace ya se usó o venció" });
    }

    user.emailVerified = true;
    user.verificationToken = undefined;
    await user.save();
    medir("cuenta_confirmada");

    const datos = await Users.findById(user._id).select(OCULTOS);
    res.status(200).json({ token: crearToken(user), user: datos });
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: "Error al confirmar el correo" });
  }
};

const userLogin = async (req, res) => {
  try {
    const { userEmail, userPassword } = req.body;

    if (typeof userEmail !== "string" || !emailRegex.test(userEmail)) {
      return res.status(400).json({ msg: "Email inválido" });
    }

    let user = await Users.findOne({ email: userEmail });

    if (!user) {
      return res.status(401).json({
        msg: "El email o la contraseña son incorrectos.",
      });
    }

    if (!user.emailVerified) {
      return res.status(402).json({
        msg: "Debes verificar tu email antes de iniciar sesión.",
      });
    }

    const isPasswordValid = await bcrypt.compare(userPassword, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        msg: "El email o la contraseña son incorrectos.",
      });
    }

    const token = crearToken(user);

    res.status(200).json({
      msg: "Usuario autenticado.",
      token,
      user: {
        role: user.role,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      msg: "Hubo un problema al iniciar sesión.",
    });
  }
};

const getUserByEmail = async (req, res) => {
  try {
    const { userEmail } = req.query;

    if (typeof userEmail !== "string" || !emailRegex.test(userEmail)) {
      return res.status(400).json({ message: "Email inválido" });
    }

    const user = await Users.findOne({ email: userEmail }).select(OCULTOS);

    if (!user || !puedeVer(req.sesion, user._id)) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    return res.status(200).json(user);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Error interno del servidor" });
  }
};

const getUsers = async (req, res) => {
  try {
    const users = await Users.find().select(OCULTOS);

    if (!users) {
      return res.status(404).json({ message: "Usuarios no encontrados" });
    }

    return res.status(200).json(users);
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Error interno del servidor" });
  }
};

const getUserById = async (req, res) => {
  try {
    if (!puedeVer(req.sesion, req.params.id)) {
      return res.status(403).json({ message: "No tenés permiso para hacer esto." });
    }

    const user = await Users.findById(req.params.id).select(OCULTOS);

    if (!user) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    return res.status(200).json(user);
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Error interno del servidor" });
  }
};

const updateUser = async (req, res) => {
  try {
    if (!puedeVer(req.sesion, req.params.id)) {
      return res.status(403).json({ message: "No tenés permiso para hacer esto." });
    }

    const { userEmail, userPassword, ...rest } = req.body;
    const updateData = {};

    if (esAdmin(req.sesion)) {
      Object.assign(updateData, rest);
      ["_id", "password", "verificationToken", "resetToken", "resetTokenExpiration"].forEach(
        (campo) => delete updateData[campo]
      );
      if (userPassword) {
        updateData.password = await bcrypt.hash(userPassword, await bcrypt.genSalt(10));
      }
    } else {
      EDITABLES.forEach((campo) => {
        if (campo in rest) updateData[campo] = rest[campo];
      });
    }

    const updatedUser = await Users.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      {
        new: true,
        runValidators: true,
      }
    ).select(OCULTOS);

    if (!updatedUser) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    return res.status(200).json(updatedUser);
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Error interno del servidor" });
  }
};

const deleteUser = async (req, res) => {
  try {
    const deletedUser = await Users.findByIdAndDelete(req.params.id);

    if (!deletedUser) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    await Postulacion.deleteMany({ usuario: deletedUser._id }).catch((e) => console.error("Borrar postulaciones:", e.message));
    return res.status(200).json({ message: "Usuario eliminado con éxito" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Error interno del servidor" });
  }
};

const sendPasswordResetEmail = async (req, res) => {
  const { email } = req.body;

  if (typeof email !== "string" || !emailRegex.test(email)) {
    return res.status(400).json({ msg: "Email inválido" });
  }

  try {
    const user = await Users.findOne({ email });

    if (!user) {
      return res.status(404).json({ msg: "Usuario no encontrado" });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenExpiration = Date.now() + 1800000;

    user.resetToken = resetToken;
    user.resetTokenExpiration = resetTokenExpiration;
    await user.save();

    await sendMail(email, resetToken, "", "reset");

    res.status(200).json({
      msg: "Email de recuperación de contraseña enviado",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: "Error al enviar el email de recuperación" });
  }
};

const sendVerificationEmail = async (req, res) => {
  const { email } = req.body;

  if (typeof email !== "string" || !emailRegex.test(email)) {
    return res.status(400).json({ msg: "Email inválido" });
  }

  try {
    const user = await Users.findOne({ email });

    if (!user) {
      return res.status(404).json({ msg: "Usuario no encontrado" });
    }

    if (user.emailVerified) {
      return res.status(400).json({ msg: "El email ya está verificado" });
    }

    const verificationToken = crypto.randomBytes(32).toString("hex");
    user.verificationToken = verificationToken;
    await user.save();

    await sendMail(
      email,
      verificationToken,
      user.personalData.firstName,
      "verify"
    );

    res.status(200).json({
      msg: "Email de verificación enviado",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: "Error al enviar el email de verificación" });
  }
};

const resetPassword = async (req, res) => {
  const { token, newPassword } = req.body;

  if (typeof token !== "string" || !/^[a-f0-9]{32,}$/.test(token)) {
    return res.status(400).json({ msg: "Token inválido" });
  }

  try {
    const user = await Users.findOne({
      resetToken: token,
      resetTokenExpiration: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ msg: "Token inválido o expirado" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    user.password = hashedPassword;
    user.resetToken = undefined;
    user.resetTokenExpiration = undefined;
    await user.save();

    res.status(200).json({ msg: "Contraseña actualizada con éxito" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: "Error al restablecer la contraseña" });
  }
};

const generarSitemapController = async (req, res) => {
  try {
    const xml = await generarSitemap(); // obtené el XML en string
    res.set("Content-Type", "application/xml"); // importante
    res.status(200).send(xml);
  } catch (error) {
    console.error("❌ Error al generar sitemap:", error.message);
    res.status(500).json({ message: "Error al generar sitemap" });
  }
};

module.exports = {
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
};
