import prisma from "../src/config/prisma.js";

const FINANSIJE_PERMISSIONS = [
  {
    Kod: "finansije.view",
    Naziv: "Pregled finansija",
    Opis: "Pregled računa, plaćanja i finansijskih izvještaja.",
  },
  {
    Kod: "finansije.create",
    Naziv: "Kreiranje računa",
    Opis: "Izdavanje novih računa pacijentima.",
  },
  {
    Kod: "finansije.update",
    Naziv: "Evidentiranje plaćanja",
    Opis: "Evidentiranje uplata po postojećim računima.",
  },
  {
    Kod: "finansije.cancel",
    Naziv: "Poništavanje računa",
    Opis: "Poništavanje neplaćenih računa.",
  },
];

async function main() {
  const adminUser = await prisma.korisnici.findFirst({
    where: {
      OR: [
        { KorisnickoIme: "admin" },
        { Email: "admin@dentacore.local" },
      ],
    },
    include: {
      KorisniciUloge: {
        select: { UlogaID: true },
      },
    },
  });

  if (!adminUser) {
    throw new Error("Admin korisnik nije pronađen u bazi.");
  }

  const roleIds = [
    ...new Set([
      adminUser.UlogaID,
      ...adminUser.KorisniciUloge.map((ku) => ku.UlogaID),
    ]),
  ].filter(Boolean);

  for (const perm of FINANSIJE_PERMISSIONS) {
    const record = await prisma.dopustenja.upsert({
      where: { Kod: perm.Kod },
      update: {
        Naziv: perm.Naziv,
        Opis: perm.Opis,
      },
      create: perm,
    });

    for (const ulogaId of roleIds) {
      const existingRolePerm = await prisma.ulogeDopustenja.findUnique({
        where: {
          UlogaID_DopustenjeID: {
            UlogaID: ulogaId,
            DopustenjeID: record.DopustenjeID,
          },
        },
      });

      if (!existingRolePerm) {
        await prisma.ulogeDopustenja.create({
          data: {
            UlogaID: ulogaId,
            DopustenjeID: record.DopustenjeID,
          },
        });
      }
    }

    const existingUserOverride = await prisma.korisniciDopustenja.findUnique({
      where: {
        KorisnikID_DopustenjeID: {
          KorisnikID: adminUser.KorisnikID,
          DopustenjeID: record.DopustenjeID,
        },
      },
    });

    if (existingUserOverride && !existingUserOverride.Dozvoljeno) {
      await prisma.korisniciDopustenja.update({
        where: {
          KorisnikID_DopustenjeID: {
            KorisnikID: adminUser.KorisnikID,
            DopustenjeID: record.DopustenjeID,
          },
        },
        data: { Dozvoljeno: true },
      });
    }

    console.log(`Synced permission: ${perm.Kod} (ID: ${record.DopustenjeID})`);
  }

  console.log(
    `Assigned all finansije permissions to admin (KorisnikID: ${adminUser.KorisnikID}, UlogaIDs: ${roleIds.join(", ")})`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
