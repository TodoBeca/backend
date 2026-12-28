const OpenAI = require("openai");
require("dotenv").config();
const Beca = require("../models/beca-model");
const ChatSettings = require("../models/chatSettings-model");
const Usuario = require("../models/user-model");
const { cumpleRequisitos } = require("../utils/scholarshipMatch");

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// OpenAI dio de baja los modelos gpt-3.5 y gpt-4: si la configuración guardada pide uno, se usa el actual
const MODELO = "gpt-6-luna";
const modeloVigente = (guardado) => (!guardado || /^gpt-[34]/.test(guardado) ? MODELO : guardado);

const extraerFiltrosPrompt = `
Tu tarea es extraer filtros de búsqueda de una consulta en lenguaje natural sobre becas.
Debés devolver un objeto JSON con las claves relevantes según la base de datos.

Campos posibles:
- tipoBeca
- paisDestino
- regionDestino
- paisPostulante
- areaEstudio
- nivelAcademico
- "cobertura.matricula"
- "cobertura.pasajes"
- "cobertura.alojamiento"
- "cobertura.estipendio"
- "cobertura.seguroMedico"
- "requisitos.nivelAcademicoMin"
- "requisitos.idiomasRequeridos.idioma"
- "requisitos.idiomasRequeridos.nivelIdioma"
- "requisitos.edadMax"
- "requisitos.cartaRecomendacion"

Solo devolvé un JSON plano con esos filtros, por ejemplo:
{
  "tipoBeca": "Maestría",
  "paisPostulante": "Argentina",
  "cobertura.pasajes": true
}
Si no hay filtros, devolvé: {}
`;

const esConsultaDeBecas = async (mensaje) => {
  const systemPrompt = `
Tu tarea es identificar si un mensaje del usuario está relacionado con la búsqueda de becas.
Considerá que es una consulta de becas si:
1. El usuario pregunta sobre becas, programas de estudio o financiamiento educativo
2. El usuario busca oportunidades de estudio en el extranjero
3. El usuario menciona términos relacionados con becas, estudios, universidades o programas académicos
4. El usuario pregunta sobre requisitos para estudiar en el extranjero
5. El usuario busca información sobre programas de intercambio o estudios internacionales

Respondé SOLO con la palabra "true" o "false" (en minúsculas), sin ningún otro texto o explicación.
`;


  const response = await openai.chat.completions.create({
    store: false,
    model: MODELO,
    reasoning_effort: "none",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: mensaje },
    ],
    temperature: 0,
    max_completion_tokens: 16,
  });

  const content = response.choices[0].message.content.trim().toLowerCase();

  return content === "true";
};

const construirQueryDesdeFiltros = (filtros) => {
  const query = {};
  for (const [key, value] of Object.entries(filtros)) {
    if (key.includes(".")) {
      const [parent, child] = key.split(".");
      if (!query[parent]) query[parent] = {};
      query[parent][child] = value;
    } else if (Array.isArray(value)) {
      query[key] = { $in: value };
    } else {
      query[key] = value;
    }
  }
  return query;
};

