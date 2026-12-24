const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { buildBecaUpdate, BecaUpdateError } = require("../src/utils/becaUpdate");

test("conserva requisitos omitidos y escribe sólo rutas proporcionadas", () => {
  assert.deepEqual(buildBecaUpdate({ nombreBeca: "Beca nueva", requisitos: { cartaRecomendacion: false } }),
    { nombreBeca: "Beca nueva", "requisitos.cartaRecomendacion": false });
});
test("permite limpiar listas y valores opcionales explícitamente", () => {
  assert.deepEqual(buildBecaUpdate({ requisitos: { otros: [], edadMax: null }, cobertura: { estipendio: false, montoMensualMin: 0 } }),
    { "requisitos.otros": [], "requisitos.edadMax": null, "cobertura.estipendio": false, "cobertura.montoMensualMin": 0 });
});
test("ignora auxiliares de formulario e identificadores", () => {
  assert.deepEqual(buildBecaUpdate({ _id: "id", __v: 2, paisDestinoSelect: null, nombreBeca: "Beca" }), { nombreBeca: "Beca" });
});
test("rechaza grupos mal formados y solicitudes sin campos editables", () => {
  for (const input of [null, [], { requisitos: null }, { cobertura: [] }, { requisitos: {} }, { inexistente: 1 }]) {
    assert.throws(() => buildBecaUpdate(input), BecaUpdateError);
  }
});
test("conserva campos hermanos de duración, cobertura y contacto", () => {
  assert.deepEqual(buildBecaUpdate({ duracion: { duracionMaxima: 2 }, cobertura: { matricula: true }, informacionAdicional: { sitioWeb: "https://example.edu" } }),
    { "duracion.duracionMaxima": 2, "cobertura.matricula": true, "informacionAdicional.sitioWeb": "https://example.edu" });
});
function controllerWith(mock) {
  const module = { exports: {} };
  const content = fs.readFileSync(path.join(__dirname, "../src/controllers/beca.controllers.js"), "utf8");
  const requireStub = (name) => {
    if (name === "../models/beca-model") return mock;
    if (name === "../utils/becaUpdate") return { buildBecaUpdate, BecaUpdateError };
    if (name === "slugify") return (s) => s;
    throw new Error("Dependencia inesperada: " + name);
  };
  new Function("require", "module", content)(requireStub, module);
  return module.exports;
}
function response() {
  return { statusCode: 0, body: null, status(n) { this.statusCode = n; return this; },
    json(body) { this.body = body; return this; } };
}
test("la actualización aplica set parcial con validadores y no requiere regenerar sitemap", async () => {
  const original = { requisitos: { otros: ["Requisito original"], cartaRecomendacion: true }, cobertura: { matricula: true } };
  const model = { async findByIdAndUpdate(id, update, options) {
    assert.equal(id, "test");
    assert.deepEqual(update, { $set: { "requisitos.cartaRecomendacion": false } });
    assert.deepEqual(options, { new: true, runValidators: true });
    return { ...original, requisitos: { ...original.requisitos, cartaRecomendacion: false } };
  }};
  const res = response();
  await controllerWith(model).updateBeca({ params: { id: "test" }, body: { requisitos: { cartaRecomendacion: false } } }, res);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.updatedBeca.requisitos.otros, ["Requisito original"]);
});
test("crea una ficha con una sola operación de persistencia y responde 201", async () => {
  let writes = 0;
  class Model { constructor(data) { this.nombreBeca = data.nombreBeca; } async save() { writes++; } }
  const res = response();
  await controllerWith(Model).crearBeca({ body: { nombreBeca: "Beca" } }, res);
  assert.equal(writes, 1); assert.equal(res.statusCode, 201);
});
test("devuelve 400 si la actualización es inválida y 404 si la ficha no existe", async () => {
  const api = controllerWith({ async findByIdAndUpdate() { return null; } });
  const invalid = response();
  await api.updateBeca({ params: { id: "test" }, body: {} }, invalid);
  assert.equal(invalid.statusCode, 400);
  const missing = response();
  await api.updateBeca({ params: { id: "test" }, body: { nombreBeca: "Beca" } }, missing);
  assert.equal(missing.statusCode, 404);
});
