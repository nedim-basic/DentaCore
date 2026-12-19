import prisma from "../config/prisma.js";

export const RACUN_STATUS = Object.freeze({
  NEPLACEN: "Neplacen",
  DJELIMICNO_PLACEN: "Djelimicno placen",
  PLACEN: "Plaćen",
  PONISTEN: "Ponisten",
});

export const VALID_RACUN_STATUSES = Object.values(RACUN_STATUS);

export const NACIN_PLACANJA = Object.freeze([
  "Gotovina",
  "Kartica",
  "Bankovni transfer",
]);

export const DISCOUNT_TYPES = Object.freeze(["PROCENAT", "IZNOS"]);

const MAX_AMOUNT = 99999999.99;

export const toCents = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
};

export const fromCents = (cents) => Number((cents / 100).toFixed(2));

/**
 * Determines the invoice status from total amount, paid amount, and current status.
 * Uses integer cents to avoid floating-point rounding drift.
 */
export const calculateInvoiceStatus = (
  ukupanIznos,
  ukupnoPlaceno,
  currentStatus = RACUN_STATUS.NEPLACEN,
) => {
  if (currentStatus === RACUN_STATUS.PONISTEN) {
    return RACUN_STATUS.PONISTEN;
  }

  const totalCents = toCents(ukupanIznos);
  const paidCents = toCents(ukupnoPlaceno);

  if (paidCents <= 0) {
    return RACUN_STATUS.NEPLACEN;
  }

  if (paidCents < totalCents) {
    return RACUN_STATUS.DJELIMICNO_PLACEN;
  }

  return RACUN_STATUS.PLACEN;
};

export const calculateDiscountCents = (
  baseCents,
  popustTip,
  popustVrijednost,
) => {
  const hasTip =
    popustTip !== undefined && popustTip !== null && popustTip !== "";
  const rawVal =
    popustVrijednost === undefined ||
    popustVrijednost === null ||
    popustVrijednost === ""
      ? 0
      : Number(popustVrijednost);

  if (!hasTip && rawVal === 0) {
    return {
      PopustTip: null,
      PopustVrijednost: 0,
      PopustIznos: 0,
      discountCents: 0,
    };
  }

  if (!hasTip || !DISCOUNT_TYPES.includes(popustTip)) {
    throw new Error("INVALID_DISCOUNT_TYPE");
  }

  if (!Number.isFinite(rawVal) || rawVal < 0) {
    throw new Error("INVALID_DISCOUNT_VALUE");
  }

  if (rawVal === 0) {
    return {
      PopustTip: null,
      PopustVrijednost: 0,
      PopustIznos: 0,
      discountCents: 0,
    };
  }

  let discountCents = 0;
  if (popustTip === "PROCENAT") {
    if (rawVal > 100) {
      throw new Error("INVALID_DISCOUNT_PERCENT");
    }
    discountCents = Math.round((baseCents * rawVal) / 100);
  } else {
    discountCents = toCents(rawVal);
    if (discountCents > baseCents) {
      throw new Error("DISCOUNT_EXCEEDS_TOTAL");
    }
  }

  return {
    PopustTip: popustTip,
    PopustVrijednost: Number(rawVal.toFixed(2)),
    PopustIznos: fromCents(discountCents),
    discountCents,
  };
};

/**
 * Validates and normalizes invoice line items, returning normalized items and subtotal (medjuzbir).
 */