const chatWithGPT = async (req, res) => {
  try {
    const { message, userData, history = [] } = req.body;
    if (userData) {
    }

    if (!message) {
      return res
        .status(400)
        .json({ success: false, message: "Un mensaje es requerido" });
    }

    const settings = await ChatSettings.findOne({ isActive: true });
    if (!settings) {
      return res.status(500).json({
        success: false,
        message: "No se encontraron configuraciones activas para el chat",
      });
    }

    let becasFiltradas = [];
    let respuestaConBecas = "";

    const esConsulta = await esConsultaDeBecas(message);

    if (esConsulta) {
      const filtroGPT = await openai.chat.completions.create({
        store: false,
        model: modeloVigente(settings.model),
      reasoning_effort: "none",
        messages: [
          { role: "system", content: extraerFiltrosPrompt },
          { role: "user", content: message },
        ],
        temperature: 0,
        max_completion_tokens: 300,
      });

      let filtros = {};
      try {
        filtros = JSON.parse(filtroGPT.choices[0].message.content);
      } catch (e) {
        console.error("Chat: no se entendieron los filtros");
      }

      const query = construirQueryDesdeFiltros(filtros);

      // Agregar filtro de disponibilidad
      const hoy = new Date().toISOString().split("T")[0]; // Formato YYYY-MM-DD
      query.fechaFinAplicacion = { $gte: hoy };


      becasFiltradas = await Beca.find(query)
        .select(
          "nombreBeca paisPostulante paisDestino regionDestino nivelAcademico tipoBeca areaEstudio cobertura requisitos informacionAdicional slug fechaFinAplicacion"
        )
        .limit(30)
        .lean();


      if (userData) {
        becasFiltradas = becasFiltradas
          .map((beca) => {
            const cumple = cumpleRequisitos(userData, beca);
            return {
              ...beca,
              cumpleRequisitos:
                cumple === true
                  ? "Cumple con los requisitos"
                  : cumple === "Faltan Datos"
                  ? "Cargar perfil para determinar si cumplís con los requisitos"
                  : null,
            };
          })
          .filter((b) => b.cumpleRequisitos !== null);
      } else {
        if (becasFiltradas.length > 5) {
          becasFiltradas = becasFiltradas.slice(0, 5);
        }
      }

      respuestaConBecas = `\nBecas encontradas:\n${JSON.stringify(
        becasFiltradas,
        null,
        2
      )}`;
    }

    const fullMessages = [
      { role: "system", content: settings.systemPrompt },
      ...history,
      { role: "user", content: message },
    ];

    if (userData) {

      // Obtener el nivel académico más alto
      const nivelAcademico =
        userData.academicData?.length > 0
          ? userData.academicData.reduce(
              (max, curr) => (curr.degree === "Maestría" ? curr : max),
              userData.academicData[0]
            ).degree
          : "No especificado";

      // Obtener el área de estudio más reciente
      const areaEstudio =
        userData.academicData?.length > 0
          ? userData.academicData[userData.academicData.length - 1].discipline
          : "No especificado";

      // Calcular edad a partir de la fecha de nacimiento
      const edad = userData.personalData?.birthDate
        ? Math.floor(
            (new Date() - new Date(userData.personalData.birthDate)) /
              (1000 * 60 * 60 * 24 * 365.25)
          )
        : "No especificada";

      const perfilContext = `
Información del perfil del usuario:
- Nacionalidad: ${userData.personalData?.nationality || "No especificada"}
- Nacionalidades adicionales: ${
        userData.personalData?.additionalCitizenship?.join(", ") ||
        "No especificadas"
      }
- Ciudad actual: ${userData.personalData?.currentCity || "No especificada"}
- Nivel académico más alto: ${nivelAcademico}
- Área de estudio más reciente: ${areaEstudio}
- Idiomas: ${
        userData.languages
          ?.map((l) => `${l.language} (${l.level})`)
          .join(", ") || "No especificados"
      }
- Edad: ${edad}
`;

      fullMessages.push({ role: "system", content: perfilContext });
    }

    if (respuestaConBecas) {
      fullMessages.push({ role: "system", content: respuestaConBecas });
    }

    const finalResponse = await openai.chat.completions.create({
      store: false,
      model: modeloVigente(settings.model),
      reasoning_effort: "none",
      messages: fullMessages,
      temperature: settings.temperature,
      max_completion_tokens: settings.maxTokens,
    });

    const assistantReply = finalResponse.choices[0].message.content;

    res.status(200).json({
      success: true,
      response: assistantReply,
      newMessage: { role: "assistant", content: assistantReply },
      becas: becasFiltradas,
    });
  } catch (error) {
    console.error("Chat:", error.status || "", error.code || error.name);
    res.status(500).json({
      success: false,
      message: "Error al procesar tu solicitud",
      error: error.message,
    });
  }
};

// Get current active chat settings
const getActiveSettings = async (req, res) => {
  try {
    const settings = await ChatSettings.findOne({ isActive: true });
    if (!settings) {
      return res.status(404).json({
        success: false,
        message: "No se encontraron configuraciones activas",
      });
    }
    res.status(200).json({
      success: true,
      data: settings,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error al obtener las configuraciones",
      error: error.message,
    });
  }
};

// Create new chat settings
const createSettings = async (req, res) => {
  try {
    // Deactivate all other settings
    await ChatSettings.updateMany({}, { isActive: false });

    const newSettings = new ChatSettings(req.body);
    const savedSettings = await newSettings.save();

    res.status(201).json({
      success: true,
      data: savedSettings,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error al crear las configuraciones",
      error: error.message,
    });
  }
};

// Update existing chat settings
const updateSettings = async (req, res) => {
  try {
    const { id } = req.params;
    const updatedSettings = await ChatSettings.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!updatedSettings) {
      return res.status(404).json({
        success: false,
        message: "Configuración no encontrada",
      });
    }

    res.status(200).json({
      success: true,
      data: updatedSettings,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error al actualizar las configuraciones",
      error: error.message,
    });
  }
};

// Get all chat settings (for admin purposes)
const getAllSettings = async (req, res) => {
  try {
    const settings = await ChatSettings.find().sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      data: settings,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error al obtener las configuraciones",
      error: error.message,
    });
  }
};

module.exports = {
  chatWithGPT,
  getActiveSettings,
  createSettings,
  updateSettings,
  getAllSettings,
};
