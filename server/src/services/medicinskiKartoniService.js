import prisma from "../config/prisma.js";

export const STANJA_ZUBA = Object.freeze([
  "Zdrav",
  "Karijes",
  "Ispun",
  "Kruna",
  "Nedostaje",
  "Izvađen",
  "Implantat",
  "Endodontski tretman",
]);

const PROFILE_FIELDS = Object.freeze({
  KrvnaGrupa: 5,
  Alergije: 500,
  HronicneBolesti: 500,
  Terapija: 500,
  Napomena: 4000,
});
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const isValidDate = (value) => {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
const toDate = (value) => new Date(`${value}T00:00:00.000Z`);

const assertPatient = async (db, patientId) => {
  const patient = await db.pacijenti.findUnique({
    where: { PacijentID: patientId },
    select: { PacijentID: true },
  });
  if (!patient) throw new Error("PACIJENT_NOT_FOUND");
};

const ensureChart = (tx, patientId) => tx.medicinskiKartoni.upsert({
  where: { PacijentID: patientId },
  update: {},
  create: { PacijentID: patientId },
});

export const createMedicinskiKartoniService = (db = prisma) => ({
  async getByPatient(patientId) {
    await assertPatient(db, patientId);
    const [karton, zubi, dijagnozeOpcije] = await Promise.all([
      db.medicinskiKartoni.findUnique({
        where: { PacijentID: patientId },
        include: {
          Anamneze: { orderBy: { DatumEvidentiranja: "desc" } },
          EvidencijeDijagnoza: {
            include: { Dijagnoze: true },
            orderBy: { DatumEvidentiranja: "desc" },
          },
        },
      }),
      db.stanjeZuba.findMany({
        where: { PacijentID: patientId },
        include: {
          Historija: {
            orderBy: { DatumIzmjene: "desc" },
            take: 10,
          },
        },
        orderBy: { OznakaZuba: "asc" },
      }),
      db.dijagnoze.findMany({
        select: { DijagnozaID: true, Sifra: true, Naziv: true, Opis: true },
        orderBy: { Naziv: "asc" },
      }),
    ]);

    return {
      karton,
      anamneze: karton?.Anamneze ?? [],
      dijagnoze: karton?.EvidencijeDijagnoza ?? [],
      zubi,
      dijagnozeOpcije,
    };
  },

  async updateProfile(patientId, data) {
    await assertPatient(db, patientId);
    const updatedData = { ...data, DatumAzuriranja: new Date() };
    return db.medicinskiKartoni.upsert({
      where: { PacijentID: patientId },
      update: updatedData,
      create: { PacijentID: patientId, ...updatedData },
    });
  },

  async addAnamnesis(patientId, data, userId) {
    await assertPatient(db, patientId);
    return db.$transaction(async (tx) => {
      const karton = await ensureChart(tx, patientId);
      const anamneza = await tx.anamneze.create({
        data: {
          KartonID: karton.KartonID,
          KorisnikID: userId,
          Vrsta: data.Vrsta.trim(),
          Naslov: data.Naslov.trim(),
          Opis: data.Opis?.trim() || null,
        },
      });
      await tx.historijaAnamneze.create({
        data: {
          AnamnezaID: anamneza.AnamnezaID,
          KorisnikID: userId,
          Akcija: "Kreiranje",
          NoviNaslov: anamneza.Naslov,
          NoviOpis: anamneza.Opis,
        },
      });
      return anamneza;
    });
  },

  async deactivateAnamnesis(patientId, entryId, userId, reason) {
    await assertPatient(db, patientId);
    return db.$transaction(async (tx) => {
      const karton = await tx.medicinskiKartoni.findUnique({
        where: { PacijentID: patientId },
        select: { KartonID: true },
      });
      const current = karton && await tx.anamneze.findFirst({
        where: { AnamnezaID: entryId, KartonID: karton.KartonID, Aktivna: true },
      });
      if (!current) throw new Error("ANAMNEZA_NOT_FOUND");

      const updated = await tx.anamneze.update({
        where: { AnamnezaID: entryId },
        data: { Aktivna: false, DatumDeaktiviranja: new Date() },
      });
      await tx.historijaAnamneze.create({
        data: {
          AnamnezaID: entryId,
          KorisnikID: userId,
          Akcija: "Deaktivacija",
          StariNaslov: current.Naslov,
          StariOpis: current.Opis,
          Razlog: reason || null,
        },
      });
      return updated;
    });
  },

  async addDiagnosis(patientId, data, userId) {
    await assertPatient(db, patientId);
    return db.$transaction(async (tx) => {
      const karton = await ensureChart(tx, patientId);
      const diagnosis = await tx.dijagnoze.findUnique({
        where: { DijagnozaID: data.DijagnozaID },
        select: { DijagnozaID: true },
      });
      if (!diagnosis) throw new Error("DIJAGNOZA_NOT_FOUND");

      const record = await tx.evidencijeDijagnoza.create({
        data: {
          KartonID: karton.KartonID,
          DijagnozaID: data.DijagnozaID,
          ZubOznaka: data.ZubOznaka || null,
          Napomena: data.Napomena?.trim() || null,
          KreiraoKorisnikID: userId,
        },
      });
      await tx.historijaDijagnoza.create({
        data: {
          EvidencijaID: record.EvidencijaID,
          KorisnikID: userId,
          Akcija: "Kreiranje",
          NovaDijagnozaID: data.DijagnozaID,
          NoviZubOznaka: data.ZubOznaka || null,
          NovaNapomena: record.Napomena,
        },
      });
      return record;
    });
  },

  async deactivateDiagnosis(patientId, entryId, userId, reason) {
    await assertPatient(db, patientId);
    return db.$transaction(async (tx) => {
      const karton = await tx.medicinskiKartoni.findUnique({
        where: { PacijentID: patientId },
        select: { KartonID: true },
      });
      const current = karton && await tx.evidencijeDijagnoza.findFirst({
        where: { EvidencijaID: entryId, KartonID: karton.KartonID, Aktivna: true },
      });
      if (!current) throw new Error("DIJAGNOZA_ZAPIS_NOT_FOUND");

      const updated = await tx.evidencijeDijagnoza.update({
        where: { EvidencijaID: entryId },
        data: { Aktivna: false },
      });
      await tx.historijaDijagnoza.create({
        data: {
          EvidencijaID: entryId,
          KorisnikID: userId,
          Akcija: "Deaktivacija",
          StaraDijagnozaID: current.DijagnozaID,
          StariZubOznaka: current.ZubOznaka,
          StaraNapomena: current.Napomena,
          Razlog: reason || null,
        },
      });
      return updated;
    });
  },

  async saveTooth(patientId, data, userId) {
    await assertPatient(db, patientId);
    return db.$transaction(async (tx) => {
      const existing = await tx.stanjeZuba.findFirst({
        where: { PacijentID: patientId, OznakaZuba: data.OznakaZuba },
      });
      const payload = {
        Status: data.Status,
        Napomena: data.Napomena?.trim() || null,
        DatumPregleda: toDate(data.DatumPregleda),
      };
      let tooth;
      if (existing) {
        tooth = await tx.stanjeZuba.update({
          where: { StanjeZubaID: existing.StanjeZubaID },
          data: payload,
        });
      } else {
        tooth = await tx.stanjeZuba.create({
          data: { PacijentID: patientId, OznakaZuba: data.OznakaZuba, ...payload },
        });
      }

      await tx.historijaStanjaZuba.create({
        data: {
          StanjeZubaID: tooth.StanjeZubaID,
          KorisnikID: userId,
          Akcija: existing ? "Izmjena" : "Kreiranje",
          StariStatus: existing?.Status ?? null,
          NoviStatus: tooth.Status,
          StaraNapomena: existing?.Napomena ?? null,
          NovaNapomena: tooth.Napomena,
        },
      });
      return tooth;
    });
  },
});

export const validateProfile = (data) => {
  if (!data || typeof data !== "object" || Array.isArray(data)) return "Podaci kartona nisu ispravni.";
  if (Object.keys(data).length === 0) return "Unesite najmanje jednu izmjenu.";
  for (const [field, maxLength] of Object.entries(PROFILE_FIELDS)) {
    if (data[field] === undefined || data[field] === null) continue;
    if (typeof data[field] !== "string" || data[field].length > maxLength) {
      return `Polje ${field} nije ispravno.`;
    }
  }
  if (data.KrvnaGrupa && !["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].includes(data.KrvnaGrupa)) {
    return "Krvna grupa nije ispravna.";
  }
  if (Object.keys(data).some((field) => !(field in PROFILE_FIELDS))) return "Podaci sadrže nedozvoljena polja.";
  return null;
};

export const validateAnamnesis = (data) => {
  if (!data || typeof data !== "object" || Array.isArray(data)) return "Podaci anamneze nisu ispravni.";
  if (typeof data.Vrsta !== "string" || !data.Vrsta.trim() || data.Vrsta.trim().length > 30) return "Vrsta anamneze nije ispravna.";
  if (typeof data.Naslov !== "string" || !data.Naslov.trim() || data.Naslov.trim().length > 160) return "Naslov anamneze nije ispravan.";
  if (data.Opis !== undefined && data.Opis !== null && (typeof data.Opis !== "string" || data.Opis.length > 1000)) return "Opis anamneze može imati najviše 1000 znakova.";
  if (Object.keys(data).some((field) => !["Vrsta", "Naslov", "Opis"].includes(field))) return "Podaci sadrže nedozvoljena polja.";
  return null;
};

export const validateDiagnosis = (data) => {
  if (!data || typeof data !== "object" || Array.isArray(data)) return "Podaci dijagnoze nisu ispravni.";
  if (!Number.isSafeInteger(Number(data.DijagnozaID)) || Number(data.DijagnozaID) < 1) return "Odaberite dijagnozu.";
  if (data.ZubOznaka !== undefined && data.ZubOznaka !== null && !/^(1[1-8]|2[1-8]|3[1-8]|4[1-8])$/.test(data.ZubOznaka)) return "Oznaka zuba nije ispravna.";
  if (data.Napomena !== undefined && data.Napomena !== null && (typeof data.Napomena !== "string" || data.Napomena.length > 500)) return "Napomena može imati najviše 500 znakova.";
  if (Object.keys(data).some((field) => !["DijagnozaID", "ZubOznaka", "Napomena"].includes(field))) return "Podaci sadrže nedozvoljena polja.";
  return null;
};

export const validateTooth = (data) => {
  if (!data || typeof data !== "object" || Array.isArray(data)) return "Podaci zuba nisu ispravni.";
  if (!/^(1[1-8]|2[1-8]|3[1-8]|4[1-8])$/.test(data.OznakaZuba || "")) return "Oznaka zuba nije ispravna.";
  if (!STANJA_ZUBA.includes(data.Status)) return "Status zuba nije ispravan.";
  if (!isValidDate(data.DatumPregleda)) return "Datum pregleda zuba nije ispravan.";
  if (data.Napomena !== undefined && data.Napomena !== null && (typeof data.Napomena !== "string" || data.Napomena.length > 300)) return "Napomena može imati najviše 300 znakova.";
  if (Object.keys(data).some((field) => !["OznakaZuba", "Status", "DatumPregleda", "Napomena"].includes(field))) return "Podaci sadrže nedozvoljena polja.";
  return null;
};
