const { Schema, model } = require("mongoose");

const userSchema = Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  emailVerified: { type: Boolean, default: false },
  verificationToken: { type: String, required: false },
  resetToken: { type: String, required: false },
  resetTokenExpiration: { type: Number, required: false },
  personalData: {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    birthDate: { type: Date, required: false },
    gender: { type: String, required: false },
    paisCode: { type: String, required: false },
    phone: { type: String, required: false },
    nationality: { type: String, required: false },
    additionalCitizenship: { type: [String], required: false },
    currentCity: { type: String, required: false },
    residenceCountry: { type: String, required: false, maxlength: 60 },
    minorityGroups: {
      type: [String],
      enum: [
        "Católico",
        "Judío",
        "LGBT",
        "Afrodescendiente",
        "Migrante y/o Refugiado",
      ],
      required: false,
    },
  },
  academicData: [
    {
      institution: { type: String, required: false },
      degree: { type: String, required: false },
      discipline: { type: String, required: false },
      startMonth: { type: Number, required: false },
      startYear: { type: Number, required: false },
      endMonth: { type: Number, required: false },
      endYear: { type: Number, required: false },
      average: { type: Number, required: false },
      averageScale: { type: Number, required: false },
    },
  ],
  workData: {
    jobExperience: { type: String, required: false },
  },
  hobbies: { type: [String], required: false },
  languages: [
    {
      language: { type: String, required: false },
      level: { type: String, required: false },
    },
  ],
  // Exámenes rendidos: IELTS, TOEFL, HSK, GRE…
  exams: [
    {
      name: { type: String, required: false },
      score: { type: String, required: false },
      year: { type: Number, required: false },
    },
  ],
  // Ayudantías, investigación, trabajo, voluntariado, instituciones, premios…
  experience: [
    {
      kind: { type: String, required: false },
      title: { type: String, required: false },
      place: { type: String, required: false },
      period: { type: String, required: false },
      detail: { type: String, required: false },
    },
  ],
  socialMedia: {
    linkedin: { type: String, required: false },
    instagram: { type: String, required: false },
    twitter: { type: String, required: false },
    web: { type: String, required: false },
    orcid: { type: String, required: false },
  },
  scholarshipProfile: {
    areasOfInterest: { type: [String], required: false },
    regionsOfInterest: { type: [String], required: false },
    countriesOfInterest: { type: [String], required: false },
    scholarshipTypes: { type: [String], required: false },
    startDate: { type: Date, required: false },
    // Qué parte de la cuota podría o querría pagar: 0, 25, 50, 75 o 100 (%)
    payShare: { type: Number, required: false, enum: [0, 25, 50, 75, 100, null] },
    economicVulnerability: { type: Boolean, required: false },
    researchTopics: { type: [String], required: false },
    recommendationLetters: { type: Boolean, required: false },
    homeUniversitySupport: { type: Boolean, required: false },
    destinationAdmission: { type: Boolean, required: false },
    motivation: { type: String, required: false },
    // Cuándo quiere empezar: un año ("2027") o "Todavía no sé"
    when: { type: String, required: false },
    // Quiere recibir por mail las becas nuevas para su perfil
    alerts: { type: Boolean, required: false },
  },
  role: {
    type: String,
    default: "user",
  },
  imagen: { type: String, required: false },
  // Pidió que no la contemos en los informes para universidades. Se marca en el panel.
  fueraDeInformes: { type: Boolean, required: false },
  // Lo maneja el servidor: desde cuándo mirar becas nuevas y cuándo salió el último mail
  avisos: {
    desde: { type: Date, required: false },
    ultimo: { type: Date, required: false },
  },
});

module.exports = model("User", userSchema);
