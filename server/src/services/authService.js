
import prisma from "../config/prisma.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const KORISNIK_INCLUDE = {
  Zaposlenici: true,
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
};

const pripremiKorisnika = (korisnik) => {
  const uloge = korisnik.KorisniciUloge.map(
    (stavka) => stavka.Uloge
  );

  // Prvo sakupljamo dopuštenja svih dodijeljenih uloga.
  const dopustenjaMap = new Map();

  for (const uloga of uloge) {
    for (const stavka of uloga.UlogeDopustenja) {
      const dopustenje = stavka.Dopustenja;
      dopustenjaMap.set(dopustenje.Kod, dopustenje);
    }
  }

  // Pojedinačna dopuštenja korisnika imaju prednost nad ulogama.
  for (const override of korisnik.KorisniciDopustenja) {
    const kod = override.Dopustenja.Kod;

    if (override.Dozvoljeno) {
      dopustenjaMap.set(kod, override.Dopustenja);
    } else {
      dopustenjaMap.delete(kod);
    }
  }

  return {
    korisnikId: korisnik.KorisnikID,
    korisnickoIme: korisnik.KorisnickoIme,
    email: korisnik.Email,
    ime: korisnik.Zaposlenici?.Ime ?? "",
    prezime: korisnik.Zaposlenici?.Prezime ?? "",

    // Zadržavamo polje uloga radi kompatibilnosti s postojećim frontendom.
    uloga: uloge[0]?.Naziv ?? "",
    uloge: uloge.map((uloga) => ({
      ulogaId: uloga.UlogaID,
      naziv: uloga.Naziv,
    })),

    dopustenja: Array.from(dopustenjaMap.keys()),
  };
};

const login = async (identifier, password) => {
  const korisnik = await prisma.korisnici.findFirst({
    where: {
      OR: [
        { KorisnickoIme: identifier },
        { Email: identifier },
      ],
    },
    include: KORISNIK_INCLUDE,
  });

  if (!korisnik || !korisnik.Aktivan) {
    throw new Error("Neispravni pristupni podaci.");
  }

  const passwordIsValid = await bcrypt.compare(
    password,
    korisnik.LozinkaHash
  );

  if (!passwordIsValid) {
    throw new Error("Neispravni pristupni podaci.");
  }

  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET nije konfigurisan.");
  }

  const token = jwt.sign(
    {
      korisnikId: korisnik.KorisnikID,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    }
  );

  return {
    token,
    korisnik: pripremiKorisnika(korisnik),
  };
};

const getCurrentUser = async (korisnikId) => {
  const korisnik = await prisma.korisnici.findUnique({
    where: {
      KorisnikID: korisnikId,
    },
    include: KORISNIK_INCLUDE,
  });

  if (!korisnik || !korisnik.Aktivan) {
    return null;
  }

  return pripremiKorisnika(korisnik);
};

export default {
  login,
  getCurrentUser,
};
