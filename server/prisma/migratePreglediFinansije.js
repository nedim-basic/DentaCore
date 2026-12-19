import prisma from "../src/config/prisma.js";

const statements = [
  // 1. Racuni: Medjuzbir and discount columns
  `IF COL_LENGTH(N'dbo.Racuni', N'Medjuzbir') IS NULL
   BEGIN
     ALTER TABLE dbo.Racuni ADD Medjuzbir DECIMAL(10,2) NOT NULL CONSTRAINT DF_Racuni_Medjuzbir DEFAULT 0;
   END`,
  `UPDATE dbo.Racuni SET Medjuzbir = UkupanIznos WHERE Medjuzbir = 0 AND UkupanIznos > 0`,
  `IF COL_LENGTH(N'dbo.Racuni', N'PopustTip') IS NULL
   BEGIN
     ALTER TABLE dbo.Racuni ADD PopustTip NVARCHAR(15) NULL;
   END`,
  `IF COL_LENGTH(N'dbo.Racuni', N'PopustVrijednost') IS NULL
   BEGIN
     ALTER TABLE dbo.Racuni ADD PopustVrijednost DECIMAL(10,2) NOT NULL CONSTRAINT DF_Racuni_PopustVrijednost DEFAULT 0;
   END`,
  `IF COL_LENGTH(N'dbo.Racuni', N'PopustIznos') IS NULL
   BEGIN
     ALTER TABLE dbo.Racuni ADD PopustIznos DECIMAL(10,2) NOT NULL CONSTRAINT DF_Racuni_PopustIznos DEFAULT 0;
   END`,

  // 2. Racuni indexes on PregledID & TerminID
  `IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Racuni_Pregled' AND object_id = OBJECT_ID(N'dbo.Racuni'))
   BEGIN
     CREATE INDEX IX_Racuni_Pregled ON dbo.Racuni(PregledID);
   END`,
  `IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Racuni_Termin' AND object_id = OBJECT_ID(N'dbo.Racuni'))
   BEGIN
     CREATE INDEX IX_Racuni_Termin ON dbo.Racuni(TerminID);
   END`,

  // 3. StavkeRacuna: TretmanID + discount columns + updated PERSISTED computed Iznos
  `IF COL_LENGTH(N'dbo.StavkeRacuna', N'TretmanID') IS NULL
   BEGIN
     ALTER TABLE dbo.StavkeRacuna ADD TretmanID INT NULL;
   END`,
  `IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = N'FK_StavkeRacuna_Tretmani')
   BEGIN
     ALTER TABLE dbo.StavkeRacuna
     ADD CONSTRAINT FK_StavkeRacuna_Tretmani FOREIGN KEY (TretmanID) REFERENCES dbo.Tretmani(TretmanID);
   END`,
  `IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_StavkeRacuna_Tretman' AND object_id = OBJECT_ID(N'dbo.StavkeRacuna'))
   BEGIN
     CREATE INDEX IX_StavkeRacuna_Tretman ON dbo.StavkeRacuna(TretmanID);
   END`,
  `IF COL_LENGTH(N'dbo.StavkeRacuna', N'PopustTip') IS NULL
   BEGIN
     ALTER TABLE dbo.StavkeRacuna ADD PopustTip NVARCHAR(15) NULL;
   END`,
  `IF COL_LENGTH(N'dbo.StavkeRacuna', N'PopustVrijednost') IS NULL
   BEGIN
     ALTER TABLE dbo.StavkeRacuna ADD PopustVrijednost DECIMAL(10,2) NOT NULL CONSTRAINT DF_StavkeRacuna_PopustVrijednost DEFAULT 0;
   END`,
  `IF COL_LENGTH(N'dbo.StavkeRacuna', N'PopustIznos') IS NULL
   BEGIN
     ALTER TABLE dbo.StavkeRacuna ADD PopustIznos DECIMAL(10,2) NOT NULL CONSTRAINT DF_StavkeRacuna_PopustIznos DEFAULT 0;
   END`,
  `IF EXISTS (
     SELECT 1 FROM sys.computed_columns
     WHERE object_id = OBJECT_ID(N'dbo.StavkeRacuna')
       AND name = N'Iznos'
       AND definition NOT LIKE N'%PopustIznos%'
   )
   BEGIN
     ALTER TABLE dbo.StavkeRacuna DROP COLUMN Iznos;
     ALTER TABLE dbo.StavkeRacuna ADD Iznos AS (CONVERT(DECIMAL(12,2), (Kolicina * JedinicnaCijena) - PopustIznos)) PERSISTED;
   END`,
];

async function main() {
  for (const sql of statements) {
    await prisma.$executeRawUnsafe(sql);
  }
  console.log("Migration completed successfully: Racuni & StavkeRacuna updated.");
}

main()
  .catch((err) => {
    console.error("Migration failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
