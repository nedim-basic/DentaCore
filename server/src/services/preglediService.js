import prisma from "../config/prisma.js";

export const PREGLED_STATUS = Object.freeze({
  NACRT: "Nacrt",
  U_TOKU: "U toku",
  ZAVRSEN: "Završen",
  STORNIRAN: "Storniran",
});

export const VALID_PREGLED_STATUSES = Object.values(PREGLED_STATUS);

const parseDateOnly = (value, fallback = null) => {
  if (!value) return fallback;

  if (typeof value === "string") {
    const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]);
      const day = Number(match[3]);
      const parsed = new Date(Date.UTC(year, month - 1, day));
      if (
        parsed.getUTCFullYear() !== year ||
        parsed.getUTCMonth() !== month - 1 ||
        parsed.getUTCDate() !== day
      ) {
        throw new Error("INVALID_DATE");
      }
      return parsed;
    }
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error("INVALID_DATE");
  }
  return parsed;
};

const buildDateFilter = (from, to) => {
  if (!from && !to) return undefined;

  const fromDate = from ? parseDateOnly(from) : null;
  const toDate = to ? parseDateOnly(to) : null;

  if (fromDate && toDate && fromDate > toDate) {
    throw new Error("INVALID_DATE_RANGE");
  }

  const filter = {};
  if (fromDate) filter.gte = fromDate;
  if (toDate) {
    const end = new Date(toDate.getTime());
    end.setUTCHours(23, 59, 59, 999);
    filter.lte = end;
  }
  return filter;
};

const enrichPregled = (pregled) => {
  const racuni = Array.isArray(pregled.Racuni) ? pregled.Racuni : [];
  const aktivniRacuni = racuni.filter((r) => r.Status !== "Ponisten");
  const tretmani = Array.isArray(pregled.Tretmani) ? pregled.Tretmani : [];

  const billedTretmanIds = new Set();
  for (const r of aktivniRacuni) {
    for (const s of r.StavkeRacuna || []) {
      if (s.TretmanID) billedTretmanIds.add(s.TretmanID);
    }
  }

  const unbilledCount = tretmani.filter(
    (t) => t.Status !== "Otkazan" && !billedTretmanIds.has(t.TretmanID),
  ).length;

  return {
    ...pregled,
    ImaAktivanRacun: aktivniRacuni.length > 0,
    AktivniRacun: aktivniRacuni[0] || null,
    BrojNefakturisanihTretmana: unbilledCount,
  };
};