export const calculateLineItems = (stavke) => {
  if (!Array.isArray(stavke) || stavke.length === 0) {
    throw new Error("EMPTY_LINE_ITEMS");
  }

  let totalCents = 0;

  const normalizedItems = stavke.map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new Error("INVALID_LINE_ITEM");
    }

    const opis = typeof item.Opis === "string" ? item.Opis.trim() : "";
    if (!opis || opis.length > 180) {
      throw new Error("INVALID_LINE_ITEM_OPIS");
    }

    const kolicina = Number(item.Kolicina);
    if (!Number.isFinite(kolicina) || kolicina <= 0 || kolicina > 999999.99) {
      throw new Error("INVALID_LINE_ITEM_KOLICINA");
    }

    const cijena = Number(item.JedinicnaCijena);
    if (!Number.isFinite(cijena) || cijena < 0 || cijena > MAX_AMOUNT) {
      throw new Error("INVALID_LINE_ITEM_CIJENA");
    }

    const uslugaId =
      item.UslugaID !== undefined &&
      item.UslugaID !== null &&
      item.UslugaID !== ""
        ? Number(item.UslugaID)
        : null;

    if (
      uslugaId !== null &&
      (!Number.isSafeInteger(uslugaId) || uslugaId <= 0)
    ) {
      throw new Error("INVALID_LINE_ITEM_USLUGA");
    }

    const tretmanId =
      item.TretmanID !== undefined &&
      item.TretmanID !== null &&
      item.TretmanID !== ""
        ? Number(item.TretmanID)
        : null;

    if (
      tretmanId !== null &&
      (!Number.isSafeInteger(tretmanId) || tretmanId <= 0)
    ) {
      throw new Error("INVALID_LINE_ITEM_TRETMAN");
    }

    const lineGrossCents = Math.round(kolicina * Math.round(cijena * 100));
    const lineDiscount = calculateDiscountCents(
      lineGrossCents,
      item.PopustTip,
      item.PopustVrijednost,
    );
    const lineNetCents = lineGrossCents - lineDiscount.discountCents;
    totalCents += lineNetCents;

    return {
      UslugaID: uslugaId,
      ...(tretmanId !== null ? { TretmanID: tretmanId } : {}),
      Opis: opis,
      Kolicina: Number(kolicina.toFixed(2)),
      JedinicnaCijena: Number(cijena.toFixed(2)),
      PopustTip: lineDiscount.PopustTip,
      PopustVrijednost: lineDiscount.PopustVrijednost,
      PopustIznos: lineDiscount.PopustIznos,
    };
  });

  if (totalCents > toCents(MAX_AMOUNT)) {
    throw new Error("AMOUNT_TOO_LARGE");
  }

  return {
    items: normalizedItems,
    ukupanIznos: fromCents(totalCents),
  };
};

const enrichRacun = (racun) => {
  const ukupanIznos = Number(racun.UkupanIznos ?? 0);
  const medjuzbir = Number(racun.Medjuzbir ?? ukupanIznos);
  const popustIznos = Number(racun.PopustIznos ?? 0);
  const placanja = Array.isArray(racun.Placanja) ? racun.Placanja : [];

  const paidCents = placanja.reduce((sum, p) => sum + toCents(p.Iznos), 0);
  const totalCents = toCents(ukupanIznos);
  const remainingCents =
    racun.Status === RACUN_STATUS.PONISTEN
      ? 0
      : Math.max(0, totalCents - paidCents);

  return {
    ...racun,
    Medjuzbir: fromCents(toCents(medjuzbir)),
    PopustTip: racun.PopustTip ?? null,
    PopustVrijednost: Number(racun.PopustVrijednost ?? 0),
    PopustIznos: fromCents(toCents(popustIznos)),
    UkupanIznos: fromCents(totalCents),
    UkupnoPlaceno: fromCents(paidCents),
    PreostaliIznos: fromCents(remainingCents),
  };
};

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

  const filter = {};
  const fromDate = from ? parseDateOnly(from) : null;
  const toDate = to ? parseDateOnly(to) : null;

  if (fromDate && toDate && fromDate > toDate) {
    throw new Error("INVALID_DATE_RANGE");
  }

  if (fromDate) {
    filter.gte = fromDate;
  }
  if (toDate) {
    const end = new Date(toDate.getTime());
    end.setUTCHours(23, 59, 59, 999);
    filter.lte = end;
  }
  return filter;
};

