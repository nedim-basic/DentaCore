import prisma from "../config/prisma.js";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMPLOYEE_SELECT = {
  ZaposlenikID: true,
  Ime: true,
  Prezime: true,
  Pozicija: true,
  Telefon: true,
  Email: true,
  Adresa: true,
  DatumZaposlenja: true,
  Aktivan: true,
  _count: { select: { Korisnici: true, Smjene: true, Termini: true } },
};

const isValidDate = (value) => {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const toDate = (value) => new Date(`${value}T00:00:00.000Z`);
const toTime = (value) => new Date(`1970-01-01T${value}:00.000Z`);

export const createZaposleniciService = (db = prisma) => ({
  async getAll({ page = 1, limit = 10, search = "", aktivni = true } = {}) {
    const where = {
      ...(aktivni !== undefined ? { Aktivan: aktivni } : {}),
      ...(search
        ? {
            OR: [
              { Ime: { contains: search } },
              { Prezime: { contains: search } },
              { Pozicija: { contains: search } },
              { Email: { contains: search } },
            ],
          }
        : {}),
    };
    const [data, total] = await Promise.all([
      db.zaposlenici.findMany({
        where,
        select: EMPLOYEE_SELECT,
        orderBy: [{ Prezime: "asc" }, { Ime: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.zaposlenici.count({ where }),
    ]);

    return {
      data,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  },

  async getActiveOptions() {
    return db.zaposlenici.findMany({
      where: { Aktivan: true },
      select: {
        ZaposlenikID: true,
        Ime: true,
        Prezime: true,
        Pozicija: true,
      },
      orderBy: [{ Prezime: "asc" }, { Ime: "asc" }],
    });
  },

  async create(data) {
    return db.zaposlenici.create({
      data: {
        Ime: data.Ime.trim(),
        Prezime: data.Prezime.trim(),
        Pozicija: data.Pozicija.trim(),
        Telefon: data.Telefon?.trim() || null,
        Email: data.Email?.trim().toLowerCase() || null,
        Adresa: data.Adresa?.trim() || null,
        DatumZaposlenja: toDate(data.DatumZaposlenja),
        Aktivan: true,
      },
    });
  },

  async update(id, data) {
    const normalized = {
      ...(data.Ime !== undefined ? { Ime: data.Ime.trim() } : {}),
      ...(data.Prezime !== undefined ? { Prezime: data.Prezime.trim() } : {}),
      ...(data.Pozicija !== undefined ? { Pozicija: data.Pozicija.trim() } : {}),
      ...(data.Telefon !== undefined ? { Telefon: data.Telefon?.trim() || null } : {}),
      ...(data.Email !== undefined ? { Email: data.Email?.trim().toLowerCase() || null } : {}),
      ...(data.Adresa !== undefined ? { Adresa: data.Adresa?.trim() || null } : {}),
      ...(data.DatumZaposlenja !== undefined
        ? { DatumZaposlenja: toDate(data.DatumZaposlenja) }
        : {}),
    };
    return db.zaposlenici.update({
      where: { ZaposlenikID: id },
      data: normalized,
    });
  },

  async deactivate(id) {
    return db.zaposlenici.update({
      where: { ZaposlenikID: id },
      data: { Aktivan: false },
    });
  },

  async getShifts({ od, do: doDatuma, zaposlenikId } = {}) {
    return db.smjene.findMany({
      where: {
        ...(od || doDatuma
          ? {
              Datum: {
                ...(od ? { gte: toDate(od) } : {}),
                ...(doDatuma ? { lte: toDate(doDatuma) } : {}),
              },
            }
          : {}),
        ...(zaposlenikId ? { ZaposlenikID: zaposlenikId } : {}),
      },
      include: {
        Zaposlenici: {
          select: {
            ZaposlenikID: true,
            Ime: true,
            Prezime: true,
            Pozicija: true,
            Aktivan: true,
          },
        },
      },
      orderBy: [{ Datum: "asc" }, { Pocetak: "asc" }],
    });
  },

  async saveShift(data, id) {
    const start = toTime(data.Pocetak);
    const end = toTime(data.Kraj);
    const payload = {
      ZaposlenikID: data.ZaposlenikID,
      Datum: toDate(data.Datum),
      Pocetak: start,
      Kraj: end,
      Napomena: data.Napomena?.trim() || null,
    };
    return db.$transaction(async (tx) => {
      const employee = await tx.zaposlenici.findUnique({
        where: { ZaposlenikID: data.ZaposlenikID },
        select: { ZaposlenikID: true, Aktivan: true },
      });
      if (!employee) throw new Error("ZAPOSLENIK_NOT_FOUND");
      if (!employee.Aktivan) throw new Error("ZAPOSLENIK_INAKTIVAN");

      const overlap = await tx.smjene.findFirst({
        where: {
          ZaposlenikID: data.ZaposlenikID,
          Datum: toDate(data.Datum),
          Pocetak: { lt: end },
          Kraj: { gt: start },
          ...(id ? { SmjenaID: { not: id } } : {}),
        },
        select: { SmjenaID: true },
      });
      if (overlap) throw new Error("SMJENA_OVERLAP");

      return id
        ? tx.smjene.update({ where: { SmjenaID: id }, data: payload })
        : tx.smjene.create({ data: payload });
    }, { isolationLevel: "Serializable" });
  },

  async deleteShift(id) {
    return db.smjene.delete({ where: { SmjenaID: id } });
  },

  async reactivate(id) {
    return db.zaposlenici.update({
      where: { ZaposlenikID: id },
      data: { Aktivan: true },
    });
  },
});

export const validateEmployeeData = (data, partial = false) => {
  const allowed = [
    "Ime",
    "Prezime",
    "Pozicija",
    "Telefon",
    "Email",
    "Adresa",
    "DatumZaposlenja",
  ];
  if (!data || typeof data !== "object" || Array.isArray(data)) return "Neispravni podaci zaposlenika.";
  if (Object.keys(data).some((key) => !allowed.includes(key))) return "Podaci sadrže nedozvoljena polja.";
  if (Object.keys(data).length === 0) return "Niste unijeli izmjene.";
  for (const field of ["Ime", "Prezime", "Pozicija"]) {
    if ((!partial && !data[field]) || (data[field] !== undefined &&
      (typeof data[field] !== "string" || !data[field].trim() || data[field].trim().length > (field === "Pozicija" ? 80 : 60)))) {
      return `Polje ${field} nije ispravno.`;
    }
  }
  if (!partial && !isValidDate(data.DatumZaposlenja)) return "Datum zaposlenja nije ispravan.";
  if (data.DatumZaposlenja !== undefined && !isValidDate(data.DatumZaposlenja)) return "Datum zaposlenja nije ispravan.";
  if (data.Email !== undefined && data.Email !== null && data.Email !== "" &&
    (typeof data.Email !== "string" || data.Email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.Email))) {
    return "E-mail adresa nije ispravna.";
  }
  if (data.Telefon !== undefined && data.Telefon !== null && (typeof data.Telefon !== "string" || data.Telefon.length > 30)) {
    return "Broj telefona može imati najviše 30 znakova.";
  }
  if (data.Adresa !== undefined && data.Adresa !== null && (typeof data.Adresa !== "string" || data.Adresa.length > 160)) {
    return "Adresa može imati najviše 160 znakova.";
  }
  return null;
};

export const validateShiftData = (data) => {
  if (!data || typeof data !== "object" || Array.isArray(data)) return "Neispravni podaci smjene.";
  const allowed = ["ZaposlenikID", "Datum", "Pocetak", "Kraj", "Napomena"];
  if (Object.keys(data).some((key) => !allowed.includes(key))) return "Podaci sadrže nedozvoljena polja.";
  if (!Number.isSafeInteger(Number(data.ZaposlenikID)) || Number(data.ZaposlenikID) < 1) return "Odaberite zaposlenika.";
  if (!isValidDate(data.Datum)) return "Datum smjene nije ispravan.";
  if (typeof data.Pocetak !== "string" || !TIME_PATTERN.test(data.Pocetak) ||
      typeof data.Kraj !== "string" || !TIME_PATTERN.test(data.Kraj) ||
      data.Pocetak >= data.Kraj) return "Vrijeme smjene nije ispravno.";
  if (data.Napomena !== undefined && data.Napomena !== null &&
      (typeof data.Napomena !== "string" || data.Napomena.length > 250)) return "Napomena može imati najviše 250 znakova.";
  return null;
};
