function calcularEdad(birthDate) {
  if (!birthDate) {
    return 0;
  }
  const hoy = new Date();
  const fechaNacimiento = new Date(birthDate);
  let edad = hoy.getFullYear() - fechaNacimiento.getFullYear();
  const mes = hoy.getMonth() - fechaNacimiento.getMonth();

  if (mes < 0 || (mes === 0 && hoy.getDate() < fechaNacimiento.getDate())) {
    edad--;
  }

  return edad;
}

function usuarioTieneInformacionCompleta(usuario, requiereIdioma = false) {
  if (
    !usuario ||
    !usuario.personalData ||
    !usuario.personalData.birthDate ||
    !usuario.personalData.nationality ||
    !Array.isArray(usuario.academicData) ||
    usuario.academicData.length === 0
  ) {
    return "Faltan Datos";
  }

  const academicoInvalido = usuario.academicData.some((item) => !item.degree);
  if (academicoInvalido) {
    return "Faltan Datos";
  }

  if (requiereIdioma) {
    if (!Array.isArray(usuario.languages) || usuario.languages.length === 0) {
      return "Faltan Datos";
    }

    const idiomaInvalido = usuario.languages.some(
      (idioma) => !idioma.language || !idioma.level
    );
    if (idiomaInvalido) {
      return "Faltan Datos";
    }
  }

  return true;
}

// Un título cuenta desde el mes en que se termina
function tituloTerminado(item) {
  if (!item.endYear) return false;
  const hoy = new Date();
  return (
    item.endYear < hoy.getFullYear() ||
    (item.endYear === hoy.getFullYear() &&
      !!item.endMonth &&
      item.endMonth <= hoy.getMonth() + 1)
  );
}

// Promedio del título más alto que lo tenga cargado, llevado a una escala de 10
function promedioSobreDiez(academicData) {
  const niveles = ["Secundario", "Grado", "Posgrado", "Maestría", "Doctorado", "Posdoctorado"];
  const conPromedio = (academicData || [])
    .filter((item) => item.average)
    .sort((a, b) => niveles.indexOf(b.degree) - niveles.indexOf(a.degree));
  if (!conPromedio.length) return null;
  const { average, averageScale } = conPromedio[0];
  return (average * 10) / (averageScale || 10);
}

function obtenerNivelAcademicoMaximo(academicData) {
  const niveles = {
    Secundario: 0,
    Grado: 1,
    Posgrado: 2,
    Maestría: 3,
    Doctorado: 4,
    Posdoctorado: 5,
  };

  if (!academicData || academicData.length === 0) {
    return null;
  }

  const titulosCompletados = academicData.filter(tituloTerminado);

  if (titulosCompletados.length === 0) {
    return null;
  }

  const maxDegree = titulosCompletados.reduce((maxDegree, item, index) => {
    if (index === 0) {
      return item.degree;
    }

    return niveles[item.degree] > niveles[maxDegree] ? item.degree : maxDegree;
  }, titulosCompletados[0].degree);

  return maxDegree;
}

function cumpleNivelIdioma(nivelUsuario, nivelRequerido) {
  const niveles = ["A1", "A2", "B1", "B2", "C1", "C2"];
  const indiceUsuario = niveles.indexOf(nivelUsuario.toUpperCase());
  const indiceRequerido = niveles.indexOf(nivelRequerido.toUpperCase());

  // Si alguno de los niveles no se encuentra, retornar false
  if (indiceUsuario === -1 || indiceRequerido === -1) {
    return false;
  }

  return indiceUsuario >= indiceRequerido;
}

// Compara el perfil con los requisitos de la beca.
// estado: "si", "no" o "falta" (perfil incompleto). motivos: qué no se cumple.
function evaluarRequisitos(usuario, beca) {
  const requisitos = beca.requisitos || {};
  const idiomasRequeridos = requisitos.idiomasRequeridos || [];

  const validacion = usuarioTieneInformacionCompleta(
    usuario,
    idiomasRequeridos.length > 0
  );
  if (validacion !== true) return { estado: "falta", motivos: [] };

  const motivos = [];

  if (requisitos.edadMax) {
    const edad = calcularEdad(usuario.personalData.birthDate);
    if (edad > requisitos.edadMax) {
      motivos.push(`edad (hasta ${requisitos.edadMax} años)`);
    }
  }

  if (Array.isArray(beca.paisPostulante)) {
    // Con doble ciudadanía alcanza con que una de las dos sirva
    const nacionalidades = [usuario.personalData.nationality].concat(
      usuario.personalData.additionalCitizenship || []
    );
    if (!nacionalidades.some((n) => beca.paisPostulante.includes(n))) {
      motivos.push("nacionalidad");
    }
  }

  if (requisitos.nivelAcademicoMin) {
    const niveles = {
      Secundario: 0,
      Grado: 1,
      Posgrado: 2,
      Maestría: 3,
      Doctorado: 4,
      Posdoctorado: 5,
    };
    const nivelUsuario =
      obtenerNivelAcademicoMaximo(usuario.academicData) || "Secundario";
    const minimo = requisitos.nivelAcademicoMin;

    if (niveles[nivelUsuario] > 0 && minimo === "Secundario") {
      motivos.push("título (es para una primera carrera)");
    } else if (niveles[nivelUsuario] < niveles[minimo]) {
      motivos.push(`título (pide ${minimo})`);
    }
  }

  if (requisitos.promedioMin) {
    const promedio = promedioSobreDiez(usuario.academicData);
    if (promedio !== null && promedio < requisitos.promedioMin) {
      motivos.push(`promedio (pide ${requisitos.promedioMin})`);
    }
  }

  idiomasRequeridos.forEach((requerido) => {
    const cumple = usuario.languages.some(
      (idioma) =>
        idioma.language.toLowerCase() === requerido.idioma.toLowerCase() &&
        cumpleNivelIdioma(idioma.level, requerido.nivelIdioma)
    );
    if (!cumple) {
      motivos.push(`idioma (${requerido.idioma} ${requerido.nivelIdioma})`);
    }
  });

  return { estado: motivos.length ? "no" : "si", motivos };
}

function cumpleRequisitos(usuario, beca) {
  const { estado } = evaluarRequisitos(usuario, beca);
  return estado === "falta" ? "Faltan Datos" : estado === "si";
}
