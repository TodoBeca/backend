// Especialidades del filtro "¿Qué querés estudiar?" de la portada.
// Debajo de cada carrera (#, tal como figura en carreras.js) van las suyas:
//   Especialidad | palabras para reconocerla en el nombre de la beca | otras formas de buscarla
// Solo las usa la portada: el perfil y los avisos por mail trabajan con las carreras.
const ESPECIALIDADES = `
# Derecho
Derecho Administrativo|administrativ,administrative law|
Derecho Ambiental|ambient,environmental,clima|
Derecho Civil|civil|
Derecho Comercial y Societario|comercial,societari,corporat,commercial,empresa,business|derecho corporativo,sociedades
Derecho Constitucional|constituc,constitut|
Derecho de Familia|familia,family|niñez,sucesiones
Derecho de la Salud y Bioética|bioetic,bioethic,salud,health,medical law|derecho medico
Derecho Informático y Nuevas Tecnologías|informatic,tecnolog,technology,digital,cyber,datos|derecho digital,proteccion de datos,inteligencia artificial
Derecho Internacional|internac,internat|
Derecho Internacional Humanitario|humanitari|
Derecho Internacional Privado|internacional privado,private international|
Derecho Laboral|laboral,trabajo,labour,labor|derecho del trabajo,seguridad social
Derecho Marítimo|maritim,del mar,law of the sea|derecho del mar
Derecho Migratorio|migra,refugi,asilo|refugiados,inmigracion
Derecho Notarial y Registral|notari,registral|escribano,escribania
Derecho Penal|penal,criminal|abogado penalista
Derecho Procesal|procesal,procedural|litigacion
Derecho Tributario|tributari,fiscal,tax,impuest|derecho fiscal,impuestos
Arbitraje y Resolución de Conflictos|arbitra,mediac,dispute,conflict|mediacion,negociacion
Filosofía del Derecho|filosofia del derecho,jurisprudence,legal theory|teoria del derecho
Propiedad Intelectual|propiedad intelectual,intellectual property,patent|marcas,patentes,derecho de autor
# Derechos Humanos
Derechos de la Infancia|infancia,ninez,child|derechos del niño
Derechos de los Pueblos Indígenas|indigen|
Justicia Transicional|transicional,transitional|memoria,verdad
Migraciones y Refugio|migra,refug|asilo
# Criminología
Ciencias Forenses|forens|criminalistica
Seguridad Ciudadana|segurid,security,polic|policia
# Ciencias Políticas
Teoría Política|teoria politica,political theory|
Política Comparada|comparad,comparative|
Gobierno y Gobernanza|gobern,governance,government|
Política Latinoamericana|latinoameric,latin america|
Partidos y Elecciones|eleccion,elector|comportamiento electoral
# Administración Pública
Gestión Municipal y Local|municip,local|gobiernos locales
Gobierno Digital|digital|gobierno electronico
# Políticas Públicas
Política Social|social|
Política Educativa|educa|
Política de Salud|salud,health|
Política Ambiental y Climática|ambient,clima,environment|
# Relaciones Internacionales
Diplomacia|diploma|politica exterior,cancilleria
Política Exterior|exterior,foreign|
Economía Política Internacional|economia politica,political economy|
Estudios Europeos|europe,europa|union europea
Estudios Asiáticos|asia,china,japon,corea|sinologia
Estudios Latinoamericanos|latinoameric,latin america|
Estudios de Medio Oriente|medio oriente,middle east,arab,israel|estudios judios
Estudios de Paz y Conflictos|paz,peace,conflict|
Organizaciones Internacionales|organizaciones internac,multilater|naciones unidas,onu
# Seguridad y Defensa
Seguridad Internacional|internac,internat|
Inteligencia Estratégica|inteligencia,estrateg,strateg|
Terrorismo y Extremismo|terror,extremis|
# Desarrollo Internacional y Cooperación
Ayuda Humanitaria|humanitari|emergencias
Desarrollo Sostenible|sostenib,sustain|
Gestión de Proyectos Sociales|proyecto|ong
# Economía
Economía del Desarrollo|desarrollo,development|
Econometría|econometr|
Economía Ambiental|ambient,environment,circular,verde|economia circular
Economía Internacional|internac,internat|
Economía Laboral|laboral,labour|
Economía del Comportamiento|comportamiento,behavio,conductual|economia conductual
Macroeconomía|macro|
Microeconomía|micro|
Historia Económica|historia econom,economic history|
# Administración de Empresas
MBA|mba|master en administracion
Dirección General y Estrategia|estrateg,strateg,direccion|management
Gestión de Proyectos|proyecto,project|pmp
Liderazgo|lider,leader|
Operaciones|operacion,operation|
Empresas Familiares|familiar,family business|
Responsabilidad Social Empresaria|responsab,sostenib,sustain|rse,sustentabilidad
# Finanzas
Finanzas Corporativas|corporat|
Mercado de Capitales|capital,mercado|inversiones,bolsa
Banca y Seguros|banca,banking,segur,insurance|
Fintech|fintech|finanzas digitales
Gestión de Riesgos|riesgo,risk|
Actuario|actuari|ciencias actuariales
# Contador Público
Auditoría|audit|
Impuestos|impuest,tribut,tax|tributacion
Contabilidad de Gestión|gestion,management|costos
# Marketing
Marketing Digital|digital|redes sociales
Gestión de Marcas|marca,brand|branding
Investigación de Mercado|mercado,market research|
Comercio Electrónico|electronic,e-commerce|ecommerce
# Comercio Exterior
Aduanas|aduan,customs|
Comercio Internacional|internac,internat|
# Recursos Humanos
Desarrollo Organizacional|organizac,organisat,organizat|psicologia organizacional
Gestión del Talento|talent|
Relaciones Laborales|laboral,labour|
# Hotelería y Turismo
Turismo Sostenible|sostenib,sustain|ecoturismo
Gestión Hotelera|hotel,hospital|
Organización de Eventos|evento,event|
# Logística
Cadena de Suministro|suministro,supply|supply chain
Transporte|transport|
# Emprendimiento e Innovación
Innovación Social|social|
Gestión de la Innovación|gestion,management|
# Medicina
Anestesiología|anest|
Cardiología|cardio|corazon
Cirugía|cirug,quirurg,surg|cirujano
Dermatología|dermat|piel
Emergentología|emergen,urgenc|terapia intensiva
Endocrinología|endocrin|diabetes
Gastroenterología|gastroent|
Geriatría y Gerontología|geriatr,geront,envejec,ageing,aging|adultos mayores
Ginecología|ginecol,gynaec|salud de la mujer
Hematología|hemat|
Infectología|infect,infecc|enfermedades infecciosas
Inmunología|inmun,immun|
Medicina del Deporte|deport,sport|
Medicina Familiar|familiar,family|medicina general
Medicina Interna|interna|clinica medica
Medicina Regenerativa|regenerat|celulas madre
Medicina Tropical|tropical|
Nefrología|nefrol,renal|
Neumología|neumol,respirat|
Neurología|neurol|
Oftalmología|oftalm,ophthal,vision|ojos
Oncología|oncol,cancer|
Otorrinolaringología|otorrin|
Patología|patolog,pathol|
Pediatría|pediatr,infantil,child|niños
Psiquiatría|psiquiatr,psychiatr,salud mental|
Radiología y Diagnóstico por Imágenes|radiol,imagen,imaging|
Reumatología|reumat|
Traumatología y Ortopedia|traumat,ortop|
Urología|urolog|
# Salud Pública
Epidemiología|epidemi|
Salud Global|global|
Salud Mental|mental|
Salud Materno Infantil|matern,infantil|
Gestión Hospitalaria|hospital,gestion,management|administracion hospitalaria
Promoción de la Salud|promoc,promotion|
# Enfermería
Enfermería Comunitaria|comunit,communit|
Cuidados Críticos|critic|terapia intensiva
Cuidados Paliativos|paliativ,palliat|
Enfermería Pediátrica|pediatr|
# Odontología
Cirugía Bucomaxilofacial|maxilof,bucal,oral|
Endodoncia|endodon|
Implantología|implant|
Odontopediatría|odontoped,pediatr|
Ortodoncia|ortodon,orthodon|
Periodoncia|periodon|
# Farmacia
Farmacia Clínica|clinic|
Farmacología|farmacolog,pharmacol|
Industria Farmacéutica|industri|
Toxicología|toxicol|
# Nutrición
Nutrición Clínica|clinic|
Nutrición Deportiva|deport,sport|
Seguridad Alimentaria|segurid,food security|
# Kinesiología y Fisioterapia
Fisioterapia Deportiva|deport,sport|
Neurorrehabilitación|neuro|
Osteopatía|osteop|
# Psicología
Psicología Clínica|clinic|psicoterapia
Psicología Cognitiva|cognit|
Psicología del Deporte|deport,sport|
Psicología Educacional|educa|psicologia educativa
Psicología Forense|forens|psicologia juridica
Psicología Infantil y del Desarrollo|infantil,desarrollo,development,child|
Psicología Organizacional|organizac,organizat,trabajo|psicologia laboral
Psicología Social y Comunitaria|social,comunit|
Neuropsicología|neuro|
Psicoanálisis|psicoanal,psychoanal|
Adicciones|adicc,addict|
# Neurociencias
Neurociencia Cognitiva|cognit|
Neurobiología|neurobio|
Neurociencia Computacional|comput|
# Veterinaria
Animales Pequeños|pequen,small animal|mascotas
Grandes Animales|grandes,equin,bovin|equinos,bovinos
Fauna Silvestre|silvestre,wildlife,fauna|
Producción Animal|producc,animal product|ganaderia
# Biología
Biología Celular|celul,cell|
Biología Molecular|molecul|
Biología Evolutiva|evolut,evoluc|evolucion
Biofísica|biofis,biophys|
Botánica|botan,plant|plantas
Fisiología|fisiolog,physiol|
Micología|micol,hongo,fung|hongos
Biología del Desarrollo|desarrollo,development|
Biología Sintética|sintetic,synthetic|
# Genética
Genómica|genom|
Genética Humana|human|
Terapia Génica|terapia gen,gene therapy|
# Microbiología
Bacteriología|bacter|
Parasitología|parasit|
Virología|virol,virus|
Vacunas|vacun,vaccin|
# Biotecnología
Biotecnología Agrícola|agric,agro|
Biotecnología Industrial|industri|
Biotecnología Médica|medic,salud|
# Agronomía
Agroecología|agroecol|agricultura organica
Agronegocios|agronegoc,agribus|
Ciencias del Suelo|suelo,soil|edafologia
Enología y Viticultura|enolog,vitic,vino,wine|vinos
Ciencias Forestales|forest|bosques
Fitopatología|fitopat,plant path|sanidad vegetal
Horticultura|hortic|
Riego y Drenaje|riego,irrigat|
Acuicultura y Pesca|acuicul,aquacul,pesq,pesca,fisher|
# Ciencias Ambientales
Conservación de la Biodiversidad|biodivers,conserv|
Gestión Ambiental|gestion,management|
Gestión del Agua|agua,hidric,water|recursos hidricos
Gestión de Residuos|residuo,waste|reciclaje
Educación Ambiental|educa|
Sustentabilidad|sustent,sostenib,sustain|sostenibilidad
# Geología
Geofísica|geofis,geophys|
Hidrogeología|hidrogeol|
Paleontología|paleont|fosiles
Vulcanología y Sismología|volcan,sism|terremotos
# Geografía
Sistemas de Información Geográfica|gis,geoinfo,sistemas de informacion geo|sig,teledeteccion
Geografía Humana|human|
Ordenamiento Territorial|territor,ordenam|
# Química
Química Analítica|analit|
Química Inorgánica|inorgan|
Química Orgánica|organic|
Química Computacional|comput|
Química Medicinal|medicin|
Polímeros|polimer,polymer|plasticos
# Física
Física Cuántica|cuantic,quantic,quantum|
Física de Partículas|particul,nuclear,altas energias|fisica nuclear
Física Médica|medic|
Física Teórica|teoric,theoret|
Física de Materiales|material,condensad|materia condensada
Óptica y Fotónica|optic,foton,photon|laser
# Astronomía
Astrofísica|astrof,astroph|
Cosmología|cosmol|
Ciencias Planetarias|planet|
# Matemática
Matemática Aplicada|aplicad,applied|
Matemática Financiera|financ|
Álgebra y Geometría|algebr,geometr|
Investigación Operativa|operativ,operations research|
# Estadística
Bioestadística|bioestad,biostat|
Estadística Aplicada|aplicad,applied|
# Informática
Computación en la Nube|nube,cloud|
Bases de Datos|bases de datos,database|
Redes y Sistemas Distribuidos|redes,network,distribu|
Computación Cuántica|cuantic,quantum|
Interacción Humano Computadora|interacc,interaction|usabilidad
Blockchain|blockchain|criptomonedas
Internet de las Cosas|internet de las cosas,iot|iot
Realidad Virtual y Aumentada|realidad virtual,virtual,aumentada|
# Inteligencia Artificial
Aprendizaje Automático|aprendizaje,machine learning|machine learning,deep learning
Procesamiento del Lenguaje Natural|lenguaje,language|nlp
Visión por Computadora|vision|
Ética de la Inteligencia Artificial|etic,ethic|
# Ciencia de Datos
Análisis de Datos|analis,analyt|data analytics
Inteligencia de Negocios|negocio,business|business intelligence
Ingeniería de Datos|ingenier,engineer|
# Software y Programación
Desarrollo Web|web|frontend,backend
Desarrollo de Aplicaciones Móviles|movil,mobile|apps
Ingeniería de Software|software|
# Ciberseguridad
Criptografía|criptog,cryptog|
Informática Forense|forens|
# Ingeniería Civil
Estructuras|estructur,structur|
Geotecnia|geotec|suelos
Hidráulica|hidraul,hydraul,agua|
Ingeniería Sísmica|sism,seism|
Vialidad y Transporte|vial,transport|caminos,puentes
Gestión de la Construcción|construc|
# Ingeniería Mecánica
Ingeniería Automotriz|automot|autos
Mecatrónica|mecatr,mechatr|
Termodinámica y Energía|termo,therm,energ|
Diseño Mecánico|diseno,design|
# Ingeniería Eléctrica
Sistemas de Potencia|potencia,power|
Movilidad Eléctrica|movilidad,vehicul|autos electricos
# Ingeniería Electrónica
Microelectrónica|microelec,semicond,chip|semiconductores
Sistemas Embebidos|embebid,embedded|
Control y Automatización|control,automat|
# Ingeniería Industrial
Gestión de la Calidad|calidad,quality|
Higiene y Seguridad|higiene,safety,segurid|seguridad e higiene
Manufactura Avanzada|manufact|industria 4.0
# Ingeniería Química
Ingeniería de Procesos|proces|
Petroquímica|petroquim|
Ingeniería Nuclear|nuclear|
# Ingeniería en Minas y Petróleo
Ingeniería en Petróleo|petrol|hidrocarburos,gas
Minería|miner,mining|litio
# Ingeniería Ambiental
Tratamiento de Aguas|agua,water|saneamiento
Calidad del Aire|aire,air |contaminacion
# Ingeniería Biomédica
Biomateriales|biomateri|
Dispositivos Médicos|dispositiv,device|
Ingeniería de Tejidos|tejido,tissue|
# Energías Renovables
Energía Eólica|eolic,wind|
Energía Solar|solar,fotovolt|
Hidrógeno Verde|hidrogen,hydrogen|
Bioenergía|bioenerg,biocomb|biocombustibles
Eficiencia Energética|eficien,efficien|
# Ingeniería Aeroespacial
Aeronáutica|aeronaut|aviacion
Sistemas Satelitales|satelit,satellit|satelites
Drones|dron,uav|
# Arquitectura
Arquitectura Sustentable|sustent,sostenib,sustain|bioclimatica
Diseño de Interiores|interior|interiorismo
Diseño Urbano|urban|
Paisajismo|paisaj,landscape|
Restauración y Patrimonio Edificado|restaur,patrimon,heritage|
# Planificación Urbana
Movilidad Urbana|movilidad,mobility,transport|
Ciudades Inteligentes|inteligente,smart|smart cities
Vivienda y Hábitat|vivienda,habitat,housing|
# Educación
Educación a Distancia|distancia,virtual,online|educacion virtual
Educación de Adultos|adultos,adult|
Educación Especial e Inclusiva|especial,inclusiv|discapacidad
Educación Inicial|inicial,infantil,primera infancia,early|jardin de infantes
Educación Primaria|primaria,primary|maestro de grado
Educación Secundaria|secundaria,secondary|
Educación Superior|superior,universit,higher|docencia universitaria
Gestión Educativa|gestion,lider,leader|direccion escolar
Didáctica y Currículum|didact,curric|
Enseñanza de Idiomas|idioma,lengua,tesol,ele|profesorado de ingles
Enseñanza de las Ciencias|ciencias,science,stem|stem
Educación Artística|artist|
# Ciencias Sociales
Ciencias Sociales Computacionales|comput|
Estudios Culturales|cultur|
Estudios Migratorios|migra|migraciones
Demografía|demograf|poblacion
Metodología de la Investigación|metodolog,method|
# Sociología
Sociología Política|politic|
Sociología del Trabajo|trabajo,labour|
Sociología Urbana|urban|
# Antropología
Antropología Social y Cultural|social,cultur|
Antropología Biológica y Forense|biolog,forens|
Antropología Médica|medic|
# Trabajo Social
Intervención Comunitaria|comunit,communit|
Infancia y Familia|infancia,familia,child|
# Estudios de Género
Diversidad Sexual y Estudios LGBT|divers,lgbt,queer|lgbtiq
Violencia de Género|violenc|
# Historia
Historia Antigua|antigu,ancient,clasic|egiptologia,grecia,roma
Historia Medieval|mediev|edad media
Historia Contemporánea|contempor|
Historia de América Latina|latin|historia latinoamericana
Estudios del Holocausto|holocaust,shoa|genocidio
# Arqueología
Arqueología Subacuática|subacuat,underwater,marit|
Conservación Arqueológica|conserv|
# Filosofía
Ética|etic,ethic|moral
Filosofía Política|politic|
Filosofía de la Ciencia|ciencia,science|epistemologia
Lógica|logic|
Estética|estetic,aesthet|
# Teología y Estudios Religiosos
Estudios Judíos|judi,jewish,hebre|judaismo
Estudios Islámicos|islam|
Estudios Bíblicos|biblic|
# Letras y Literatura
Literatura Comparada|comparad,comparat|
Literatura Latinoamericana|latinoameric,hispan|
Literatura Inglesa|ingles,english|
Filología|filolog,philol|lenguas clasicas
# Idiomas y Traducción
Lingüística|linguist|
Interpretación de Conferencias|interpret|interprete
Traducción Audiovisual|audiovis|subtitulado
Traducción Jurídica y Técnica|juridic,tecnic,legal|traductor publico
Estudio de Idioma Alemán|aleman,german|
Estudio de Idioma Chino|chino,chinese,mandarin|mandarin
Estudio de Idioma Coreano|corean,korean|
Estudio de Idioma Francés|frances,french|
Estudio de Idioma Inglés|ingles,english|
Estudio de Idioma Italiano|italian|
Estudio de Idioma Japonés|japon,japanese|
Estudio de Idioma Portugués|portug|
# Comunicación Social
Comunicación Corporativa|corporat,institucional,empresa|comunicacion institucional
Comunicación Digital|digital|redes sociales
Comunicación Política|politic|
Comunicación Científica|cientific,ciencia,science|divulgacion
Producción de Radio y Podcast|radio,podcast|
# Periodismo
Periodismo de Datos|datos,data|
Periodismo de Investigación|investig|
Periodismo Deportivo|deport,sport|
Periodismo Digital|digital|
Periodismo Científico y Ambiental|cientific,ambient,clima|
# Cine y Audiovisual
Animación|animac|dibujos animados
Cine Documental|document|
Dirección de Cine|direcc,direct|
Guion|guion,screenwrit|guionista
Montaje y Edición|montaj,edic,edit|
Producción Audiovisual|producc,produc|
Sonido|sonid,sound|
# Arte y Artes Visuales
Cerámica|ceramic|
Curaduría|curad,curat|curador
Escultura|escult,sculpt|
Ilustración|ilustr,illustr|dibujo
Pintura|pintur,painting|
Arte Digital|digital|
Conservación y Restauración de Arte|conserv,restaur|
# Actuación y Teatro
Actuación|actua,acting|actor,actriz
Dirección Teatral|direcc,direct|
Dramaturgia|dramat|
Escenografía y Vestuario|escenog,vestuar|
Teatro Musical|musical|
# Música
Canto|canto,voz,voice,vocal|cantante,opera
Composición|composic|
Dirección Orquestal y Coral|orquest,coral,conduct|director de orquesta
Interpretación Instrumental|interpret,instrument,performance|piano,violin,guitarra
Jazz y Música Popular|jazz,popular|
Musicología|musicol|
Musicoterapia|musicoter|
Producción Musical|producc,produc|
# Danza
Coreografía|coreog,choreog|
Danza Clásica|clasic,ballet|ballet
Danza Contemporánea|contempor|
Danzaterapia|danzater,movement|
# Diseño Gráfico
Diseño Editorial|editor|
Tipografía|tipogr,typog|
Diseño de Marca|marca,brand|identidad visual
# Diseño de Indumentaria
Diseño Textil|textil|
Moda Sustentable|sosten,sustent,sustain|
Gestión de Moda|gestion,management,business|
# Diseño Industrial
Diseño de Muebles|mueble,furniture|
Diseño de Joyas|joya,jewel|joyeria
# Gestión Cultural y Museos
Museología|museol,muse|museografia
Patrimonio Cultural|patrimon,heritage|
Industrias Creativas|creativ|industrias culturales
# Gastronomía
Pastelería y Panadería|pastel,panad,pastry|
Sommelier|sommel,vino|vinos
Gestión Gastronómica|gestion,management|restaurantes
# Educación Física y Deporte
Alto Rendimiento|rendimiento,performance|entrenamiento deportivo
Ciencias del Deporte|ciencias del deporte,sport science|
# Alimentos
Inocuidad y Calidad de Alimentos|inocuid,calidad,safety,quality|bromatologia
Innovación Alimentaria|innovac,novel|
# Archivología y Bibliotecología
Archivos Digitales|digital|
Gestión Documental|document|
# Bioquímica
Bioquímica Clínica|clinic|analisis clinicos
# Biología Marina
Oceanografía|ocean|
Ecosistemas Costeros|coster,costa,coast|
# Desarrollo de Videojuegos
Diseño de Videojuegos|diseno,design|
Programación de Videojuegos|program|
# Diseño UX y Multimedia
Diseño de Experiencia de Usuario|experiencia,user experience,ux|ux,ui
Diseño de Servicios|servicio,service design|
# Ecología
Restauración Ecológica|restaur,restor|
Ecología Urbana|urban|
# Escritura Creativa
Narrativa|narrat,ficcion,fiction|novela,cuento
Poesía|poesia,poet|
# Fonoaudiología
Audiología|audiolog|
# Fotografía
Fotografía Documental|document|fotoperiodismo
# Gestión Deportiva
Marketing Deportivo|marketing|
# Historia del Arte
Arte Contemporáneo|contempor|
Arte Latinoamericano|latinoameric,latin|
# Ingeniería en Materiales
Nanomateriales|nano|
Metalurgia|metal|
# Ingeniería en Sistemas
Arquitectura de Software|software|
Sistemas de Información|informacion,information|
# Ingeniería en Telecomunicaciones
Redes Móviles|movil,mobile,5g|5g
# Ingeniería Naval
Ingeniería Oceánica|ocean,offshore|
# Meteorología y Cambio Climático
Ciencias de la Atmósfera|atmosf,atmosph|
Adaptación al Cambio Climático|adaptac,resilien|
# Nanotecnología
Nanomedicina|nanomed|
# Negocios Internacionales
Negocios con Asia|asia,china|
Negociación Internacional|negociac,negotiat|
# Obstetricia
Partería|parter,midwif|
# Psicopedagogía
Dificultades del Aprendizaje|aprendiz,learning|
# Publicidad
Creatividad Publicitaria|creativ|redaccion publicitaria
# Relaciones Públicas
Protocolo y Ceremonial|protocol,ceremon|
Comunicación de Crisis|crisis|
# Robótica y Automatización
Robótica Médica|medic|
Robots Autónomos|autonom|vehiculos autonomos
# Salud
Gestión en Salud|gestion,management|
Salud Digital|digital|telemedicina
# Tecnología Educativa
Diseño Instruccional|instruccion,instruction|
# Terapia Ocupacional
Integración Sensorial|sensor|
# Zoología
Entomología|entomol,insect|insectos
Ornitología|ornitol,bird|aves
Primatología|primat|
`
  .trim()
  .split("\n")
  .reduce((lista, linea) => {
    if (linea.startsWith("# ")) lista.carrera = linea.slice(2);
    else {
      const [nombre, palabras, otras] = linea.split("|");
      lista.push({ nombre, carrera: lista.carrera, palabras: palabras.split(",").filter(Boolean), otras });
    }
    return lista;
  }, []);