export const createPreglediService = (db = prisma) => {
  const getAll = async ({
    page = 1,
    limit = 10,
    search = "",
    status = "",
    from = "",
    to = "",
  } = {}) => {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (safePage - 1) * safeLimit;
    const trimmedSearch = typeof search === "string" ? search.trim() : "";

    const where = {};

    if (status && VALID_PREGLED_STATUSES.includes(status)) {
      where.Status = status;
    }

    const dateFilter = buildDateFilter(from, to);
    if (dateFilter) {
      where.Datum = dateFilter;
    }

    if (trimmedSearch) {
      where.OR = [
        { Pacijenti: { Ime: { contains: trimmedSearch } } },
        { Pacijenti: { Prezime: { contains: trimmedSearch } } },
        { Zaposlenici: { Ime: { contains: trimmedSearch } } },
        { Zaposlenici: { Prezime: { contains: trimmedSearch } } },
        { NapomenaStomatologa: { contains: trimmedSearch } },
      ];
    }

    const [total, rows] = await Promise.all([
      db.pregledi.count({ where }),
      db.pregledi.findMany({
        where,
        skip,
        take: safeLimit,
        orderBy: { Datum: "desc" },
        include: {
          Pacijenti: {
            select: {
              PacijentID: true,
              Ime: true,
              Prezime: true,
              Telefon: true,
            },
          },
          Zaposlenici: {
            select: {
              ZaposlenikID: true,
              Ime: true,
              Prezime: true,
              Pozicija: true,
            },
          },
          Termini: {
            select: {
              TerminID: true,
              Pocetak: true,
              Status: true,
              Usluge: {
                select: { UslugaID: true, Naziv: true, Cijena: true },
              },
            },
          },
          Tretmani: {
            select: {
              TretmanID: true,
              Status: true,
              Cijena: true,
            },
          },
          Racuni: {
            select: {
              RacunID: true,
              BrojRacuna: true,
              Status: true,
              UkupanIznos: true,
              StavkeRacuna: {
                select: { TretmanID: true },
              },
            },
            orderBy: { RacunID: "desc" },
          },
        },
      }),
    ]);

    return {
      data: rows.map(enrichPregled),
      pagination: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / safeLimit),
      },
    };
  };

  const getById = async (id) => {
    const pregled = await db.pregledi.findUnique({
      where: { PregledID: Number(id) },
      include: {
        Pacijenti: {
          select: {
            PacijentID: true,
            Ime: true,
            Prezime: true,
            Telefon: true,
            Email: true,
          },
        },
        Zaposlenici: {
          select: {
            ZaposlenikID: true,
            Ime: true,
            Prezime: true,
            Pozicija: true,
          },
        },
        Termini: {
          select: {
            TerminID: true,
            Pocetak: true,
            Kraj: true,
            Status: true,
            Usluge: {
              select: { UslugaID: true, Naziv: true, Cijena: true },
            },
          },
        },
        Tretmani: {
          include: {
            Usluge: {
              select: { UslugaID: true, Naziv: true, Cijena: true },
            },
          },
          orderBy: { TretmanID: "asc" },
        },
        Racuni: {
          include: {
            StavkeRacuna: {
              select: { TretmanID: true },
            },
            Placanja: {
              select: { PlacanjeID: true, Iznos: true, NacinPlacanja: true },
            },
          },
          orderBy: { RacunID: "desc" },
        },
      },
    });

    if (!pregled) {
      throw new Error("PREGLED_NOT_FOUND");
    }

    return enrichPregled(pregled);
  };

  const getLookups = async () => {
    const [pacijenti, zaposlenici, usluge, termini] = await Promise.all([
      db.pacijenti.findMany({
        where: { Aktivan: true },
        orderBy: [{ Prezime: "asc" }, { Ime: "asc" }],
        select: {
          PacijentID: true,
          Ime: true,
          Prezime: true,
          Telefon: true,
        },
      }),
      db.zaposlenici.findMany({
        where: { Aktivan: true },
        orderBy: [{ Prezime: "asc" }, { Ime: "asc" }],
        select: {
          ZaposlenikID: true,
          Ime: true,
          Prezime: true,
          Pozicija: true,
        },
      }),
      db.usluge.findMany({
        where: { Aktivna: true },
        orderBy: { Naziv: "asc" },
        select: {
          UslugaID: true,
          Naziv: true,
          Cijena: true,
        },
      }),
      db.termini.findMany({
        where: {
          Status: { notIn: ["Otkazan"] },
        },
        orderBy: { Pocetak: "desc" },
        take: 50,
        select: {
          TerminID: true,
          PacijentID: true,
          ZaposlenikID: true,
          UslugaID: true,
          Pocetak: true,
          Status: true,
          Pacijenti: {
            select: { Ime: true, Prezime: true },
          },
          Usluge: {
            select: { Naziv: true },
          },
        },
      }),
    ]);

    return {
      pacijenti,
      zaposlenici,
      usluge: usluge.map((u) => ({ ...u, Cijena: Number(u.Cijena) })),
      termini,
    };
  };

  const create = async (data) => {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("INVALID_DATA");
    }

    let pacijentId = data.PacijentID ? Number(data.PacijentID) : null;
    let zaposlenikId = data.ZaposlenikID ? Number(data.ZaposlenikID) : null;
    const terminId =
      data.TerminID !== undefined &&
      data.TerminID !== null &&
      data.TerminID !== ""
        ? Number(data.TerminID)
        : null;

    if (
      terminId !== null &&
      (!Number.isSafeInteger(terminId) || terminId <= 0)
    ) {
      throw new Error("INVALID_TERMIN");
    }

    if (terminId !== null) {
      const termin = await db.termini.findUnique({
        where: { TerminID: terminId },
        select: {
          TerminID: true,
          PacijentID: true,
          ZaposlenikID: true,
          Status: true,
        },
      });
      if (!termin) {
        throw new Error("TERMIN_NOT_FOUND");
      }
      if (!pacijentId) pacijentId = termin.PacijentID;
      if (!zaposlenikId) zaposlenikId = termin.ZaposlenikID;
    }

    if (!Number.isSafeInteger(pacijentId) || pacijentId <= 0) {
      throw new Error("INVALID_PACIJENT");
    }
    if (!Number.isSafeInteger(zaposlenikId) || zaposlenikId <= 0) {
      throw new Error("INVALID_ZAPOSLENIK");
    }

    const [pacijent, zaposlenik] = await Promise.all([
      db.pacijenti.findUnique({
        where: { PacijentID: pacijentId },
        select: { PacijentID: true },
      }),
      db.zaposlenici.findUnique({
        where: { ZaposlenikID: zaposlenikId },
        select: { ZaposlenikID: true },
      }),
    ]);

    if (!pacijent) throw new Error("PACIJENT_NOT_FOUND");
    if (!zaposlenik) throw new Error("ZAPOSLENIK_NOT_FOUND");

    const status =
      data.Status && [PREGLED_STATUS.NACRT, PREGLED_STATUS.U_TOKU].includes(data.Status)
        ? data.Status
        : PREGLED_STATUS.U_TOKU;

    const napomena =
      typeof data.NapomenaStomatologa === "string" &&
      data.NapomenaStomatologa.trim()
        ? data.NapomenaStomatologa.trim().slice(0, 1000)
        : null;

    const created = await db.pregledi.create({
      data: {
        PacijentID: pacijentId,
        ZaposlenikID: zaposlenikId,
        TerminID: terminId,
        Datum: parseDateOnly(data.Datum, new Date()),
        Status: status,
        NapomenaStomatologa: napomena,
      },
      include: {
        Pacijenti: {
          select: { PacijentID: true, Ime: true, Prezime: true, Telefon: true },
        },
        Zaposlenici: {
          select: { ZaposlenikID: true, Ime: true, Prezime: true, Pozicija: true },
        },
        Termini: {
          select: { TerminID: true, Pocetak: true, Status: true },
        },
        Tretmani: true,
        Racuni: true,
      },
    });

    return enrichPregled(created);
  };

  const addTretman = async (pregledId, data) => {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("INVALID_DATA");
    }

    const pregled = await db.pregledi.findUnique({
      where: { PregledID: Number(pregledId) },
      select: {
        PregledID: true,
        PacijentID: true,
        ZaposlenikID: true,
        TerminID: true,
        Status: true,
      },
    });

    if (!pregled) {
      throw new Error("PREGLED_NOT_FOUND");
    }

    if (pregled.Status === PREGLED_STATUS.STORNIRAN) {
      throw new Error("PREGLED_CANCELLED");
    }

    const uslugaId = Number(data.UslugaID);
    if (!Number.isSafeInteger(uslugaId) || uslugaId <= 0) {
      throw new Error("INVALID_USLUGA");
    }

    const usluga = await db.usluge.findUnique({
      where: { UslugaID: uslugaId },
      select: { UslugaID: true, Naziv: true, Cijena: true },
    });
    if (!usluga) {
      throw new Error("USLUGA_NOT_FOUND");
    }

    const cijena =
      data.Cijena !== undefined && data.Cijena !== null && data.Cijena !== ""
        ? Number(data.Cijena)
        : Number(usluga.Cijena);

    if (!Number.isFinite(cijena) || cijena < 0 || cijena > 99999999.99) {
      throw new Error("INVALID_CIJENA");
    }

    const zubOznaka =
      typeof data.ZubOznaka === "string" && data.ZubOznaka.trim()
        ? data.ZubOznaka.trim().slice(0, 10)
        : null;

    const opis =
      typeof data.Opis === "string" && data.Opis.trim()
        ? data.Opis.trim().slice(0, 500)
        : null;

    await db.tretmani.create({
      data: {
        PacijentID: pregled.PacijentID,
        ZaposlenikID: pregled.ZaposlenikID,
        TerminID: pregled.TerminID,
        PregledID: pregled.PregledID,
        UslugaID: usluga.UslugaID,
        Datum: parseDateOnly(data.Datum, new Date()),
        ZubOznaka: zubOznaka,
        Opis: opis,
        Cijena: Number(cijena.toFixed(2)),
        Status: "Završen",
      },
    });

    return getById(pregled.PregledID);
  };

  const finishPregled = async (pregledId, napomena) => {
    const updated = await db.$transaction(async (tx) => {
      const pregled = await tx.pregledi.findUnique({
        where: { PregledID: Number(pregledId) },
        select: { PregledID: true, TerminID: true, Status: true, NapomenaStomatologa: true },
      });

      if (!pregled) throw new Error("PREGLED_NOT_FOUND");
      if (pregled.Status === PREGLED_STATUS.STORNIRAN) {
        throw new Error("PREGLED_CANCELLED");
      }

      const nextNapomena =
        typeof napomena === "string" && napomena.trim()
          ? napomena.trim().slice(0, 1000)
          : pregled.NapomenaStomatologa;

      await tx.pregledi.update({
        where: { PregledID: pregled.PregledID },
        data: {
          Status: PREGLED_STATUS.ZAVRSEN,
          DatumZavrsetka: new Date(),
          NapomenaStomatologa: nextNapomena,
        },
      });

      if (pregled.TerminID) {
        await tx.termini.update({
          where: { TerminID: pregled.TerminID },
          data: { Status: "Završen" },
        });
      }

      return pregled.PregledID;
    });

    return getById(updated);
  };

  const cancelPregled = async (pregledId, razlog) => {
    const updatedId = await db.$transaction(async (tx) => {
      const pregled = await tx.pregledi.findUnique({
        where: { PregledID: Number(pregledId) },
        include: {
          Racuni: {
            where: { Status: { not: "Ponisten" } },
            select: { RacunID: true },
          },
        },
      });

      if (!pregled) throw new Error("PREGLED_NOT_FOUND");
      if (pregled.Status === PREGLED_STATUS.STORNIRAN) {
        throw new Error("PREGLED_ALREADY_CANCELLED");
      }
      if ((pregled.Racuni || []).length > 0) {
        throw new Error("CANNOT_CANCEL_WITH_INVOICE");
      }

      await tx.pregledi.update({
        where: { PregledID: pregled.PregledID },
        data: {
          Status: PREGLED_STATUS.STORNIRAN,
          DatumStorniranja: new Date(),
          RazlogStorniranja:
            typeof razlog === "string" && razlog.trim()
              ? razlog.trim().slice(0, 500)
              : null,
        },
      });

      return pregled.PregledID;
    });

    return getById(updatedId);
  };

  return {
    getAll,
    getById,
    getLookups,
    create,
    addTretman,
    finishPregled,
    cancelPregled,
  };
};

export default createPreglediService();
