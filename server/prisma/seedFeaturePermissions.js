import prisma from "../src/config/prisma.js";

const PERMISSIONS = [
  ["zaposlenici.view", "Pregled zaposlenika"],
  ["zaposlenici.create", "Dodavanje zaposlenika"],
  ["zaposlenici.update", "Uređivanje zaposlenika"],
  ["zaposlenici.deactivate", "Deaktiviranje zaposlenika"],
  ["smjene.view", "Pregled smjena"],
  ["smjene.create", "Kreiranje smjena"],
  ["smjene.update", "Uređivanje smjena"],
  ["smjene.delete", "Brisanje smjena"],
  ["medicinski_kartoni.view", "Pregled medicinskih kartona"],
  ["medicinski_kartoni.update", "Uređivanje medicinskih kartona"],
].map(([Kod, Naziv]) => ({
  Kod,
  Naziv,
  Opis: Naziv,
}));

async function main() {
  const administratorRoles = await prisma.uloge.findMany({
    where: { Naziv: "Administrator" },
    select: { UlogaID: true },
  });

  for (const permission of PERMISSIONS) {
    const record = await prisma.dopustenja.upsert({
      where: { Kod: permission.Kod },
      update: { Naziv: permission.Naziv, Opis: permission.Opis },
      create: permission,
    });

    for (const { UlogaID } of administratorRoles) {
      await prisma.ulogeDopustenja.upsert({
        where: {
          UlogaID_DopustenjeID: {
            UlogaID,
            DopustenjeID: record.DopustenjeID,
          },
        },
        update: {},
        create: { UlogaID, DopustenjeID: record.DopustenjeID },
      });
    }
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