const ESPECIALIDAD = new Map(ESPECIALIDADES.map((e) => [e.nombre, e]));

// Las que nombran la especialidad van primero; después, las de su carrera (1.5), las cercanas y las abiertas
function cercaniaEspecialidad(beca, elegida) {
  const especialidad = ESPECIALIDAD.get(elegida);
  if (!especialidad) return cercaniaCarrera(beca, elegida);
  const suya = cercaniaCarrera(beca, especialidad.carrera);
  if (suya !== 1 && suya !== 2) return suya;
  const deSuArea = suya === 1 || CARRERA.get(especialidad.carrera).areas.includes(areaUnica(beca.areaEstudio));
  if (deSuArea && nombraCarrera(beca, especialidad)) return 1;
  return suya === 1 ? 1.5 : 2;
}

function cercaniaFiltro(beca, elegidas) {
  const niveles = elegidas.map((e) => cercaniaEspecialidad(beca, e)).filter(Boolean);
  return niveles.length ? Math.min(...niveles) : 0;
}

function tituloGrupoFiltro(nivel, todas, elegidas) {
  if (nivel !== 1.5) return tituloGrupoArea(nivel, todas, elegidas);
  const carreras = [...new Set(elegidas.map((e) => ESPECIALIDAD.get(e)?.carrera).filter(Boolean))];
  const titulo = tituloGrupoArea(1, todas, carreras);
  titulo.lastChild.textContent = "Fijate en el programa si incluye tu especialidad.";
  return titulo;
}