const generateNextBrojRacuna = async (tx, datumIzdavanja) => {
  const year = datumIzdavanja.getUTCFullYear();
  const prefix = `DC-${year}-`;

  const last = await tx.racuni.findFirst({
    where: {
      BrojRacuna: {
        startsWith: prefix,
      },
    },
    orderBy: {
      RacunID: "desc",
    },
    select: {
      BrojRacuna: true,
    },
  });

  let nextSeq = 1;
  if (last?.BrojRacuna) {
    const suffix = last.BrojRacuna.slice(prefix.length);
    const parsedSeq = Number.parseInt(suffix, 10);
    if (Number.isFinite(parsedSeq) && parsedSeq >= 1) {
      nextSeq = parsedSeq + 1;
    }
  }

  return `${prefix}${String(nextSeq).padStart(3, "0")}`;
};

export const createFinansijeService = (db = prisma) => {
  const getSummary = async ({ from, to } = {}) => {
    const dateFilter = buildDateFilter(from, to);
    const where = dateFilter ? { DatumIzdavanja: dateFilter } : {};

    const racuni = await db.racuni.findMany({
      where,
      select: {
        RacunID: true,
        UkupanIznos: true,
        Status: true,
        Placanja: {
          select: {
            Iznos: true,
            NacinPlacanja: true,
          },
        },
      },
    });

    let billedCents = 0;
    let collectedCents = 0;
    let outstandingCents = 0;

    const statusCounts = {
      [RACUN_STATUS.NEPLACEN]: 0,
      [RACUN_STATUS.DJELIMICNO_PLACEN]: 0,
      [RACUN_STATUS.PLACEN]: 0,
      [RACUN_STATUS.PONISTEN]: 0,
    };

    const methodCents = {
      Gotovina: 0,
      Kartica: 0,
      "Bankovni transfer": 0,
    };

    for (const racun of racuni) {
      if (statusCounts[racun.Status] !== undefined) {
        statusCounts[racun.Status] += 1;
      }

      if (racun.Status === RACUN_STATUS.PONISTEN) {
        continue;
      }

      const total = toCents(racun.UkupanIznos);
      billedCents += total;

      let racunPaid = 0;
      for (const p of racun.Placanja || []) {
        const pCents = toCents(p.Iznos);
        racunPaid += pCents;
        if (methodCents[p.NacinPlacanja] !== undefined) {
          methodCents[p.NacinPlacanja] += pCents;
        }
      }

      collectedCents += racunPaid;
      outstandingCents += Math.max(0, total - racunPaid);
    }

    return {
      ukupnoFakturisano: fromCents(billedCents),
      ukupnoNaplaceno: fromCents(collectedCents),
      potrazivanja: fromCents(outstandingCents),
      brojRacuna: racuni.length,
      statusi: statusCounts,
      poNacinuPlacanja: {
        Gotovina: fromCents(methodCents.Gotovina),
        Kartica: fromCents(methodCents.Kartica),
        "Bankovni transfer": fromCents(methodCents["Bankovni transfer"]),
      },
    };
  };

  const getAllRacuni = async ({
    page = 1,
    limit = 10,
    search = "",
    status,
    pacijentId,
    from,
    to,
    sortBy = "datum",
    sortOrder = "desc",
  } = {}) => {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (safePage - 1) * safeLimit;
    const trimmedSearch = typeof search === "string" ? search.trim() : "";

    const where = {};

    if (status && VALID_RACUN_STATUSES.includes(status)) {
      where.Status = status;
    }

    if (pacijentId) {
      where.PacijentID = Number(pacijentId);
    }

    const dateFilter = buildDateFilter(from, to);
    if (dateFilter) {
      where.DatumIzdavanja = dateFilter;
    }

    if (trimmedSearch) {
      where.OR = [
        { BrojRacuna: { contains: trimmedSearch } },
        { Pacijenti: { Ime: { contains: trimmedSearch } } },
        { Pacijenti: { Prezime: { contains: trimmedSearch } } },
      ];
    }

    const orderDir = sortOrder === "asc" ? "asc" : "desc";
    const orderMap = {
      datum: { DatumIzdavanja: orderDir },
      iznos: { UkupanIznos: orderDir },
      broj: { BrojRacuna: orderDir },
      status: { Status: orderDir },
    };
    const orderBy = orderMap[sortBy] || { RacunID: orderDir };

    const [total, rows] = await Promise.all([
      db.racuni.count({ where }),
      db.racuni.findMany({
        where,
        skip,
        take: safeLimit,
        orderBy,
        include: {
          Pacijenti: {
            select: {
              PacijentID: true,
              Ime: true,
              Prezime: true,
              Telefon: true,
            },
          },
          Placanja: {
            select: {
              PlacanjeID: true,
              Iznos: true,
              DatumPlacanja: true,
              NacinPlacanja: true,
              Referenca: true,
            },
            orderBy: { DatumPlacanja: "desc" },
          },
          _count: {
            select: {
              StavkeRacuna: true,
            },
          },
        },
      }),
    ]);

    return {
      data: rows.map(enrichRacun),
      pagination: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / safeLimit),
      },
    };
  };

  const getRacunById = async (id) => {
    const racun = await db.racuni.findUnique({
      where: { RacunID: Number(id) },
      include: {
        Pacijenti: {
          select: {
            PacijentID: true,
            Ime: true,
            Prezime: true,
            Telefon: true,
            Email: true,
            Adresa: true,
          },
        },
        Termini: {
          select: {
            TerminID: true,
            Pocetak: true,
            Status: true,
          },
        },
        StavkeRacuna: {
          include: {
            Usluge: {
              select: {
                UslugaID: true,
                Naziv: true,
              },
            },
          },
          orderBy: { StavkaID: "asc" },
        },
        Placanja: {
          orderBy: { DatumPlacanja: "desc" },
        },
      },
    });

    if (!racun) {
      throw new Error("RACUN_NOT_FOUND");
    }

    return enrichRacun(racun);
  };

  const createRacun = async (data) => {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("INVALID_DATA");
    }

    const pacijentId = Number(data.PacijentID);
    if (!Number.isSafeInteger(pacijentId) || pacijentId <= 0) {
      throw new Error("INVALID_PACIJENT");
    }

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

    const pregledId =
      data.PregledID !== undefined &&
      data.PregledID !== null &&
      data.PregledID !== ""
        ? Number(data.PregledID)
        : null;

    if (
      pregledId !== null &&
      (!Number.isSafeInteger(pregledId) || pregledId <= 0)
    ) {
      throw new Error("INVALID_PREGLED");
    }

    const datumIzdavanja = parseDateOnly(data.DatumIzdavanja, new Date());
    const rokPlacanja = data.RokPlacanja
      ? parseDateOnly(data.RokPlacanja)
      : null;

    if (rokPlacanja && rokPlacanja < datumIzdavanja) {
      throw new Error("INVALID_ROK_PLACANJA");
    }

    const napomena =
      typeof data.Napomena === "string" && data.Napomena.trim()
        ? data.Napomena.trim().slice(0, 300)
        : null;

    const { items, ukupanIznos: medjuzbir } = calculateLineItems(data.Stavke);
    const medjuzbirCents = toCents(medjuzbir);
    const invoiceDiscount = calculateDiscountCents(
      medjuzbirCents,
      data.PopustTip,
      data.PopustVrijednost,
    );
    const ukupanIznos = fromCents(
      medjuzbirCents - invoiceDiscount.discountCents,
    );

    let initialPayment = null;
    if (data.PocetnoPlacanje) {
      const pIznos = Number(data.PocetnoPlacanje.Iznos);
      const pNacin = data.PocetnoPlacanje.NacinPlacanja;
      if (!Number.isFinite(pIznos) || pIznos <= 0) {
        throw new Error("INVALID_PAYMENT_AMOUNT");
      }
      if (!NACIN_PLACANJA.includes(pNacin)) {
        throw new Error("INVALID_PAYMENT_METHOD");
      }
      if (toCents(pIznos) > toCents(ukupanIznos)) {
        throw new Error("OVERPAYMENT");
      }
      initialPayment = {
        DatumPlacanja: parseDateOnly(
          data.PocetnoPlacanje.DatumPlacanja,
          new Date(),
        ),
        Iznos: Number(pIznos.toFixed(2)),
        NacinPlacanja: pNacin,
        Referenca:
          typeof data.PocetnoPlacanje.Referenca === "string" &&
          data.PocetnoPlacanje.Referenca.trim()
            ? data.PocetnoPlacanje.Referenca.trim().slice(0, 80)
            : null,
      };
    }

    const pacijent = await db.pacijenti.findUnique({
      where: { PacijentID: pacijentId },
      select: { PacijentID: true },
    });
    if (!pacijent) {
      throw new Error("PACIJENT_NOT_FOUND");
    }

    if (terminId !== null) {
      const termin = await db.termini.findUnique({
        where: { TerminID: terminId },
        select: { TerminID: true },
      });
      if (!termin) {
        throw new Error("TERMIN_NOT_FOUND");
      }
    }

    if (pregledId !== null && db.pregledi) {
      const pregled = await db.pregledi.findUnique({
        where: { PregledID: pregledId },
        select: { PregledID: true },
      });
      if (!pregled) {
        throw new Error("PREGLED_NOT_FOUND");
      }
    }

    const tretmanIds = [
      ...new Set(
        items.map((i) => i.TretmanID).filter((id) => id !== undefined && id !== null),
      ),
    ];
    if (tretmanIds.length > 0 && db.stavkeRacuna) {
      const alreadyBilled = await db.stavkeRacuna.findFirst({
        where: {
          TretmanID: { in: tretmanIds },
          Racuni: {
            Status: { not: RACUN_STATUS.PONISTEN },
          },
        },
        select: { StavkaID: true },
      });
      if (alreadyBilled) {
        throw new Error("TRETMAN_ALREADY_BILLED");
      }
    }

    const uslugaIds = [
      ...new Set(items.map((i) => i.UslugaID).filter((id) => id !== null)),
    ];
    if (uslugaIds.length > 0) {
      const existingUsluge = await db.usluge.findMany({
        where: { UslugaID: { in: uslugaIds } },
        select: { UslugaID: true },
      });
      if (existingUsluge.length !== uslugaIds.length) {
        throw new Error("USLUGA_NOT_FOUND");
      }
    }

    const initialStatus = calculateInvoiceStatus(
      ukupanIznos,
      initialPayment ? initialPayment.Iznos : 0,
      RACUN_STATUS.NEPLACEN,
    );

    const created = await db.$transaction(async (tx) => {
      let brojRacuna =
        typeof data.BrojRacuna === "string" && data.BrojRacuna.trim()
          ? data.BrojRacuna.trim().slice(0, 30)
          : await generateNextBrojRacuna(tx, datumIzdavanja);

      const existingBroj = await tx.racuni.findUnique({
        where: { BrojRacuna: brojRacuna },
        select: { RacunID: true },
      });
      if (existingBroj) {
        throw new Error("DUPLICATE_BROJ_RACUNA");
      }

      const racun = await tx.racuni.create({
        data: {
          PacijentID: pacijentId,
          TerminID: terminId,
          PregledID: pregledId,
          BrojRacuna: brojRacuna,
          DatumIzdavanja: datumIzdavanja,
          RokPlacanja: rokPlacanja,
          Medjuzbir: medjuzbir,
          PopustTip: invoiceDiscount.PopustTip,
          PopustVrijednost: invoiceDiscount.PopustVrijednost,
          PopustIznos: invoiceDiscount.PopustIznos,
          UkupanIznos: ukupanIznos,
          Status: initialStatus,
          Napomena: napomena,
          // Never include computed column `Iznos` on StavkeRacuna
          StavkeRacuna: {
            create: items,
          },
          ...(initialPayment
            ? {
                Placanja: {
                  create: initialPayment,
                },
              }
            : {}),
        },
        include: {
          Pacijenti: {
            select: {
              PacijentID: true,
              Ime: true,
              Prezime: true,
              Telefon: true,
            },
          },
          StavkeRacuna: true,
          Placanja: true,
        },
      });

      return racun;
    });

    return enrichRacun(created);
  };

  const addPlacanje = async (racunId, data) => {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("INVALID_DATA");
    }

    const iznos = Number(data.Iznos);
    if (!Number.isFinite(iznos) || iznos <= 0 || iznos > MAX_AMOUNT) {
      throw new Error("INVALID_PAYMENT_AMOUNT");
    }

    const nacinPlacanja = data.NacinPlacanja;
    if (!NACIN_PLACANJA.includes(nacinPlacanja)) {
      throw new Error("INVALID_PAYMENT_METHOD");
    }

    const datumPlacanja = parseDateOnly(data.DatumPlacanja, new Date());
    const referenca =
      typeof data.Referenca === "string" && data.Referenca.trim()
        ? data.Referenca.trim().slice(0, 80)
        : null;

    const updated = await db.$transaction(async (tx) => {
      const racun = await tx.racuni.findUnique({
        where: { RacunID: Number(racunId) },
        include: {
          Placanja: {
            select: { Iznos: true },
          },
        },
      });

      if (!racun) {
        throw new Error("RACUN_NOT_FOUND");
      }

      if (racun.Status === RACUN_STATUS.PONISTEN) {
        throw new Error("RACUN_CANCELLED");
      }

      if (racun.Status === RACUN_STATUS.PLACEN) {
        throw new Error("RACUN_ALREADY_PAID");
      }

      const existingPaidCents = racun.Placanja.reduce(
        (sum, p) => sum + toCents(p.Iznos),
        0,
      );
      const newPaymentCents = toCents(iznos);
      const totalCents = toCents(racun.UkupanIznos);

      if (existingPaidCents + newPaymentCents > totalCents) {
        throw new Error("OVERPAYMENT");
      }

      const newStatus = calculateInvoiceStatus(
        fromCents(totalCents),
        fromCents(existingPaidCents + newPaymentCents),
        racun.Status,
      );

      await tx.placanja.create({
        data: {
          RacunID: racun.RacunID,
          DatumPlacanja: datumPlacanja,
          Iznos: fromCents(newPaymentCents),
          NacinPlacanja: nacinPlacanja,
          Referenca: referenca,
        },
      });

      return tx.racuni.update({
        where: { RacunID: racun.RacunID },
        data: { Status: newStatus },
        include: {
          Pacijenti: {
            select: {
              PacijentID: true,
              Ime: true,
              Prezime: true,
              Telefon: true,
            },
          },
          StavkeRacuna: true,
          Placanja: {
            orderBy: { DatumPlacanja: "desc" },
          },
        },
      });
    });

    return enrichRacun(updated);
  };

  const cancelRacun = async (racunId, napomena) => {
    const updated = await db.$transaction(async (tx) => {
      const racun = await tx.racuni.findUnique({
        where: { RacunID: Number(racunId) },
        include: {
          Placanja: {
            select: { PlacanjeID: true },
          },
        },
      });

      if (!racun) {
        throw new Error("RACUN_NOT_FOUND");
      }

      if (racun.Status === RACUN_STATUS.PONISTEN) {
        throw new Error("RACUN_ALREADY_CANCELLED");
      }

      if (racun.Placanja.length > 0) {
        throw new Error("CANNOT_CANCEL_WITH_PAYMENTS");
      }

      const nextNapomena =
        typeof napomena === "string" && napomena.trim()
          ? napomena.trim().slice(0, 300)
          : racun.Napomena;

      return tx.racuni.update({
        where: { RacunID: racun.RacunID },
        data: {
          Status: RACUN_STATUS.PONISTEN,
          Napomena: nextNapomena,
        },
        include: {
          Pacijenti: {
            select: {
              PacijentID: true,
              Ime: true,
              Prezime: true,
              Telefon: true,
            },
          },
          StavkeRacuna: true,
          Placanja: true,
        },
      });
    });

    return enrichRacun(updated);
  };

  const getLookupData = async () => {
    const [pacijenti, usluge] = await Promise.all([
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
      db.usluge.findMany({
        where: { Aktivna: true },
        orderBy: { Naziv: "asc" },
        select: {
          UslugaID: true,
          Naziv: true,
          Cijena: true,
        },
      }),
    ]);

    return {
      pacijenti,
      usluge: usluge.map((u) => ({
        ...u,
        Cijena: Number(u.Cijena),
      })),
    };
  };

  const createRacunFromPregled = async (pregledId, data = {}) => {
    const pregled = await db.pregledi.findUnique({
      where: { PregledID: Number(pregledId) },
      include: {
        Termini: {
          include: {
            Usluge: {
              select: { UslugaID: true, Naziv: true, Cijena: true },
            },
          },
        },
        Tretmani: {
          include: {
            Usluge: {
              select: { UslugaID: true, Naziv: true },
            },
          },
          orderBy: { TretmanID: "asc" },
        },
        Racuni: {
          where: { Status: { not: RACUN_STATUS.PONISTEN } },
          include: {
            StavkeRacuna: {
              select: { TretmanID: true },
            },
          },
        },
      },
    });

    if (!pregled) {
      throw new Error("PREGLED_NOT_FOUND");
    }

    if (pregled.Status === "Storniran") {
      throw new Error("PREGLED_CANCELLED");
    }

    const billedTretmanIds = new Set();
    for (const r of pregled.Racuni || []) {
      for (const s of r.StavkeRacuna || []) {
        if (s.TretmanID) billedTretmanIds.add(s.TretmanID);
      }
    }

    const unbilledTretmani = (pregled.Tretmani || []).filter(
      (t) => t.Status !== "Otkazan" && !billedTretmanIds.has(t.TretmanID),
    );

    const itemDiscountMap = new Map();
    if (Array.isArray(data.StavkePopusti)) {
      for (const p of data.StavkePopusti) {
        if (p?.TretmanID) {
          itemDiscountMap.set(Number(p.TretmanID), p);
        }
      }
    }

    let stavke = [];
    if (unbilledTretmani.length > 0) {
      stavke = unbilledTretmani.map((t) => {
        const d = itemDiscountMap.get(t.TretmanID);
        const naziv = t.Usluge?.Naziv || "Stomatološki tretman";
        const opis = t.ZubOznaka ? `${naziv} (Zub ${t.ZubOznaka})` : naziv;
        return {
          UslugaID: t.UslugaID,
          TretmanID: t.TretmanID,
          Opis: opis.slice(0, 180),
          Kolicina: 1,
          JedinicnaCijena: Number(t.Cijena),
          PopustTip: d?.PopustTip ?? null,
          PopustVrijednost: d?.PopustVrijednost ?? 0,
        };
      });
    } else if (
      (pregled.Racuni || []).length === 0 &&
      pregled.Termini?.Usluge
    ) {
      stavke = [
        {
          UslugaID: pregled.Termini.Usluge.UslugaID,
          Opis: pregled.Termini.Usluge.Naziv.slice(0, 180),
          Kolicina: 1,
          JedinicnaCijena: Number(pregled.Termini.Usluge.Cijena),
        },
      ];
    } else {
      throw new Error("NO_UNBILLED_ITEMS");
    }

    return createRacun({
      PacijentID: pregled.PacijentID,
      TerminID: pregled.TerminID,
      PregledID: pregled.PregledID,
      DatumIzdavanja: data.DatumIzdavanja || new Date(),
      RokPlacanja: data.RokPlacanja || null,
      Napomena: data.Napomena || null,
      PopustTip: data.PopustTip ?? null,
      PopustVrijednost: data.PopustVrijednost ?? 0,
      PocetnoPlacanje: data.PocetnoPlacanje || null,
      Stavke: stavke,
    });
  };

  return {
    getSummary,
    getAllRacuni,
    getRacunById,
    createRacun,
    createRacunFromPregled,
    addPlacanje,
    cancelRacun,
    getLookupData,
  };
};

export default createFinansijeService();
