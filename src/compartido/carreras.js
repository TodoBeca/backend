// Opciones de "¿Qué querés estudiar?". Las becas están cargadas por área (26); acá cada
// carrera indica en qué áreas buscar y con qué palabras reconocerla en el nombre de la beca.
//   Carrera | áreas | palabras del nombre | otras formas de buscarla
// Un "=" delante del área: carrera y área son lo mismo, así que todas las de esa área son suyas.
const CARRERAS = `
Actuación y Teatro|Arte|teatr,actua,escenic,drama|actor,actriz,artes escenicas
Administración de Empresas|=Economía y Negocios|administrac,mba,business,management,gestion|empresariales,gerencia,negocios
Administración Pública|Ciencias Políticas,Economía y Negocios|administracion publica,politicas publicas,public policy,gobierno y|gestion publica,estado
Agronomía|Biología,Ciencias Ambientales|agro,agri,cultivo,vegetal,plant|ingenieria agronomica,campo
Alimentos|Biología,Química,Ingeniería|aliment,food|ingenieria en alimentos,tecnologia de alimentos
Antropología|=Antropología|antropolog,etnograf|
Archivología y Bibliotecología|Historia,Comunicación|archiv,bibliotec,patrimonio|documentacion
Arqueología|Historia,Antropología|arqueolog,patrimonio|
Arquitectura|Construcción,Arte|arquitect,urban|arquitecto
Arte y Artes Visuales|=Arte|arte,visual,bellas artes|artista,pintura,escultura
Astronomía|=Astronomía|astronom,astrof,espaci|astrofisica
Bellas Artes|=Arte|arte,mfa|
Bioinformática|Biología,Informática|bioinform,computacional|
Biología|=Biología|biolog|
Biología Marina|Biología,Ciencias Ambientales|marin,ocean|oceanografia,mar
Bioquímica|Química,Biología,Salud|bioquim|
Biotecnología|Biología,Química|biotec|
Ciberseguridad|Informática,Tecnología|cibersegur,cyber,segurid|seguridad informatica
Ciencia de Datos|Informática,Matemáticas|datos,data,analytic|big data,data science
Ciencias Ambientales|=Ciencias Ambientales|ambient,sostenib,clima|medio ambiente,ecologia
Ciencias de la Computación|=Informática|comput,informat|
Ciencias Políticas|=Ciencias Políticas|politic|politologia,politologo
Ciencias Sociales|=Ciencias Sociales|social|
Cine y Audiovisual|Arte,Comunicación|cine,film,audiovisual,animac|realizacion,peliculas
Comercio Exterior|Economía y Negocios,Relaciones Internacionales|comercio,trade|comercio internacional,aduana
Comunicación Social|=Comunicación|comunicac,medios,media|
Contador Público|Economía y Negocios|contad,contabil,accounting,audit|contaduria,contabilidad
Criminología|Derecho,Ciencias Sociales,Psicología|crimin,forens|criminalistica
Danza|Arte|danza,dance|baile
Derecho|=Derecho|derecho,law,juridic,legal,llm|abogacia,abogado,leyes
Derechos Humanos|Derecho,Ciencias Políticas|derechos humanos,human rights|
Desarrollo de Videojuegos|Informática,Arte|videojueg,game|
Desarrollo Internacional y Cooperación|Relaciones Internacionales,Ciencias Sociales|desarrollo,cooperac,humanitari|ong
Diseño de Indumentaria|Arte|moda,fashion,indument,textil|diseño de modas
Diseño Gráfico|Arte,Comunicación|diseno,design,grafic|
Diseño Industrial|Diseño industrial,Arte,Ingeniería|diseno,design|diseño de producto
Diseño UX y Multimedia|Informática,Arte|diseno,design,interac,multimedia|experiencia de usuario,web
Ecología|Ciencias Ambientales,Biología|ecolog,biodivers,conserv|
Economía|=Economía y Negocios|econom|economista
Educación|=Educación|educac,ensenan,docen,teach|profesorado,maestro,maestra
Educación Física y Deporte|Educación,Salud|deport,sport,educacion fisica|entrenador
Emprendimiento e Innovación|Economía y Negocios,Tecnología|emprend,innovac,entrepren|startup
Energías Renovables|Ingeniería,Ciencias Ambientales,Física|energ,renovab,solar,hidrogen|
Enfermería|Salud,Medicina|enfermer,nurs|
Escritura Creativa|Literatura,Arte|escrit,writing,literar|escritor
Estadística|Matemáticas|estadist,statist|
Estudios de Género|Ciencias Sociales|genero,gender,mujer|feminismo
Farmacia|Química,Salud,Medicina|farmac,pharma|
Filosofía|=Filosofía|filosof|
Finanzas|Economía y Negocios,Matemáticas|finan|inversiones,bancos
Física|=Física|fisica,quantic,cuantic,foton|
Fonoaudiología|Salud|fono,logopedia,audiolog|logopedia
Fotografía|Arte,Comunicación|fotograf|
Gastronomía||gastronom,culinar|cocina,chef
Genética|Biología,Medicina|genet,genom|
Geografía|Ciencias Ambientales,Ciencias Sociales|geograf,territori,geoinfo|cartografia
Geología|Ciencias Ambientales,Física|geolog,geocien,tierra,mineral|geofisica
Gestión Cultural y Museos|Arte,Historia|cultur,muse,patrimonio|
Gestión Deportiva|Economía y Negocios|deport,sport|
Historia|=Historia|histori|
Historia del Arte|Arte,Historia|historia del arte,muse,patrimonio|
Hotelería y Turismo|Economía y Negocios|turism,hotel,tourism|hospitalidad
Idiomas y Traducción|Idiomas,Literatura,Educación|traduc,idioma,lengua,language|traductor,interpretacion,linguistica
Informática|=Informática|informat,comput,software|sistemas,programacion
Ingeniería|=Ingeniería|ingenier,engineering|ingeniero
Ingeniería Aeroespacial|Ingeniería,Astronomía,Física|aeroesp,aeronaut,espaci|aeronautica
Ingeniería Ambiental|Ingeniería,Ciencias Ambientales|ambient,agua,sostenib|hidrica
Ingeniería Biomédica|Ingeniería,Medicina,Salud|biomed,biomateri|bioingenieria
Ingeniería Civil|Ingeniería,Construcción|civil,estructur,construc|obras
Ingeniería Eléctrica|Ingeniería,Electricidad|electric,energ|
Ingeniería Electrónica|Ingeniería,Electrónica,Tecnología|electron,semicond,sensor|
Ingeniería en Materiales|Ingeniería,Química,Física|material,nano|nanotecnologia
Ingeniería en Minas y Petróleo|Ingeniería,Ciencias Ambientales|miner,petrol,mining|
Ingeniería en Sistemas|Informática,Ingeniería,Tecnología|sistemas,software,informat|sistemas
Ingeniería en Telecomunicaciones|Ingeniería,Tecnología|telecom,redes|
Ingeniería Industrial|Ingeniería,Economía y Negocios|industrial,logist,producc|
Ingeniería Mecánica|Ingeniería,Mecánica|mecanic,automot|
Ingeniería Naval|Ingeniería|naval,barco,buque,maritim,offshore|
Ingeniería Química|Ingeniería,Química|quimic,catalis,proces|
Inteligencia Artificial|Informática,Tecnología,Matemáticas|inteligencia artificial,artificial intel,machine learning,aprendizaje|ia,machine learning
Kinesiología y Fisioterapia|Salud,Medicina|kinesio,fisioterap,rehabil|terapia fisica
Letras y Literatura|=Literatura|letras,literatur|
Logística|Economía y Negocios,Ingeniería|logist,supply|transporte
Marketing|Economía y Negocios,Comunicación|marketing,publicid|mercadotecnia
Matemática|=Matemáticas|matemat,mathemat|
Medicina|=Medicina|medic|medico,doctor
Medicina Tradicional|Medicina,Salud|tradicional,traditional|acupuntura
Meteorología y Cambio Climático|Ciencias Ambientales,Física|clima,meteorolog,atmosf|
Microbiología|Biología,Medicina,Salud|microbio,infecc,vacun|virologia
Música|Arte|music|instrumento,canto,composicion
Nanotecnología|Física,Química,Ingeniería,Tecnología|nano|
Negocios Internacionales|Economía y Negocios,Relaciones Internacionales|negocios,business,globaliz|
Neurociencias|Medicina,Psicología,Biología,Salud|neuro,cerebr,cognit|
Nutrición|Salud,Biología|nutric,nutrit,aliment|nutricionista,dietetica
Obstetricia|Salud,Medicina|obstetr,partera|partera
Odontología|Salud,Medicina|odontolog,dental|dentista
Pedagogía|=Educación|pedagog,educac|ciencias de la educacion
Periodismo|Comunicación|periodis,journal|periodista
Planificación Urbana|Construcción,Ciencias Sociales,Ciencias Ambientales|urban,ciudad|urbanismo
Políticas Públicas|Ciencias Políticas,Ciencias Sociales|politicas publicas,public policy,gobern|
Psicología|=Psicología|psicolog|psicologo,terapia
Psicopedagogía|Educación,Psicología|psicopedag,inclusiv|
Publicidad|Comunicación,Economía y Negocios|publicid,marketing|
Química|=Química|quimic,chem|
Recursos Humanos|Economía y Negocios,Psicología|recursos humanos,human resource|relaciones laborales
Relaciones Internacionales|=Relaciones Internacionales|internacional,diploma,exterior|diplomacia
Relaciones Públicas|Comunicación|relaciones publicas|
Robótica y Automatización|Robótica,Automatización,Ingeniería,Tecnología|robot,automat,mecatron|mecatronica
Salud|=Salud|salud,health|
Salud Pública|Salud,Medicina|salud publica,public health,global health,salud global,epidemi,mph|epidemiologia
Seguridad y Defensa|Relaciones Internacionales,Ciencias Políticas|segurid,defens|
Sociología|=Sociología,Ciencias Sociales|sociolog|
Software y Programación|Informática,Tecnología|software,program|desarrollador
Tecnología|=Tecnología|tecnolog,technolog|
Tecnología Educativa|Educación,Tecnología|educativ,e-learning|
Teología y Estudios Religiosos|Filosofía,Historia|teolog,relig|
Terapia Ocupacional|Salud|ocupacional|
Trabajo Social|Ciencias Sociales|trabajo social,social work|asistente social
Veterinaria|Biología,Salud|veterin,animal|veterinario
Zoología|Biología|zoolog,animal,fauna|animales
`
  .trim()
  .split("\n")
  .map((linea) => {
    const [nombre, areas, palabras, otras] = linea.split("|");
    const partes = areas.split(",");
    return {
      nombre,
      areas: partes.map((a) => a.replace("=", "")).filter(Boolean),
      propia: partes[0].startsWith("=") ? partes[0].slice(1) : null,
      palabras: palabras.split(",").filter(Boolean),
      otras,
    };
  });

const CARRERA = new Map(CARRERAS.map((c) => [c.nombre, c]));
