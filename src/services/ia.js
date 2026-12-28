const OpenAI = require("openai");
const Credito = require("../models/credito-model");
const { enviarAvisoSaldo } = require("./emailService");
const { firmarSaldo } = require("../middlewares/sesion");

// Todos los pedidos a OpenAI pasan por acá. OpenAI no permite consultar el saldo,
// así que se suma lo que cuesta cada pedido y se avisa por mail cuando queda poco.
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY || "sin-clave" });

const MODELO = "gpt-6-luna";
const PRECIO = { entrada: 0.1, salida: 0.5 }; // dólares por millón de tokens de gpt-6-luna
const AVISAR_AL = 0.8; // con el 80 % gastado
const SIN_SALDO = /credit_balance_exhausted|insufficient_quota|billing_hard_limit/;
const UNO = { nombre: "openai" };
const DIA = 864e5;

// Marca el aviso como enviado antes de mandarlo, para que dos pedidos juntos no manden dos mails
async function avisar(tipo, campo, filtro) {
  const antes = await Credito.findOneAndUpdate({ ...UNO, ...filtro }, { $set: { [campo]: new Date() } }).lean();
  if (!antes) return;
  try {
    await enviarAvisoSaldo(tipo, antes, firmarSaldo());
  } catch (error) {
    console.error("Aviso de saldo:", error.message);
    await Credito.updateOne(UNO, { $set: { [campo]: null } }); // se intenta con el próximo pedido
  }
}

async function anotarGasto(uso) {
  const costo = ((uso?.prompt_tokens || 0) * PRECIO.entrada + (uso?.completion_tokens || 0) * PRECIO.salida) / 1e6;
  // Si estaba agotado y volvió a responder, es que se cargó saldo: la cuenta empieza de nuevo
  await Credito.updateOne(
    { ...UNO, avisoAgotado: { $ne: null } },
    { $set: { gastado: 0, avisoCerca: null, avisoAgotado: null } }
  );
  const c = await Credito.findOneAndUpdate(UNO, { $inc: { gastado: costo } }, { upsert: true, new: true, setDefaultsOnInsert: true }).lean();
  if (c.gastado >= c.cargado * AVISAR_AL && !c.avisoCerca) await avisar("cerca", "avisoCerca", { avisoCerca: null });
}

async function anotarAgotado() {
  await Credito.updateOne(UNO, { $setOnInsert: { cargado: 5, gastado: 0, avisoCerca: null, avisoAgotado: null } }, { upsert: true });
  await avisar("agotado", "avisoAgotado", {
    $or: [{ avisoAgotado: null }, { avisoAgotado: { $lt: new Date(Date.now() - DIA) } }],
  });
}

// La cuenta nunca demora ni rompe la respuesta a la persona
const aparte = (tarea) => tarea.catch((error) => console.error("Cuenta de saldo:", error.message));

async function pedirIA(pedido, opciones) {
  try {
    const respuesta = await openai.chat.completions.create({ store: false /* que OpenAI no archive el pedido */, ...pedido }, opciones);
    aparte(anotarGasto(respuesta.usage));
    return respuesta;
  } catch (error) {
    if (SIN_SALDO.test(`${error.code} ${error.type}`)) aparte(anotarAgotado());
    throw error;
  }
}

const saldoCargado = (monto) =>
  Credito.updateOne(UNO, { $set: { cargado: monto, gastado: 0, avisoCerca: null, avisoAgotado: null } }, { upsert: true });

module.exports = { pedirIA, saldoCargado, MODELO };
