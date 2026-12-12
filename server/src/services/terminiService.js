import prisma from "../config/prisma.js";

const TERMINI_INCLUDE = {
  Pacijenti: true,
  Zaposlenici: true,
  Usluge: true,
};

const terminiService = {
async getFormOptions() {
  const [zaposlenici, usluge] = await Promise.all([
    prisma.zaposlenici.findMany({
      where: { Aktivan: true,
        Pozicija:{
            notIn:[ "Medicinska sestra", "Recepcionar"]  
        },
       },
      select: {
        ZaposlenikID: true,
        Ime: true,
        Prezime: true,
        Pozicija: true,
      },
      orderBy: [
        { Prezime: "asc" },
        { Ime: "asc" },
      ],
    }),

    prisma.usluge.findMany({
      where: { Aktivna: true },
      select: {
        UslugaID: true,
        Naziv: true,
        TrajanjeMinuta: true,
        Cijena: true,
      },
      orderBy: { Naziv: "asc" },
    }),
  ]);

  return {
    zaposlenici,
    usluge,
  };
},
    async getAll({
    page = 1,
    limit = 10,
    search,
    datum,
    status,
    pacijentId,
    zaposlenikId,
    sortBy = "datum",
    sortOrder = "desc",
  }) {
    const skip = (page - 1) * limit;

    const where = {
      ...(status ? { Status: status } : {}),
      ...(pacijentId ? { PacijentID: pacijentId } : {}),
      ...(zaposlenikId ? { ZaposlenikID: zaposlenikId } : {}),
      ...(datum
        ? {
            Pocetak: {
              gte: new Date(`${datum}T00:00:00.000Z`),
              lt: new Date(
                new Date(`${datum}T00:00:00.000Z`).getTime() + 86400000,
              ),
            },
          }
        : {}),
      ...(search
        ? {
            Pacijenti: {
              OR: [
                { Ime: { contains: search } },
                { Prezime: { contains: search } },
              ],
            },
          }
        : {}),
      ...(search
        ? {
            Pacijenti: {
              is: {
                OR: [
                  { Ime: { contains: search } },
                  { Prezime: { contains: search } },
                ],
              },
            },
          }
        : {}),
    };
    const allowedSortFields = [
      "datum",
      "pacijent",
      "zaposlenik",
      "usluga",
      "status",
    ];

    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : "datum";

    const safeSortOrder = sortOrder === "asc" ? "asc" : "desc";

    const sortOptions = {
      datum: [{ Pocetak: safeSortOrder }, { TerminID: "asc" }],
      pacijent: [
        { Pacijenti: { Prezime: safeSortOrder } },
        { Pacijenti: { Ime: safeSortOrder } },
        { Pocetak: "desc" },
      ],
      zaposlenik: [
        { Zaposlenici: { Prezime: safeSortOrder } },
        { Zaposlenici: { Ime: safeSortOrder } },
        { Pocetak: "desc" },
      ],
      usluga: [{ Usluge: { Naziv: safeSortOrder } }, { Pocetak: "desc" }],
      status: [{ Status: safeSortOrder }, { Pocetak: "desc" }],
    };

    const orderBy = sortOptions[safeSortBy];

    const [termini, total] = await Promise.all([
      prisma.termini.findMany({
        where,
        include: TERMINI_INCLUDE,
        skip,
        take: limit,
        orderBy,
      }),
      prisma.termini.count({ where }),
    ]);

    return {
      data: termini,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  async getById(id) {
    return prisma.termini.findUnique({
      where: { TerminID: id },
      include: TERMINI_INCLUDE,
    });
  },

  async checkReferences({ PacijentID, ZaposlenikID, UslugaID }) {
  const [pacijent, zaposlenik, usluga] = await Promise.all([
    prisma.pacijenti.findUnique({
      where: { PacijentID },
      select: { PacijentID: true },
    }),

    prisma.zaposlenici.findUnique({
      where: { ZaposlenikID },
      select: {
        ZaposlenikID: true,
        Pozicija: true,
        Aktivan: true,
      },
    }),

    prisma.usluge.findUnique({
      where: { UslugaID },
      select: { UslugaID: true },
    }),
  ]);

  if (!pacijent) {
    const error = new Error("Odabrani pacijent ne postoji.");
    error.code = "PACIJENT_NOT_FOUND";
    throw error;
  }

  if (!zaposlenik) {
    const error = new Error("Odabrani liječnik ne postoji.");
    error.code = "ZAPOSLENIK_NOT_FOUND";
    throw error;
  }

  if (
    !zaposlenik.Aktivan ||
    ["Medicinska sestra", "Recepcionar"].includes(zaposlenik.Pozicija)
  ) {
    const error = new Error(
      "Odabrani zaposlenik ne može biti zadužen za termin. Odaberi aktivnog liječnika."
    );
    error.code = "ZAPOSLENIK_NOT_ALLOWED";
    throw error;
  }

  if (!usluga) {
    const error = new Error("Odabrana usluga ne postoji.");
    error.code = "USLUGA_NOT_FOUND";
    throw error;
  }
},

  async checkOverlap({ Pocetak, Kraj, PacijentID, ZaposlenikID, excludeId }) {
    const where = {
      TerminID: excludeId ? { not: excludeId } : undefined,
      Status: { not: "Otkazan" },
      Pocetak: { lt: Kraj },
      Kraj: { gt: Pocetak },
      OR: [{ PacijentID }, { ZaposlenikID }],
    };

    const existing = await prisma.termini.findFirst({
      where,
      select: {
        TerminID: true,
        PacijentID: true,
        ZaposlenikID: true,
        Pocetak: true,
        Kraj: true,
      },
    });

    if (existing) {
      if (existing.ZaposlenikID === ZaposlenikID) {
        throw new Error("EMPLOYEE_OVERLAP");
      }

      if (existing.PacijentID === PacijentID) {
        throw new Error("PATIENT_OVERLAP");
      }
    }
  },

  async create(data) {
    await this.checkReferences(data);

    await this.checkOverlap(data);

    return prisma.termini.create({
      data: {
        PacijentID: data.PacijentID,
        ZaposlenikID: data.ZaposlenikID,
        UslugaID: data.UslugaID,
        Pocetak: data.Pocetak,
        Kraj: data.Kraj,
        Status: data.Status || "Zakazan",
        RazlogPosjete: data.RazlogPosjete?.trim() || null,
        Napomena: data.Napomena?.trim() || null,
      },
      include: TERMINI_INCLUDE,
    });
  },

  async update(id, data) {
    const existing = await prisma.termini.findUnique({
      where: { TerminID: id },
    });

    if (!existing) {
      throw new Error("TERMIN_NOT_FOUND");
    }

    const updated = {
      PacijentID: data.PacijentID ?? existing.PacijentID,
      ZaposlenikID: data.ZaposlenikID ?? existing.ZaposlenikID,
      UslugaID: data.UslugaID ?? existing.UslugaID,
      Pocetak: data.Pocetak ?? existing.Pocetak,
      Kraj: data.Kraj ?? existing.Kraj,
      Status: data.Status ?? existing.Status,
    };

    await this.checkReferences(updated);

    if (updated.Status !== "Otkazan") {
      await this.checkOverlap({
        ...updated,
        excludeId: id,
      });
    }

    const updateData = {};

    for (const field of [
      "PacijentID",
      "ZaposlenikID",
      "UslugaID",
      "Pocetak",
      "Kraj",
      "Status",
    ]) {
      if (data[field] !== undefined) {
        updateData[field] = data[field];
      }
    }

    if (data.RazlogPosjete !== undefined) {
      updateData.RazlogPosjete = data.RazlogPosjete?.trim() || null;
    }

    if (data.Napomena !== undefined) {
      updateData.Napomena = data.Napomena?.trim() || null;
    }

    return prisma.termini.update({
      where: { TerminID: id },
      data: updateData,
      include: TERMINI_INCLUDE,
    });
  },

  async updateStatus(id, status) {
    return prisma.termini.update({
      where: { TerminID: id },
      data: { Status: status },
      include: TERMINI_INCLUDE,
    });
  },

  async cancel(id) {
    return this.updateStatus(id, "Otkazan");
  },
};

export default terminiService;
