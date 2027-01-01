// Copias de los archivos del sitio (landingPage/js) que deciden si una beca sirve para una
// persona. Si cambian allá, se copian de nuevo acá para que el mail y la página digan lo mismo.
const fs = require("fs");
const path = require("path");

const codigo = ["comun", "carreras", "especialidades", "areas", "calculoMatch", "interes"]
  .map((nombre) => fs.readFileSync(path.join(__dirname, `${nombre}.js`), "utf8"))
  .join("\n;\n");

module.exports = new Function(
  `${codigo}\n;return { hoyArgentina, evaluarRequisitos, sigueAbierta, interesBeca, esTodaEuropa, CARRERAS, ESPECIALIDADES };`
)();
