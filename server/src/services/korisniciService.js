import prisma from "../config/prisma.js";
import bcrypt from "bcryptjs";

const KORISNIK_INCLUDE = {
  KorisniciUloge: {
    include: {
      Uloge: true,
    },
  },
};

const korisniciService = {
  async getAll({ search, page = 1, limit = 10, aktivni = true }) {
    const skip = (page - 1) * limit;

    const where = {
      Aktivan: aktivni,
      ...(search
        ? {
            OR: [
              { KorisnickoIme: { contains: search } },
              { Email: { contains: search } },
            ],
          }
        : {}),
    };

    const [korisnici, total] = await Promise.all([
      prisma.korisnici.findMany({
        where,
        skip,
        take: limit,
        select: {
          KorisnikID: true,
          ZaposlenikID: true,
          KorisnickoIme: true,
          Email: true,
          ProfilnaSlika: true,
          Aktivan: true,
          DatumKreiranja: true,
          Zaposlenici: {
            select: {
              Ime: true,
              Prezime: true,
            },
          },
          ...KORISNIK_INCLUDE,
        },
        orderBy: { KorisnickoIme: "asc" },
      }),
      prisma.korisnici.count({ where }),
    ]);

    return {
      data: korisnici,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  async getById(id) {
    return prisma.korisnici.findUnique({
      where: { KorisnikID: id },
      select: {
        KorisnikID: true,
        ZaposlenikID: true,
        KorisnickoIme: true,
        Email: true,
        ProfilnaSlika: true,
        Aktivan: true,
        DatumKreiranja: true,
        Zaposlenici: {
          select: {
            Ime: true,
            Prezime: true,
          },
        },
        ...KORISNIK_INCLUDE,
      },
    });
  },

  async create(data) {
    const lozinkaHash = await bcrypt.hash(data.Lozinka, 12);

    return prisma.$transaction(async (tx) => {
      const korisnik = await tx.korisnici.create({
        data: {
          KorisnickoIme: data.KorisnickoIme.trim(),
          Email: data.Email.trim().toLowerCase(),
          LozinkaHash: lozinkaHash,
          ZaposlenikID: data.ZaposlenikID ?? null,
          UlogaID: data.UlogaIDs[0],

          KorisniciUloge: {
            create: data.UlogaIDs.map((ulogaId) => ({
              Uloge: {
                connect: { UlogaID: ulogaId },
              },
            })),
          },
        },
        select: {
          KorisnikID: true,
          KorisnickoIme: true,
          Email: true,
          Aktivan: true,
          ZaposlenikID: true,
          KorisniciUloge: {
            include: { Uloge: true },
          },
        },
      });

      return korisnik;
    });
  },

  async update(id, data) {
    return prisma.$transaction(async (tx) => {
      const updateData = {};

      if (data.KorisnickoIme !== undefined) {
        updateData.KorisnickoIme = data.KorisnickoIme.trim();
      }

      if (data.Email !== undefined) {
        updateData.Email = data.Email.trim().toLowerCase();
      }

      if (data.ZaposlenikID !== undefined) {
        updateData.ZaposlenikID = data.ZaposlenikID;
      }

      if (data.UlogaIDs !== undefined) {
        updateData.UlogaID = data.UlogaIDs[0];

        await tx.korisniciUloge.deleteMany({
          where: { KorisnikID: id },
        });

        await tx.korisniciUloge.createMany({
          data: data.UlogaIDs.map((ulogaId) => ({
            KorisnikID: id,
            UlogaID: ulogaId,
          })),
        });
      }

      await tx.korisnici.update({
        where: { KorisnikID: id },
        data: updateData,
      });

      return tx.korisnici.findUnique({
        where: { KorisnikID: id },
        select: {
          KorisnikID: true,
          ZaposlenikID: true,
          KorisnickoIme: true,
          Email: true,
          Aktivan: true,
          KorisniciUloge: {
            include: { Uloge: true },
          },
        },
      });
    });
  },

  // Pregled svih dopuštenja korisnika.
  async getDopustenja(id) {
    const [korisnik, svaDopustenja] = await Promise.all([
      prisma.korisnici.findUnique({
        where: { KorisnikID: id },
        include: {
          KorisniciUloge: {
            include: {
              Uloge: {
                include: {
                  UlogeDopustenja: {
                    include: {
                      Dopustenja: true,
                    },
                  },
                },
              },
            },
          },
          KorisniciDopustenja: {
            include: {
              Dopustenja: true,
            },
          },
        },
      }),

      prisma.dopustenja.findMany({
        orderBy: { Kod: "asc" },
      }),
    ]);

    if (!korisnik) return null;

    // Dopuštenja koja korisnik dobija kroz svoje uloge.
    const naslijedjena = new Set();

    for (const stavka of korisnik.KorisniciUloge) {
      for (const ulogaDopustenje of stavka.Uloge.UlogeDopustenja) {
        naslijedjena.add(ulogaDopustenje.Dopustenja.DopustenjeID);
      }
    }

    // Individualna dopuštenja korisnika.
    const individualna = new Map();

    for (const stavka of korisnik.KorisniciDopustenja) {
      individualna.set(stavka.DopustenjeID, stavka.Dozvoljeno);
    }

    return {
      korisnik: {
        KorisnikID: korisnik.KorisnikID,
        KorisnickoIme: korisnik.KorisnickoIme,
        Email: korisnik.Email,
        Aktivan: korisnik.Aktivan,
        Uloge: korisnik.KorisniciUloge.map((stavka) => ({
          UlogaID: stavka.Uloge.UlogaID,
          Naziv: stavka.Uloge.Naziv,
        })),
      },

      dopustenja: svaDopustenja.map((dopustenje) => {
        const imaOverride = individualna.has(dopustenje.DopustenjeID);

        const override = imaOverride
          ? individualna.get(dopustenje.DopustenjeID)
          : null;

        const imaNaslijedjeno = naslijedjena.has(dopustenje.DopustenjeID);

        return {
          DopustenjeID: dopustenje.DopustenjeID,
          Kod: dopustenje.Kod,
          Naziv: dopustenje.Naziv,
          Opis: dopustenje.Opis,

          Naslijedjeno: imaNaslijedjeno,
          Individualno: override,

          EfektivnoDozvoljeno: override !== null ? override : imaNaslijedjeno,

          Stanje:
            override === true
              ? "individualno_dozvoljeno"
              : override === false
                ? "individualno_zabranjeno"
                : imaNaslijedjeno
                  ? "naslijedjeno"
                  : "nedozvoljeno",
        };
      }),
    };
  },

  // Izmjena individualnih dopuštenja korisnika.

  async updateDopustenja(id, dopustenja, izmijenioKorisnikId) {
    if (!Array.isArray(dopustenja)) {
      throw new Error("Neispravan format dopuštenja.");
    }

    await prisma.$transaction(async (tx) => {
      const korisnik = await tx.korisnici.findUnique({
        where: { KorisnikID: id },
        include: {
          KorisniciUloge: {
            include: {
              Uloge: {
                include: {
                  UlogeDopustenja: true,
                },
              },
            },
          },
          KorisniciDopustenja: true,
        },
      });

      if (!korisnik) {
        throw new Error("Korisnik ne postoji.");
      }

      const svaDopustenja = await tx.dopustenja.findMany();

      const dopustenjaPoId = new Map(
        svaDopustenja.map((d) => [d.DopustenjeID, d]),
      );

      const dopustenjaPoKodu = new Map(
        svaDopustenja.map((d) => [d.Kod, d.DopustenjeID]),
      );

      // Naslijeđena dopuštenja iz svih korisnikovih uloga.
      const naslijedjena = new Set();

      for (const stavka of korisnik.KorisniciUloge) {
        for (const ulogaDopustenje of stavka.Uloge.UlogeDopustenja) {
          naslijedjena.add(ulogaDopustenje.DopustenjeID);
        }
      }

      // Postojeća individualna dopuštenja.
      const individualna = new Map();

      for (const stavka of korisnik.KorisniciDopustenja) {
        individualna.set(stavka.DopustenjeID, stavka.Dozvoljeno);
      }

      // Priprema izmjena.
      const izmjeneZaUpis = new Map();

      for (const stavka of dopustenja) {
        if (
          !Number.isInteger(stavka.DopustenjeID) ||
          ![true, false, null].includes(stavka.Dozvoljeno)
        ) {
          throw new Error("Neispravni podaci o dopuštenjima.");
        }

        if (!dopustenjaPoId.has(stavka.DopustenjeID)) {
          throw new Error(`Dopuštenje ID ${stavka.DopustenjeID} ne postoji.`);
        }

        if (izmjeneZaUpis.has(stavka.DopustenjeID)) {
          throw new Error("Dopuštenje je poslano više puta.");
        }

        if (stavka.Dozvoljeno === null) {
          individualna.delete(stavka.DopustenjeID);
        } else {
          individualna.set(stavka.DopustenjeID, stavka.Dozvoljeno);
        }

        izmjeneZaUpis.set(stavka.DopustenjeID, stavka.Dozvoljeno);
      }

      // Izračun efektivnih dopuštenja.
      const efektivna = new Map();

      for (const dopustenje of svaDopustenja) {
        const dopustenjeID = dopustenje.DopustenjeID;

        const imaOverride = individualna.has(dopustenjeID);

        const override = imaOverride ? individualna.get(dopustenjeID) : null;

        const imaNaslijedjeno = naslijedjena.has(dopustenjeID);

        efektivna.set(
          dopustenjeID,
          override !== null ? override : imaNaslijedjeno,
        );
      }

      // Automatski dodaj odgovarajuće view dopuštenje.
      for (const dopustenje of svaDopustenja) {
        const separator = dopustenje.Kod.lastIndexOf(".");

        if (separator === -1) continue;

        const akcija = dopustenje.Kod.slice(separator + 1);

        if (akcija === "view") continue;

        const modul = dopustenje.Kod.slice(0, separator);
        const viewKod = `${modul}.view`;

        const viewID = dopustenjaPoKodu.get(viewKod);

        if (!viewID) continue;

        const akcijaDozvoljena = efektivna.get(dopustenje.DopustenjeID);

        const pregledDozvoljen = efektivna.get(viewID);

        if (akcijaDozvoljena && !pregledDozvoljen) {
          individualna.set(viewID, true);
          efektivna.set(viewID, true);

          izmjeneZaUpis.set(viewID, true);
        }
      }

      // Upis individualnih i automatski dodanih dopuštenja.
      for (const [dopustenjeID, dozvoljeno] of izmjeneZaUpis) {
        if (dozvoljeno === null) {
          await tx.korisniciDopustenja.deleteMany({
            where: {
              KorisnikID: id,
              DopustenjeID: dopustenjeID,
            },
          });

          continue;
        }

        await tx.korisniciDopustenja.upsert({
          where: {
            KorisnikID_DopustenjeID: {
              KorisnikID: id,
              DopustenjeID: dopustenjeID,
            },
          },
          create: {
            KorisnikID: id,
            DopustenjeID: dopustenjeID,
            Dozvoljeno: dozvoljeno,
            IzmijenioKorisnikID: izmijenioKorisnikId,
          },
          update: {
            Dozvoljeno: dozvoljeno,
            IzmijenioKorisnikID: izmijenioKorisnikId,
            DatumIzmjene: new Date(),
          },
        });
      }
    });

    return this.getDopustenja(id);
  },

  async getAllUloge() {
    return prisma.uloge.findMany({
      select: {
        UlogaID: true,
        Naziv: true,
        Opis: true,
        _count: {
          select: {
            UlogeDopustenja: true,
            KorisniciUloge: true,
          },
        },
      },
      orderBy: {
        Naziv: "asc",
      },
    });
  },


  // Pregled korisnika i njihovog članstva u određenoj ulozi.
  async getKorisniciUloge(ulogaId) {
    const uloga = await prisma.uloge.findUnique({
      where: { UlogaID: ulogaId },
      select: {
        UlogaID: true,
        Naziv: true,
        Opis: true,
      },
    });

    if (!uloga) return null;

    const korisnici = await prisma.korisnici.findMany({
      where: {
        Aktivan: true,
      },
      select: {
        KorisnikID: true,
        KorisnickoIme: true,
        Email: true,
        Zaposlenici: {
          select: {
            Ime: true,
            Prezime: true,
          },
        },
        KorisniciUloge: {
          select: {
            UlogaID: true,
            Uloge: {
              select: {
                Naziv: true,
              },
            },
          },
        },
      },
      orderBy: {
        KorisnickoIme: "asc",
      },
    });

    return {
      uloga,
      korisnici: korisnici.map((korisnik) => ({
        KorisnikID: korisnik.KorisnikID,
        KorisnickoIme: korisnik.KorisnickoIme,
        Email: korisnik.Email,
        Zaposlenici: korisnik.Zaposlenici,
        Uloge: korisnik.KorisniciUloge.map((stavka) => ({
          UlogaID: stavka.UlogaID,
          Naziv: stavka.Uloge.Naziv,
        })),
        Dodijeljeno: korisnik.KorisniciUloge.some(
          (stavka) => stavka.UlogaID === ulogaId
        ),
      })),
    };
  },

  // Dodjela i uklanjanje korisnika iz određene uloge.
  async updateKorisniciUloge(ulogaId, korisnikIDs) {
    if (!Array.isArray(korisnikIDs)) {
      throw new Error("Neispravan format korisnika.");
    }

    return prisma.$transaction(async (tx) => {
      const uloga = await tx.uloge.findUnique({
        where: { UlogaID: ulogaId },
      });

      if (!uloga) {
        throw new Error("Uloga ne postoji.");
      }

      const jedinstveniIDs = [...new Set(korisnikIDs)];

      if (
        jedinstveniIDs.length !== korisnikIDs.length ||
        !jedinstveniIDs.every(
          (id) => Number.isInteger(id) && id > 0
        )
      ) {
        throw new Error("Neispravni ID-jevi korisnika.");
      }

      const sviKorisnici = await tx.korisnici.findMany({
        where: {
          Aktivan: true,
        },
        select: {
          KorisnikID: true,
          UlogaID: true,
          KorisniciUloge: {
            select: {
              UlogaID: true,
            },
          },
        },
      });

      const korisniciPoId = new Map(
        sviKorisnici.map((korisnik) => [
          korisnik.KorisnikID,
          korisnik,
        ])
      );

      // Provjera da svi poslani korisnici postoje i aktivni su.
      for (const korisnikId of jedinstveniIDs) {
        if (!korisniciPoId.has(korisnikId)) {
          throw new Error(
            `Korisnik ID ${korisnikId} ne postoji ili nije aktivan.`
          );
        }
      }

      const odabrani = new Set(jedinstveniIDs);

      const zaDodavanje = [];
      const zaUklanjanje = [];

      for (const korisnik of sviKorisnici) {
        const trenutnoImaUlogu = korisnik.KorisniciUloge.some(
          (stavka) => stavka.UlogaID === ulogaId
        );

        const trebaImatiUlogu = odabrani.has(korisnik.KorisnikID);

        if (!trenutnoImaUlogu && trebaImatiUlogu) {
          zaDodavanje.push(korisnik.KorisnikID);
        }

        if (trenutnoImaUlogu && !trebaImatiUlogu) {
          zaUklanjanje.push(korisnik);
        }
      }

      // Korisnik ne može ostati bez ijedne uloge.
      for (const korisnik of zaUklanjanje) {
        if (korisnik.KorisniciUloge.length <= 1) {
          throw new Error(
            `Korisniku ID ${korisnik.KorisnikID} morate prvo dodijeliti drugu ulogu.`
          );
        }
      }

      // Dodjela uloge odabranim korisnicima.
      if (zaDodavanje.length > 0) {
        await tx.korisniciUloge.createMany({
          data: zaDodavanje.map((korisnikId) => ({
            KorisnikID: korisnikId,
            UlogaID: ulogaId,
          })),
        });
      }

      // Uklanjanje uloge korisnicima koji više nisu označeni.
      for (const korisnik of zaUklanjanje) {
        await tx.korisniciUloge.delete({
          where: {
            KorisnikID_UlogaID: {
              KorisnikID: korisnik.KorisnikID,
              UlogaID: ulogaId,
            },
          },
        });

        // Ako je uklonjena primarna uloga, postavi drugu postojeću.
        if (korisnik.UlogaID === ulogaId) {
          const novaPrimarnaUloga = korisnik.KorisniciUloge.find(
            (stavka) => stavka.UlogaID !== ulogaId
          );

          await tx.korisnici.update({
            where: {
              KorisnikID: korisnik.KorisnikID,
            },
            data: {
              UlogaID: novaPrimarnaUloga.UlogaID,
            },
          });
        }
      }

      return {
        UlogaID: ulogaId,
        Dodano: zaDodavanje.length,
        Uklonjeno: zaUklanjanje.length,
      };
    });
  },


  // Pregled svih dopuštenja određene uloge.
  async getDopustenjaUloge(ulogaId) {
    const [uloga, svaDopustenja] = await Promise.all([
      prisma.uloge.findUnique({
        where: { UlogaID: ulogaId },
        include: {
          UlogeDopustenja: true,
        },
      }),

      prisma.dopustenja.findMany({
        orderBy: { Kod: "asc" },
      }),
    ]);

    if (!uloga) return null;

    const dodijeljena = new Set(
      uloga.UlogeDopustenja.map((stavka) => stavka.DopustenjeID),
    );

    // Administrator uvijek ima sva postojeća dopuštenja,
    // uključujući ona koja budu dodana u budućnosti.
    const administrator = uloga.Naziv === "Administrator";

    return {
      uloga: {
        UlogaID: uloga.UlogaID,
        Naziv: uloga.Naziv,
        Opis: uloga.Opis,
      },

      dopustenja: svaDopustenja.map((dopustenje) => {
        const dodijeljeno =
          administrator || dodijeljena.has(dopustenje.DopustenjeID);

        return {
          DopustenjeID: dopustenje.DopustenjeID,
          Kod: dopustenje.Kod,
          Naziv: dopustenje.Naziv,
          Opis: dopustenje.Opis,
          Dodijeljeno: dodijeljeno,
          Stanje: dodijeljeno ? "dodijeljeno" : "nedodijeljeno",
        };
      }),
    };
  },

  // Dodjela i uklanjanje dopuštenja određene uloge.
  async updateDopustenjaUloge(ulogaId, dopustenja) {
    if (!Array.isArray(dopustenja)) {
      throw new Error("Neispravan format dopuštenja uloge.");
    }

    return prisma
      .$transaction(async (tx) => {
        const uloga = await tx.uloge.findUnique({
          where: { UlogaID: ulogaId },
        });

        if (!uloga) {
          throw new Error("Uloga ne postoji.");
        }

        const svaDopustenja = await tx.dopustenja.findMany();

        const dopustenjaPoId = new Map(
          svaDopustenja.map((d) => [d.DopustenjeID, d]),
        );

        const dopustenjaPoKodu = new Map(
          svaDopustenja.map((d) => [d.Kod, d.DopustenjeID]),
        );

        // Provjera da sva poslana dopuštenja postoje.
        for (const id of dopustenja) {
          if (!Number.isInteger(id) || id <= 0) {
            throw new Error("Neispravni ID-jevi dopuštenja.");
          }

          if (!dopustenjaPoId.has(id)) {
            throw new Error(`Dopuštenje ID ${id} ne postoji.`);
          }
        }

        if (new Set(dopustenja).size !== dopustenja.length) {
          throw new Error("Dopuštenje je poslano više puta.");
        }

        // Administrator uvijek dobija sva postojeća dopuštenja.
        let konacnaDopustenja =
          uloga.Naziv === "Administrator"
            ? svaDopustenja.map((d) => d.DopustenjeID)
            : [...dopustenja];

        // Automatski dodaj odgovarajuće .view dopuštenje
        // za svaku dodijeljenu akciju.
        const konacnaDopustenjaSet = new Set(konacnaDopustenja);

        for (const id of [...konacnaDopustenjaSet]) {
          const dopustenje = dopustenjaPoId.get(id);
          const separator = dopustenje.Kod.lastIndexOf(".");

          if (separator === -1) continue;

          const akcija = dopustenje.Kod.slice(separator + 1);

          if (akcija === "view") continue;

          const modul = dopustenje.Kod.slice(0, separator);
          const viewID = dopustenjaPoKodu.get(`${modul}.view`);

          if (viewID) {
            konacnaDopustenjaSet.add(viewID);
          }
        }

        konacnaDopustenja = [...konacnaDopustenjaSet];

        // Zamijeni postojeća dopuštenja novim skupom.
        await tx.ulogeDopustenja.deleteMany({
          where: { UlogaID: ulogaId },
        });

        if (konacnaDopustenja.length > 0) {
          await tx.ulogeDopustenja.createMany({
            data: konacnaDopustenja.map((dopustenjeId) => ({
              UlogaID: ulogaId,
              DopustenjeID: dopustenjeId,
            })),
          });
        }

        return {
          ulogaId,
          brojDopustenja: konacnaDopustenja.length,
        };
      })
      .then(() => this.getDopustenjaUloge(ulogaId));
  },

  async deactivate(id) {
    return prisma.korisnici.update({
      where: { KorisnikID: id },
      data: { Aktivan: false },
      select: {
        KorisnikID: true,
        KorisnickoIme: true,
        Aktivan: true,
      },
    });
  },
};

export default korisniciService;
