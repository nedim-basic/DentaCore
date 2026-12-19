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

export const createZaliheService = (db = prisma) => ({
  async getOpcijeIzmjene() {
    const [kategorije, jediniceMjere, dobavljaci] = await Promise.all([
      db.kategorijeZaliha.findMany({
        where: { Aktivna: true },
        select: {
          KategorijaID: true,
          Naziv: true,
        },
        orderBy: { Naziv: "asc" },
      }),

      db.jediniceMjere.findMany({
        where: { Aktivna: true },
        select: {
          JedinicaMjereID: true,
          Naziv: true,
          Oznaka: true,
        },
        orderBy: { Naziv: "asc" },
      }),

      db.dobavljaci.findMany({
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
    const artikli = await db.zalihe.findMany({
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
    const artikal = await db.zalihe.findFirst({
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
    const artikal = await db.zalihe.findFirst({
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

    const historija = await db.historijaZaliha.findMany({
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
    const artikal = await db.zalihe.findUnique({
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

    return db.pakovanjaZaliha.findMany({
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
    return db.$transaction(async (tx) => {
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
    return db.$transaction(async (tx) => {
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

    return db.$transaction(async (tx) => {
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

    return db.$transaction(async (tx) => {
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

  // Dohvat prometa zaliha.
  async getPromet(filters = {}) {
    const { artikalId, tip, datumOd, datumDo } = filters;

    const where = {};

    if (artikalId) {
      where.ArtikalID = Number(artikalId);
    }

    if (tip) {
      where.Tip = tip;
    }

    if (datumOd || datumDo) {
      where.Datum = {};

      if (datumOd) {
        where.Datum.gte = new Date(datumOd);
      }

      if (datumDo) {
        const krajDana = new Date(datumDo);
        krajDana.setHours(23, 59, 59, 999);

        where.Datum.lte = krajDana;
      }
    }

    const promet = await db.prometZaliha.findMany({
      where,
      include: {
        Zalihe: {
          select: {
            ArtikalID: true,
            Naziv: true,
            JedinicaMjere: true,
            JediniceMjere: {
              select: {
                Oznaka: true,
              },
            },
          },
        },
        Korisnici: {
          select: {
            KorisnikID: true,
            KorisnickoIme: true,
          },
        },
      },
      orderBy: [
        {
          Datum: "desc",
        },
        {
          PrometID: "desc",
        },
      ],
    });

    return promet.map((stavka) => ({
      ...stavka,
      Kolicina: Number(stavka.Kolicina),
    }));
  },

  // Evidentiranje prijema zaliha.
  async kreirajPrijem(artikalId, data, korisnikId) {
    const kolicina = Number(data?.Kolicina);
    const napomena = data?.Napomena?.trim() || null;

    if (!Number.isFinite(kolicina) || kolicina <= 0 ||
        Math.abs(kolicina - Number(kolicina.toFixed(6))) > 0.000000001) {
      throw new Error("INVALID_KOLICINA");
    }

    if (napomena !== null && napomena.length > 250) {
      throw new Error("INVALID_NAPOMENA");
    }

    return db.$transaction(async (tx) => {
      const rezultat = await tx.zalihe.updateMany({
        where: {
          ArtikalID: artikalId,
          Aktivan: true,
        },
        data: {
          Kolicina: { increment: kolicina },
        },
      });

      if (rezultat.count === 0) {
        throw new Error("ARTIKAL_NOT_FOUND");
      }

      return tx.prometZaliha.create({
        data: {
          ArtikalID: artikalId,
          KorisnikID: korisnikId,
          Tip: "Prijem",
          Smjer: "Ulaz",
          Kolicina: kolicina,
          Napomena: napomena,
        },
      });
    });
  },

  // Evidentiranje otpisa zaliha.
  async kreirajOtpis(artikalId, data, korisnikId) {
    const kolicina = Number(data?.Kolicina);
    const razlog = data?.Razlog?.trim();

    if (!Number.isFinite(kolicina) || kolicina <= 0 ||
        Math.abs(kolicina - Number(kolicina.toFixed(6))) > 0.000000001) {
      throw new Error("INVALID_KOLICINA");
    }

    if (!razlog || razlog.length > 500) {
      throw new Error("INVALID_RAZLOG");
    }

    return db.$transaction(async (tx) => {
      const artikal = await tx.zalihe.findFirst({
        where: {
          ArtikalID: artikalId,
          Aktivan: true,
        },
        select: {
          Kolicina: true,
        },
      });

      if (!artikal) {
        throw new Error("ARTIKAL_NOT_FOUND");
      }

      if (Number(artikal.Kolicina) < kolicina) {
        throw new Error("NEDOVOLJNO_ZALIHA");
      }

      const rezultat = await tx.zalihe.updateMany({
        where: {
          ArtikalID: artikalId,
          Aktivan: true,
          Kolicina: { gte: kolicina },
        },
        data: {
          Kolicina: { decrement: kolicina },
        },
      });

      if (rezultat.count === 0) {
        throw new Error("NEDOVOLJNO_ZALIHA");
      }

      return tx.prometZaliha.create({
        data: {
          ArtikalID: artikalId,
          KorisnikID: korisnikId,
          Tip: "Otpis",
          Smjer: "Izlaz",
          Kolicina: kolicina,
          Napomena: razlog,
        },
      });
    });
  },

  // Korekcija stanja zaliha prema stvarnom stanju.
  async kreirajKorekciju(artikalId, data, korisnikId) {
    const stvarnoStanje = Number(data?.StvarnoStanje);
    const razlog = data?.Razlog?.trim();

    if (
      !Number.isFinite(stvarnoStanje) ||
      stvarnoStanje < 0 ||
      Math.abs(stvarnoStanje - Number(stvarnoStanje.toFixed(6))) > 0.000000001
    ) {
      throw new Error("INVALID_KOLICINA");
    }

    if (!razlog || razlog.length > 500) {
      throw new Error("INVALID_RAZLOG");
    }

    return db.$transaction(async (tx) => {
      const artikal = await tx.zalihe.findFirst({
        where: {
          ArtikalID: artikalId,
          Aktivan: true,
        },
        select: {
          Kolicina: true,
        },
      });

      if (!artikal) {
        throw new Error("ARTIKAL_NOT_FOUND");
      }

      const trenutnoStanje = Number(artikal.Kolicina);
      const razlika = Number(
        Math.abs(stvarnoStanje - trenutnoStanje).toFixed(6)
      );

      if (razlika === 0) {
        throw new Error("NEMA_RAZLIKE");
      }

      const smjer =
        stvarnoStanje > trenutnoStanje ? "Ulaz" : "Izlaz";

      const tip = "Korekcija";

      const rezultat = await tx.zalihe.updateMany({
        where: {
          ArtikalID: artikalId,
          Aktivan: true,
          Kolicina: artikal.Kolicina,
        },
        data: {
          Kolicina: stvarnoStanje,
        },
      });

      if (rezultat.count === 0) {
        throw new Error("STANJE_PROMIJENJENO");
      }

      return tx.prometZaliha.create({
        data: {
          ArtikalID: artikalId,
          KorisnikID: korisnikId,
          Tip: tip,
          Smjer: smjer,
          Kolicina: razlika,
          RazlogKorekcije: razlog,
        },
      });
    });
  },

});

const zaliheService = createZaliheService();
export default zaliheService;
