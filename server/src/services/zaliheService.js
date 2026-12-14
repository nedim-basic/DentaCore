import prisma from "../config/prisma.js";

const izracunajStatusZalihe = (kolicina, minimum) => {
  if (kolicina === 0) {
    return "Nema zaliha";
  }

  if (kolicina < minimum) {
    return "Niska zaliha";
  }

  return "Dostupno";
};

const zaliheService = {
  async getOpcijeIzmjene() {
    const [kategorije, jediniceMjere, dobavljaci] = await Promise.all([
      prisma.kategorijeZaliha.findMany({
        where: { Aktivna: true },
        select: {
          KategorijaID: true,
          Naziv: true,
        },
        orderBy: { Naziv: "asc" },
      }),

      prisma.jediniceMjere.findMany({
        where: { Aktivna: true },
        select: {
          JedinicaMjereID: true,
          Naziv: true,
          Oznaka: true,
        },
        orderBy: { Naziv: "asc" },
      }),

      prisma.dobavljaci.findMany({
        select: {
          DobavljacID: true,
          Naziv: true,
        },
        orderBy: { Naziv: "asc" },
      }),
    ]);

    return {
      kategorije,
      jediniceMjere,
      dobavljaci,
    };
  },

  async getAll(filters = {}) {
    const artikli = await prisma.zalihe.findMany({
      where: {
        Aktivan: true,
        ...(filters.kategorijaId
          ? { KategorijaID: Number(filters.kategorijaId) }
          : {}),
      },
      orderBy: {
        Naziv: "asc",
      },
      select: {
        ArtikalID: true,
        Naziv: true,
        Kategorija: true,
        JedinicaMjere: true,
        Kolicina: true,
        MinimalnaKolicina: true,
        NabavnaCijena: true,
        Aktivan: true,
        KategorijeZaliha: {
          select: {
            KategorijaID: true,
            Naziv: true,
          },
        },
        JediniceMjere: {
          select: {
            JedinicaMjereID: true,
            Naziv: true,
            Oznaka: true,
          },
        },
      },
    });

    const rezultat = artikli.map((artikal) => {
      const kolicina = Number(artikal.Kolicina);
      const minimum = Number(artikal.MinimalnaKolicina);

      const status = izracunajStatusZalihe(kolicina, minimum);

      return {
        ...artikal,
        Kolicina: kolicina,
        MinimalnaKolicina: minimum,
        NabavnaCijena: Number(artikal.NabavnaCijena),
        StatusZalihe: status,
      };
    });

    if (filters.status) {
      return rezultat.filter(
        (artikal) => artikal.StatusZalihe === filters.status,
      );
    }

    return rezultat;
  },

  // Dohvat detalja jednog artikla.
  async getById(artikalId) {
    const artikal = await prisma.zalihe.findFirst({
      where: {
        ArtikalID: artikalId,
        Aktivan: true,
      },
      select: {
        ArtikalID: true,
        Naziv: true,
        Kategorija: true,
        KategorijaID: true,
        JedinicaMjere: true,
        JedinicaMjereID: true,
        DobavljacID: true,
        Kolicina: true,
        MinimalnaKolicina: true,
        NabavnaCijena: true,
        Aktivan: true,
        DatumDeaktiviranja: true,

        KategorijeZaliha: {
          select: {
            KategorijaID: true,
            Naziv: true,
          },
        },

        JediniceMjere: {
          select: {
            JedinicaMjereID: true,
            Naziv: true,
            Oznaka: true,
          },
        },

        Dobavljaci: {
          select: {
            DobavljacID: true,
            Naziv: true,
          },
        },

        Pakovanja: {
          orderBy: {
            Naziv: "asc",
          },
          select: {
            PakovanjeID: true,
            Naziv: true,
            FaktorKonverzije: true,
            Aktivno: true,
            ProizvodjacID: true,
            Proizvodjaci: {
              select: {
                ProizvodjacID: true,
                Naziv: true,
              },
            },
          },
        },
      },
    });

    if (!artikal) {
      throw new Error("ARTIKAL_NOT_FOUND");
    }

    const kolicina = Number(artikal.Kolicina);
    const minimum = Number(artikal.MinimalnaKolicina);

    const status = izracunajStatusZalihe(kolicina, minimum);

    return {
      ...artikal,
      Kolicina: kolicina,
      MinimalnaKolicina: minimum,
      NabavnaCijena: Number(artikal.NabavnaCijena),
      StatusZalihe: status,
    };
  },

  async getHistorija(artikalId) {
    const artikal = await prisma.zalihe.findFirst({
      where: {
        ArtikalID: artikalId,
        Aktivan: true,
      },
      select: {
        ArtikalID: true,
      },
    });

    if (!artikal) {
      throw new Error("ARTIKAL_NOT_FOUND");
    }

    const historija = await prisma.historijaZaliha.findMany({
      where: {
        OR: [
          { ArtikalID: artikalId },
          {
            PakovanjaZaliha: {
              ArtikalID: artikalId,
            },
          },
        ],
      },
      include: {
        Korisnici: {
          select: {
            KorisnikID: true,
            KorisnickoIme: true,
          },
        },
      },
      orderBy: {
        DatumIzmjene: "desc",
      },
    });

    return historija;
  },
  async getPakovanja(artikalId) {
    const artikal = await prisma.zalihe.findUnique({
      where: {
        ArtikalID: artikalId,
      },
      select: {
        ArtikalID: true,
        Aktivan: true,
      },
    });

    if (!artikal || !artikal.Aktivan) {
      throw new Error("ARTIKAL_NOT_FOUND");
    }

    return prisma.pakovanjaZaliha.findMany({
      where: {
        ArtikalID: artikalId,
      },
      orderBy: [
        {
          Aktivno: "desc",
        },
        {
          Naziv: "asc",
        },
      ],
      select: {
        PakovanjeID: true,
        ArtikalID: true,
        Naziv: true,
        FaktorKonverzije: true,
        Aktivno: true,
        DatumKreiranja: true,
        ProizvodjacID: true,
        Proizvodjaci: {
          select: {
            ProizvodjacID: true,
            Naziv: true,
          },
        },
      },
    });
  },

  // Dodavanje novog pakovanja.
  async createPakovanje(artikalId, data, korisnikId) {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("INVALID_DATA");
    }

    const allowedFields = ["Naziv", "FaktorKonverzije", "ProizvodjacID"];

    if (Object.keys(data).some((field) => !allowedFields.includes(field))) {
      throw new Error("INVALID_DATA");
    }

    if (
      typeof data.Naziv !== "string" ||
      !data.Naziv.trim() ||
      data.Naziv.trim().length > 80
    ) {
      throw new Error("INVALID_NAZIV");
    }

    const faktor = Number(data.FaktorKonverzije);

    if (!Number.isFinite(faktor) || faktor <= 0) {
      throw new Error("INVALID_FAKTOR");
    }
    let proizvodjacId = null;

    if (data.ProizvodjacID !== undefined && data.ProizvodjacID !== null) {
      proizvodjacId = Number(data.ProizvodjacID);

      if (!Number.isSafeInteger(proizvodjacId) || proizvodjacId <= 0) {
        throw new Error("INVALID_PROIZVODJAC_ID");
      }
    }
    return prisma.$transaction(async (tx) => {
      const artikal = await tx.zalihe.findUnique({
        where: {
          ArtikalID: artikalId,
        },
        select: {
          ArtikalID: true,
          Aktivan: true,
        },
      });

      if (!artikal || !artikal.Aktivan) {
        throw new Error("ARTIKAL_NOT_FOUND");
      }
      if (proizvodjacId !== null) {
        const proizvodjac = await tx.proizvodjaci.findUnique({
          where: { ProizvodjacID: proizvodjacId },
          select: {
            ProizvodjacID: true,
            Aktivna: true,
          },
        });

        if (!proizvodjac) {
          throw new Error("PROIZVODJAC_NOT_FOUND");
        }

        if (!proizvodjac.Aktivna) {
          throw new Error("PROIZVODJAC_NEAKTIVAN");
        }
      }

      const pakovanje = await tx.pakovanjaZaliha.create({
        data: {
          ArtikalID: artikalId,
          Naziv: data.Naziv.trim(),
          FaktorKonverzije: faktor,
          ProizvodjacID: proizvodjacId,
          Aktivno: true,
        },
      });

      await tx.historijaZaliha.create({
        data: {
          ArtikalID: artikalId,
          PakovanjeID: pakovanje.PakovanjeID,
          KorisnikID: korisnikId,
          Akcija: "KreiranjePakovanja",
          Polje: "Pakovanje",
          StaraVrijednost: null,
          NovaVrijednost: JSON.stringify({
            Naziv: pakovanje.Naziv,
            FaktorKonverzije: String(pakovanje.FaktorKonverzije),
            ProizvodjacID: pakovanje.ProizvodjacID,
          }),
          Razlog: "Kreiranje novog pakovanja.",
        },
      });

      return pakovanje;
    });
  },

  // Izmjena postojećeg pakovanja.
  async updatePakovanje(artikalId, pakovanjeId, data, korisnikId) {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("INVALID_DATA");
    }

    const allowedFields = ["Naziv", "FaktorKonverzije", "ProizvodjacID"];

    if (Object.keys(data).length === 0) {
      throw new Error("EMPTY_UPDATE");
    }

    if (Object.keys(data).some((field) => !allowedFields.includes(field))) {
      throw new Error("INVALID_DATA");
    }

    const normalized = {};

    if (data.Naziv !== undefined) {
      if (
        typeof data.Naziv !== "string" ||
        !data.Naziv.trim() ||
        data.Naziv.trim().length > 80
      ) {
        throw new Error("INVALID_NAZIV");
      }

      normalized.Naziv = data.Naziv.trim();
    }

    if (data.FaktorKonverzije !== undefined) {
      const faktor = Number(data.FaktorKonverzije);

      if (!Number.isFinite(faktor) || faktor <= 0) {
        throw new Error("INVALID_FAKTOR");
      }

      normalized.FaktorKonverzije = faktor;
    }
    if (data.ProizvodjacID !== undefined) {
      if (data.ProizvodjacID === null) {
        normalized.ProizvodjacID = null;
      } else {
        const proizvodjacId = Number(data.ProizvodjacID);

        if (!Number.isSafeInteger(proizvodjacId) || proizvodjacId <= 0) {
          throw new Error("INVALID_PROIZVODJAC_ID");
        }

        normalized.ProizvodjacID = proizvodjacId;
      }
    }
    return prisma.$transaction(async (tx) => {
      const pakovanje = await tx.pakovanjaZaliha.findFirst({
        where: {
          PakovanjeID: pakovanjeId,
          ArtikalID: artikalId,
        },
      });

      if (!pakovanje) {
        throw new Error("PAKOVANJE_NOT_FOUND");
      }

      if (!pakovanje.Aktivno) {
        throw new Error("PAKOVANJE_NOT_FOUND");
      }

      if (
        normalized.FaktorKonverzije !== undefined &&
        normalized.FaktorKonverzije !== Number(pakovanje.FaktorKonverzije)
      ) {
        const potvrđenaNabavka = await tx.nabavkeStavke.findFirst({
          where: {
            PakovanjeID: pakovanjeId,
            Nabavke: {
              Status: "Potvrđena",
            },
          },
          select: {
            StavkaID: true,
          },
        });

        if (potvrđenaNabavka) {
          throw new Error("PAKOVANJE_ALREADY_USED");
        }
      }

      const updated = await tx.pakovanjaZaliha.update({
        where: {
          PakovanjeID: pakovanjeId,
        },
        data: normalized,
      });

      for (const [polje, novaVrijednost] of Object.entries(normalized)) {
        const staraVrijednost = pakovanje[polje];

        if (String(staraVrijednost) === String(novaVrijednost)) {
          continue;
        }

        await tx.historijaZaliha.create({
          data: {
            ArtikalID: artikalId,
            PakovanjeID: pakovanjeId,
            KorisnikID: korisnikId,
            Akcija: "IzmjenaPakovanja",
            Polje: polje,
            StaraVrijednost: String(staraVrijednost),
            NovaVrijednost: String(novaVrijednost),
            Razlog: "Izmjena podataka pakovanja.",
          },
        });
      }

      return updated;
    });
  },

  async updateArtikal(artikalId, podaci, korisnikId) {
    const {
      Naziv,
      KategorijaID,
      JedinicaMjereID,
      MinimalnaKolicina,
      NabavnaCijena,
      DobavljacID,
      Razlog,
    } = podaci;

    if (
      typeof Razlog !== "string" ||
      !Razlog.trim() ||
      Razlog.trim().length > 500
    ) {
      throw new Error("INVALID_RAZLOG");
    }

    const naziv = typeof Naziv === "string" ? Naziv.trim() : "";
    const kategorijaId = Number(KategorijaID);
    const jedinicaId = Number(JedinicaMjereID);
    const minimalnaKolicina = Number(MinimalnaKolicina);
    const nabavnaCijena = Number(NabavnaCijena);

    if (!naziv || naziv.length > 140) {
      throw new Error("INVALID_NAZIV");
    }

    if (
      !Number.isSafeInteger(kategorijaId) ||
      kategorijaId <= 0 ||
      !Number.isSafeInteger(jedinicaId) ||
      jedinicaId <= 0
    ) {
      throw new Error("INVALID_DATA");
    }

    if (
      !Number.isFinite(minimalnaKolicina) ||
      minimalnaKolicina < 0 ||
      !Number.isFinite(nabavnaCijena) ||
      nabavnaCijena < 0
    ) {
      throw new Error("INVALID_DATA");
    }

    const dobavljacId =
      DobavljacID === null || DobavljacID === "" ? null : Number(DobavljacID);

    if (
      dobavljacId !== null &&
      (!Number.isSafeInteger(dobavljacId) || dobavljacId <= 0)
    ) {
      throw new Error("INVALID_DATA");
    }

    return prisma.$transaction(async (tx) => {
      const postojeci = await tx.zalihe.findFirst({
        where: {
          ArtikalID: artikalId,
          Aktivan: true,
        },
        include: {
          KategorijeZaliha: true,
          JediniceMjere: true,
          Dobavljaci: true,
        },
      });

      if (!postojeci) {
        throw new Error("ARTIKAL_NOT_FOUND");
      }

      const kategorija = await tx.kategorijeZaliha.findFirst({
        where: {
          KategorijaID: kategorijaId,
          Aktivna: true,
        },
      });

      const jedinica = await tx.jediniceMjere.findFirst({
        where: {
          JedinicaMjereID: jedinicaId,
          Aktivna: true,
        },
      });

      if (!kategorija || !jedinica) {
        throw new Error("INVALID_DATA");
      }

      let dobavljac = null;

      if (dobavljacId !== null) {
        dobavljac = await tx.dobavljaci.findUnique({
          where: {
            DobavljacID: dobavljacId,
          },
        });

        if (!dobavljac) {
          throw new Error("PROIZVODJAC_NOT_FOUND");
        }
      }

      const izmjene = [];

      const evidentirajIzmjenu = (polje, staraVrijednost, novaVrijednost) => {
        if (String(staraVrijednost ?? "") !== String(novaVrijednost ?? "")) {
          izmjene.push({
            ArtikalID: artikalId,
            KorisnikID: korisnikId,
            Akcija: "IzmjenaArtikla",
            Polje: polje,
            StaraVrijednost: String(staraVrijednost ?? ""),
            NovaVrijednost: String(novaVrijednost ?? ""),
            Razlog: Razlog.trim(),
          });
        }
      };

      evidentirajIzmjenu("Naziv", postojeci.Naziv, naziv);

      evidentirajIzmjenu(
        "Kategorija",
        postojeci.KategorijeZaliha?.Naziv ?? postojeci.Kategorija,
        kategorija.Naziv,
      );

      evidentirajIzmjenu(
        "JedinicaMjere",
        postojeci.JediniceMjere?.Oznaka ?? postojeci.JedinicaMjere,
        jedinica.Oznaka,
      );

      evidentirajIzmjenu(
        "MinimalnaKolicina",
        postojeci.MinimalnaKolicina,
        minimalnaKolicina,
      );

      evidentirajIzmjenu(
        "NabavnaCijena",
        postojeci.NabavnaCijena,
        nabavnaCijena,
      );

      evidentirajIzmjenu(
        "Dobavljac",
        postojeci.Dobavljaci?.Naziv ?? "",
        dobavljac?.Naziv ?? "",
      );

      const updated = await tx.zalihe.update({
        where: {
          ArtikalID: artikalId,
        },
        data: {
          Naziv: naziv,
          KategorijaID: kategorijaId,
          Kategorija: kategorija.Naziv,
          JedinicaMjereID: jedinicaId,
          JedinicaMjere: jedinica.Oznaka,
          MinimalnaKolicina: minimalnaKolicina,
          NabavnaCijena: nabavnaCijena,
          DobavljacID: dobavljacId,
        },
      });

      if (izmjene.length > 0) {
        await tx.historijaZaliha.createMany({
          data: izmjene,
        });
      }

      return updated;
    });
  },

  // Deaktiviranje pakovanja.
  async deactivatePakovanje(artikalId, pakovanjeId, razlog, korisnikId) {
    if (
      razlog !== undefined &&
      razlog !== null &&
      (typeof razlog !== "string" || razlog.trim().length > 500)
    ) {
      throw new Error("INVALID_RAZLOG");
    }

    return prisma.$transaction(async (tx) => {
      const pakovanje = await tx.pakovanjaZaliha.findFirst({
        where: {
          PakovanjeID: pakovanjeId,
          ArtikalID: artikalId,
        },
      });

      if (!pakovanje || !pakovanje.Aktivno) {
        throw new Error("PAKOVANJE_NOT_FOUND");
      }

      const updated = await tx.pakovanjaZaliha.update({
        where: {
          PakovanjeID: pakovanjeId,
        },
        data: {
          Aktivno: false,
        },
      });

      await tx.historijaZaliha.create({
        data: {
          ArtikalID: artikalId,
          PakovanjeID: pakovanjeId,
          KorisnikID: korisnikId,
          Akcija: "DeaktiviranjePakovanja",
          Polje: "Aktivno",
          StaraVrijednost: "true",
          NovaVrijednost: "false",
          Razlog: razlog?.trim() || "Deaktiviranje pakovanja.",
        },
      });

      return updated;
    });
  },
};

export default zaliheService;
