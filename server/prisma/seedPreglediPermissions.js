import prisma from "../src/config/prisma.js";

const PERMISSIONS = [
  {
    Kod: "pregledi.view",
    Naziv: "Pregled pregleda",
    Opis: "Pregled stomatoloških pregleda i evidentiranih tretmana.",
  },
  {
    Kod: "pregledi.create",
    Naziv: "Kreiranje pregleda",
    Opis: "Otvaranje novih stomatoloških pregleda iz termina ili samostalno.",
  },
  {
    Kod: "pregledi.update",
    Naziv: "Uređivanje pregleda i tretmana",
    Opis: "Dodavanje tretmana, napomena i završavanje pregleda.",
  },
  {
    Kod: "pregledi.cancel",
    Naziv: "Storniranje pregleda",
    Opis: "Storniranje pregleda koji nemaju aktivan račun.",
  },
  {
    Kod: "finansije.discount",
    Naziv: "Odobravanje popusta",
    Opis: "Dodavanje popusta po stavkama ili na kompletan račun.",
  },
];

async function main() {
  const adminRoles = await prisma.uloge.findMany({
    where: {
      Naziv: { in: ["Administrator", "Admin"] },
    },
    select: { UlogaID: true, Naziv: true },
  });

  const adminUsers = await prisma.korisnici.findMany({
    where: {
      OR: [
        { KorisnickoIme: "admin" },
        { Email: "admin@dentacore.local" },
        { UlogaID: { in: adminRoles.map((r) => r.UlogaID) } },
      ],
    },
    include: {
      KorisniciUloge: { select: { UlogaID: true } },
    },
  });

  const roleIds = new Set(adminRoles.map((r) => r.UlogaID));
  for (const user of adminUsers) {
    if (user.UlogaID) roleIds.add(user.UlogaID);
    for (const ku of user.KorisniciUloge) {
      roleIds.add(ku.UlogaID);
    }
  }

  for (const perm of PERMISSIONS) {
    const record = await prisma.dopustenja.upsert({
      where: { Kod: perm.Kod },
      update: { Naziv: perm.Naziv, Opis: perm.Opis },
      create: perm,
    });

    for (const ulogaId of roleIds) {
      const existing = await prisma.ulogeDopustenja.findUnique({
        where: {
          UlogaID_DopustenjeID: {
            UlogaID: ulogaId,
            DopustenjeID: record.DopustenjeID,
          },
        },
      });
      if (!existing) {
        await prisma.ulogeDopustenja.create({
          data: {
            UlogaID: ulogaId,
            DopustenjeID: record.DopustenjeID,
          },
        });
      }
    }

    for (const user of adminUsers) {
      const override = await prisma.korisniciDopustenja.findUnique({
        where: {
          KorisnikID_DopustenjeID: {
            KorisnikID: user.KorisnikID,
            DopustenjeID: record.DopustenjeID,
          },
        },
      });
      if (override && !override.Dozvoljeno) {
        await prisma.korisniciDopustenja.update({
          where: {
            KorisnikID_DopustenjeID: {
              KorisnikID: user.KorisnikID,
              DopustenjeID: record.DopustenjeID,
            },
          },
          data: { Dozvoljeno: true },
        });
      }
    }

    console.log(`Synced permission: ${perm.Kod} (ID: ${record.DopustenjeID})`);
  }

  console.log(
    `Assigned permissions to Administrator role(s): ${[...roleIds].join(", ")}`,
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
