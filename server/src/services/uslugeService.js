
import prisma from "../config/prisma.js";

const MAX_CIJENA = 99999999.99;
const MAX_TRAJANJE = 32767;

const normalizeData = (data) => ({
  ...(data.Naziv !== undefined
    ? { Naziv: data.Naziv.trim() }
    : {}),
  ...(data.Opis !== undefined
    ? { Opis: data.Opis?.trim() || null }
    : {}),
  ...(data.TrajanjeMinuta !== undefined
    ? { TrajanjeMinuta: Number(data.TrajanjeMinuta) }
    : {}),
  ...(data.Cijena !== undefined
    ? { Cijena: Number(data.Cijena) }
    : {}),
});

const validateData = (data, partial = false) => {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("INVALID_DATA");
  }

  if (!partial) {
    for (const field of ["Naziv", "TrajanjeMinuta", "Cijena"]) {
      if (
        data[field] === undefined ||
        data[field] === null ||
        data[field] === ""
      ) {
        throw new Error(`REQUIRED_${field}`);
      }
    }
  }

  if (data.Naziv !== undefined) {
    if (
      typeof data.Naziv !== "string" ||
      !data.Naziv.trim() ||
      data.Naziv.trim().length > 120
    ) {
      throw new Error("INVALID_NAZIV");
    }
  }

  if (data.Opis !== undefined && data.Opis !== null) {
    if (
      typeof data.Opis !== "string" ||
      data.Opis.trim().length > 300
    ) {
      throw new Error("INVALID_OPIS");
    }
  }

  if (data.TrajanjeMinuta !== undefined) {
    const trajanje = Number(data.TrajanjeMinuta);

    if (
      !Number.isInteger(trajanje) ||
      trajanje < 1 ||
      trajanje > MAX_TRAJANJE
    ) {
      throw new Error("INVALID_TRAJANJE");
    }
  }

  if (data.Cijena !== undefined) {
    const cijenaString = String(data.Cijena).trim();
    const cijena = Number(cijenaString);

    if (
      !/^\d{1,8}(\.\d{1,2})?$/.test(cijenaString) ||
      !Number.isFinite(cijena) ||
      cijena < 0 ||
      cijena > MAX_CIJENA
    ) {
      throw new Error("INVALID_CIJENA");
    }
  }
};

const uslugeService = {
  async getAll({
    page = 1,
    limit = 10,
    search = "",
    aktivne,
    sortBy = "naziv",
    sortOrder = "asc",
  }) {
    const skip = (page - 1) * limit;

    const where = {
      ...(aktivne !== undefined ? { Aktivna: aktivne } : {}),
      ...(search
        ? {
            Naziv: {
              contains: search,
            },
          }
        : {}),
    };

    const allowedSortFields = ["naziv", "cijena", "trajanje"];
    const safeSortBy = allowedSortFields.includes(sortBy)
      ? sortBy
      : "naziv";
    const safeSortOrder = sortOrder === "desc" ? "desc" : "asc";

    const sortOptions = {
      naziv: { Naziv: safeSortOrder },
      cijena: { Cijena: safeSortOrder },
      trajanje: { TrajanjeMinuta: safeSortOrder },
    };

    const [usluge, total] = await Promise.all([
      prisma.usluge.findMany({
        where,
        skip,
        take: limit,
        orderBy: sortOptions[safeSortBy],
        include: {
          _count: {
            select: {
              Termini: true,
              Tretmani: true,
              StavkeRacuna: true,
            },
          },
        },
      }),
      prisma.usluge.count({ where }),
    ]);

    return {
      data: usluge,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  async getById(id) {
    return prisma.usluge.findUnique({
      where: { UslugaID: id },
      include: {
        _count: {
          select: {
            Termini: true,
            Tretmani: true,
            StavkeRacuna: true,
          },
        },
      },
    });
  },

  async checkReferences(id) {
    const usluga = await prisma.usluge.findUnique({
      where: { UslugaID: id },
      select: {
        UslugaID: true,
        Naziv: true,
        Aktivna: true,
      },
    });

    if (!usluga) {
      throw new Error("USLUGA_NOT_FOUND");
    }

    return usluga;
  },

  async checkDuplicateName(naziv, excludeId) {
    const normalizedName = naziv.trim();

    const existing = await prisma.usluge.findFirst({
      where: {
        Naziv: {
          equals: normalizedName,
        },
        ...(excludeId
          ? {
              UslugaID: {
                not: excludeId,
              },
            }
          : {}),
      },
      select: {
        UslugaID: true,
      },
    });

    if (existing) {
      throw new Error("USLUGA_DUPLICATE");
    }
  },

  async create(data) {
    validateData(data);

    const normalizedData = normalizeData(data);

    await this.checkDuplicateName(normalizedData.Naziv);

    return prisma.usluge.create({
      data: {
        ...normalizedData,
        Aktivna: true,
      },
    });
  },

  async update(id, data) {
    await this.checkReferences(id);

    validateData(data, true);

    const normalizedData = normalizeData(data);

    if (Object.keys(normalizedData).length === 0) {
      throw new Error("EMPTY_UPDATE");
    }

    if (normalizedData.Naziv !== undefined) {
      await this.checkDuplicateName(normalizedData.Naziv, id);
    }

    return prisma.usluge.update({
      where: { UslugaID: id },
      data: normalizedData,
    });
  },

  async deactivate(id) {
    const existing = await this.checkReferences(id);

    // Ponovljena deaktivacija ne pravi nepotreban UPDATE.
    if (!existing.Aktivna) {
      return this.getById(id);
    }

    return prisma.usluge.update({
      where: { UslugaID: id },
      data: {
        Aktivna: false,
      },
      include: {
        _count: {
          select: {
            Termini: true,
            Tretmani: true,
            StavkeRacuna: true,
          },
        },
      },
    });
  },
};

export default uslugeService;
