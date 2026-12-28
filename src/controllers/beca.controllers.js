const Becas = require("../models/beca-model");
const generarSitemap = require("../services/generarSitemap");
const slugify = require("slugify");
const listaBecas = require("../services/listaBecas");

const crearBeca = async (req, res) => {
  try {
    const becaData = req.body;

    const beca = new Becas(becaData);

    await beca.save();
    listaBecas.vaciar();

    await generarSitemap();

    res.status(201).json({
      msg: "Beca creada exitosamente",
      beca,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      msg: "Hubo un problema al crear la beca",
    });
  }
};

const getBecas = async (req, res) => {
  try {
    const lista = await listaBecas.obtener();

    if (!lista) {
      return res.status(404).json({ message: "No se encontrarón becas" });
    }

    res.status(200).type("json").send(lista);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      msg: "Hubo un problema al obtener las becas",
    });
  }
};

// Para el panel: con el enlace a la convocatoria
const getBecasAdmin = async (req, res) => {
  try {
    res.set("Cache-Control", "no-store").status(200).json(await Becas.find());
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: "Hubo un problema al obtener las becas" });
  }
};

const getBecaById = async (req, res) => {
  try {
    const { id } = req.params;

    const beca = await Becas.findById(id);

    if (!beca) {
      return res.status(404).json({ message: "Beca no encontrada" });
    }

    const becaObj = beca.toObject();
    delete becaObj.informacionAdicional; // solo para el panel
    becaObj.slug = slugify(beca.nombreBeca || "", {
      lower: true,
      strict: true,
    });

    res.status(200).json(becaObj);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      msg: "Hubo un problema al obtener la beca",
    });
  }
};

const getBecasBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    const becas = await Becas.find({}, { nombreBeca: 1, _id: 1 });

    const becasConSlug = becas.map((beca) => {
      const generatedSlug = slugify(beca.nombreBeca || "", {
        lower: true,
        strict: true,
      });
      return {
        _id: beca._id,
        nombreBeca: beca.nombreBeca,
        slug: generatedSlug,
      };
    });

    const becasFiltradas = becasConSlug.filter((b) => b.slug === slug);

    if (becasFiltradas.length === 0) {
      return res
        .status(404)
        .json({ message: "No se encontraron becas con ese slug" });
    }

    res.status(200).json(becasFiltradas);
  } catch (error) {
    console.error("Error al buscar becas por slug:", error);
    res.status(500).json({ message: "Error interno del servidor" });
  }
};

const updateBeca = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Un enlace vacío no borra el que ya estaba: puede venir de un panel abierto desde antes,
    // que no lo recibió. Para cambiarlo se escribe el nuevo.
    if (updates.informacionAdicional) {
      const previa = (await Becas.findById(id).lean())?.informacionAdicional || {};
      for (const campo of ["sitioWeb", "correoContacto"]) {
        if (!updates.informacionAdicional[campo] && previa[campo]) updates.informacionAdicional[campo] = previa[campo];
      }
    }

    const updatedBeca = await Becas.findByIdAndUpdate(id, updates, {
      new: true,
    });
    listaBecas.vaciar();

    if (!updatedBeca) {
      return res.status(404).json({ message: "Beca no encontrada" });
    }

    res.status(200).json({
      msg: "Beca actualizada exitosamente",
      updatedBeca,
    });

    await generarSitemap();
  } catch (error) {
    console.error(error);
    res.status(500).json({
      msg: "Hubo un problema al obtener las becas",
    });
  }
};

const deleteBeca = async (req, res) => {
  try {
    const { id } = req.params;

    const deletedBeca = await Becas.findByIdAndDelete(id);
    listaBecas.vaciar();

    if (!deletedBeca) {
      return res.status(404).json({ message: "Beca no encontrada" });
    }

    res.status(200).json({
      msg: "Beca borrada exitosamente",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      msg: "Hubo un problema al obtener las becas",
    });
  }
};

module.exports = {
  crearBeca,
  getBecas,
  getBecasAdmin,
  getBecaById,
  updateBeca,
  deleteBeca,
  getBecasBySlug,
};
