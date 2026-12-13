
import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";

const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Potrebna je prijava.",
    });
  }

  try {
    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const korisnik = await prisma.korisnici.findUnique({
      where: {
        KorisnikID: decoded.korisnikId,
      },
      select: {
        KorisnikID: true,
        Aktivan: true,

        KorisniciUloge: {
          include: {
            Uloge: {
              include: {
                UlogeDopustenja: {
                  include: {
                    Dopustenja: {
                      select: {
                        Kod: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },

        KorisniciDopustenja: {
          include: {
            Dopustenja: {
              select: {
                Kod: true,
              },
            },
          },
        },
      },
    });

    if (!korisnik || !korisnik.Aktivan) {
      return res.status(401).json({
        success: false,
        message: "Korisnički nalog nije aktivan.",
      });
    }

    const dopustenjaMap = new Map();

    const administrator = korisnik.KorisniciUloge.some(
      (stavka) => stavka.Uloge.Naziv === "Administrator"
    );

    if (administrator) {
      // Administrator automatski dobija sva postojeća dopuštenja.
      const svaDopustenja = await prisma.dopustenja.findMany({
        select: {
          Kod: true,
        },
      });

      for (const dopustenje of svaDopustenja) {
        dopustenjaMap.set(dopustenje.Kod, true);
      }
    } else {
      // Standardna dopuštenja dodijeljenih uloga.
      for (const stavka of korisnik.KorisniciUloge) {
        for (const dozvola of stavka.Uloge.UlogeDopustenja) {
          dopustenjaMap.set(dozvola.Dopustenja.Kod, true);
        }
      }

      // Individualna dopuštenja imaju prednost.
      for (const override of korisnik.KorisniciDopustenja) {
        dopustenjaMap.set(
          override.Dopustenja.Kod,
          override.Dozvoljeno
        );
      }
    }

    const dopustenja = Array.from(dopustenjaMap.entries())
      .filter(([, dozvoljeno]) => dozvoljeno)
      .map(([kod]) => kod);

    req.user = {
      korisnikId: korisnik.KorisnikID,
      uloge: korisnik.KorisniciUloge.map(
        (stavka) => stavka.Uloge.UlogaID
      ),
      dopustenja,
    };

    next();
  } catch (error) {
    console.error("Greška autentifikacije:", error);

    return res.status(401).json({
      success: false,
      message: "Sesija je istekla ili nije validna.",
    });
  }
};

export { authenticate };
