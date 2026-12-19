
import prisma from "../config/prisma.js";

const inventureService = {
  async create(data, korisnikId) {
    const {
      tip,
      kategorijeId = [],
      artikliId = [],
      napomena,
    } = data;

    if (!["Kompletna", "Djelimična"].includes(tip)) {
      throw new Error("INVALID_TIP_INVENTURE");
    }

    if (
      !Array.isArray(kategorijeId) ||
      !Array.isArray(artikliId) ||
      !Number.isSafeInteger(Number(korisnikId)) ||
      Number(korisnikId) <= 0
    ) {
      throw new Error("INVALID_DATA");
    }

    const kategorije = [...new Set(kategorijeId.map(Number))];
    const artikliOdabrani = [...new Set(artikliId.map(Number))];

    if (
      kategorije.some((id) => !Number.isSafeInteger(id) || id <= 0) ||
      artikliOdabrani.some((id) => !Number.isSafeInteger(id) || id <= 0)
    ) {
      throw new Error("INVALID_DATA");
    }

    if (
      tip === "Djelimična" &&
      kategorije.length === 0 &&
      artikliOdabrani.length === 0
    ) {
      throw new Error("EMPTY_SELECTION");
    }

    if (
      napomena !== undefined &&
      napomena !== null &&
      (typeof napomena !== "string" || napomena.trim().length > 500)
    ) {
      throw new Error("INVALID_DATA");
    }

    return prisma.$transaction(async (tx) => {
      const where = {
        Aktivan: true,
      };

      if (tip === "Djelimična") {
        where.OR = [
          ...(kategorije.length
            ? [{ KategorijaID: { in: kategorije } }]
            : []),
          ...(artikliOdabrani.length
            ? [{ ArtikalID: { in: artikliOdabrani } }]
            : []),
        ];
      }

      const artikli = await tx.zalihe.findMany({
        where,
        select: {
          ArtikalID: true,
          Naziv: true,
          JedinicaMjere: true,
          Kolicina: true,
        },
        orderBy: {
          Naziv: "asc",
        },
      });

      if (artikli.length === 0) {
        throw new Error("NO_ARTICLES_FOUND");
      }

      // Provjera da li su svi pojedinačno odabrani artikli aktivni.
      if (artikliOdabrani.length > 0) {
        const pronadjeniIds = new Set(
          artikli.map((artikal) => artikal.ArtikalID),
        );

        const nedostajuci = artikliOdabrani.some(
          (id) => !pronadjeniIds.has(id),
        );

        if (nedostajuci) {
          throw new Error("INVALID_ARTICLE_SELECTION");
        }
      }

      const sada = new Date();

      const brojInventure = `INV-${sada.getFullYear()}${String(
        sada.getMonth() + 1,
      ).padStart(2, "0")}-${Date.now()}`;

      const inventura = await tx.inventure.create({
        data: {
          BrojInventure: brojInventure,
          KorisnikID: Number(korisnikId),
          Status: "Nacrt",
          Napomena: napomena?.trim() || null,
          Stavke: {
            create: artikli.map((artikal) => ({
              ArtikalID: artikal.ArtikalID,
              NazivArtikla: artikal.Naziv,
              JedinicaMjere: artikal.JedinicaMjere,
              SistemskaKolicina: artikal.Kolicina,
            })),
          },
        },
        include: {
          Stavke: true,
        },
      });

      return inventura;
    });
  },

  // Dohvat svih inventura.
  async getAll(filters = {}) {
    const { status, datumOd, datumDo, pretraga } = filters;

    const where = {
      ...(status ? { Status: status } : {}),
      ...(pretraga
        ? {
            BrojInventure: {
              contains: pretraga,
            },
          }
        : {}),
      ...(datumOd || datumDo
        ? {
            Datum: {
              ...(datumOd ? { gte: new Date(`${datumOd}T00:00:00`) } : {}),
              ...(datumDo
                ? { lte: new Date(`${datumDo}T23:59:59.999`) }
                : {}),
            },
          }
        : {}),
    };

    const inventure = await prisma.inventure.findMany({
      where,
      include: {
        Korisnici: {
          select: {
            KorisnikID: true,
            Ime: true,
            Prezime: true,
          },
        },
        _count: {
          select: {
            Stavke: true,
          },
        },
      },
      orderBy: {
        DatumKreiranja: "desc",
      },
    });

    return inventure.map((inventura) => ({
      ...inventura,
      BrojStavki: inventura._count.Stavke,
      _count: undefined,
    }));
  },

  // Dohvat detalja jedne inventure.
  async getById(inventuraId) {
    const inventura = await prisma.inventure.findUnique({
      where: {
        InventuraID: inventuraId,
      },
      include: {
        Korisnici: {
          select: {
            KorisnikID: true,
            Ime: true,
            Prezime: true,
          },
        },
        Stavke: {
          include: {
            Zalihe: {
              select: {
                ArtikalID: true,
                Kategorija: true,
                KategorijaID: true,
                Aktivan: true,
              },
            },
          },
          orderBy: {
            NazivArtikla: "asc",
          },
        },
      },
    });

    if (!inventura) {
      throw new Error("INVENTURA_NOT_FOUND");
    }

    return inventura;
  },

};

export default inventureService;
