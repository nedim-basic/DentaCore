/*
    DentaCore - kompletna testna baza podataka
    Platforma: Microsoft SQL Server
    Namjena: razvoj i demonstracija (iskljucivo sintetski podaci)
    Jezik: bosanski / lokalni format, valuta: KM

    Upute:
      1. Otvorite SQL Server Management Studio (SSMS).
      2. Povezite se na instancu SQL Servera koristeci Windows Authentication.
      3. Otvorite ovaj fajl i pokrenite cijelu skriptu (F5).
      4. U SSMS-u osvjezite Databases i provjerite bazu DentaCore.

    Napomena:
      - Skripta kreira bazu DentaCore ako ne postoji.
      - Tabele kreira ako ne postoje.
      - Pocetni podaci se unose samo ako je tabela Pacijenti prazna.
      - Lozinke su DEMO PLACEHOLDERI, nisu stvarni hash-evi za autentifikaciju.
      - Svi pacijenti i ostali podaci su izmisljeni.
*/

IF DB_ID(N'DentaCore') IS NULL
BEGIN
    CREATE DATABASE DentaCore;
END
GO

USE DentaCore;
GO

/* =========================
   1. SIFARNICI I KORISNICI
   ========================= */

IF OBJECT_ID(N'dbo.Uloge', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Uloge (
        UlogaID INT IDENTITY(1,1) PRIMARY KEY,
        Naziv NVARCHAR(50) NOT NULL UNIQUE,
        Opis NVARCHAR(250) NULL
    );
END
GO

IF OBJECT_ID(N'dbo.Zaposlenici', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Zaposlenici (
        ZaposlenikID INT IDENTITY(1,1) PRIMARY KEY,
        Ime NVARCHAR(60) NOT NULL,
        Prezime NVARCHAR(60) NOT NULL,
        Pozicija NVARCHAR(80) NOT NULL,
        Telefon NVARCHAR(30) NULL,
        Email NVARCHAR(120) NULL UNIQUE,
        DatumZaposlenja DATE NOT NULL,
        Aktivan BIT NOT NULL CONSTRAINT DF_Zaposlenici_Aktivan DEFAULT 1
    );
END
GO

IF OBJECT_ID(N'dbo.Korisnici', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Korisnici (
        KorisnikID INT IDENTITY(1,1) PRIMARY KEY,
        ZaposlenikID INT NULL,
        UlogaID INT NOT NULL,
        KorisnickoIme NVARCHAR(60) NOT NULL UNIQUE,
        Email NVARCHAR(120) NOT NULL UNIQUE,
        LozinkaHash NVARCHAR(255) NOT NULL,
        Aktivan BIT NOT NULL CONSTRAINT DF_Korisnici_Aktivan DEFAULT 1,
        DatumKreiranja DATETIME2 NOT NULL CONSTRAINT DF_Korisnici_Datum DEFAULT SYSDATETIME(),
        CONSTRAINT FK_Korisnici_Zaposlenici FOREIGN KEY (ZaposlenikID) REFERENCES dbo.Zaposlenici(ZaposlenikID),
        CONSTRAINT FK_Korisnici_Uloge FOREIGN KEY (UlogaID) REFERENCES dbo.Uloge(UlogaID)
    );
END
GO

IF OBJECT_ID(N'dbo.Pacijenti', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Pacijenti (
        PacijentID INT IDENTITY(1,1) PRIMARY KEY,
        Ime NVARCHAR(60) NOT NULL,
        Prezime NVARCHAR(60) NOT NULL,
        DatumRodjenja DATE NOT NULL,
        Spol CHAR(1) NOT NULL CHECK (Spol IN ('M','Z')),
        Telefon NVARCHAR(30) NOT NULL,
        Email NVARCHAR(120) NULL,
        Adresa NVARCHAR(160) NULL,
        Grad NVARCHAR(80) NOT NULL CONSTRAINT DF_Pacijenti_Grad DEFAULT N'Zenica',
        DatumRegistracije DATE NOT NULL CONSTRAINT DF_Pacijenti_Registracija DEFAULT CONVERT(date, GETDATE()),
        Napomena NVARCHAR(500) NULL,
        Aktivan BIT NOT NULL CONSTRAINT DF_Pacijenti_Aktivan DEFAULT 1
    );
END
GO

IF OBJECT_ID(N'dbo.Usluge', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Usluge (
        UslugaID INT IDENTITY(1,1) PRIMARY KEY,
        Naziv NVARCHAR(120) NOT NULL UNIQUE,
        Opis NVARCHAR(300) NULL,
        TrajanjeMinuta SMALLINT NOT NULL CHECK (TrajanjeMinuta > 0),
        Cijena DECIMAL(10,2) NOT NULL CHECK (Cijena >= 0),
        Aktivna BIT NOT NULL CONSTRAINT DF_Usluge_Aktivna DEFAULT 1
    );
END
GO

IF OBJECT_ID(N'dbo.Dobavljaci', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Dobavljaci (
        DobavljacID INT IDENTITY(1,1) PRIMARY KEY,
        Naziv NVARCHAR(140) NOT NULL,
        KontaktOsoba NVARCHAR(120) NULL,
        Telefon NVARCHAR(30) NULL,
        Email NVARCHAR(120) NULL,
        Adresa NVARCHAR(180) NULL,
        Grad NVARCHAR(80) NULL
    );
END
GO

IF OBJECT_ID(N'dbo.Zalihe', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Zalihe (
        ArtikalID INT IDENTITY(1,1) PRIMARY KEY,
        DobavljacID INT NULL,
        Naziv NVARCHAR(140) NOT NULL,
        Kategorija NVARCHAR(80) NOT NULL,
        JedinicaMjere NVARCHAR(30) NOT NULL,
        Kolicina DECIMAL(10,2) NOT NULL CONSTRAINT DF_Zalihe_Kolicina DEFAULT 0 CHECK (Kolicina >= 0),
        MinimalnaKolicina DECIMAL(10,2) NOT NULL CONSTRAINT DF_Zalihe_Min DEFAULT 1 CHECK (MinimalnaKolicina >= 0),
        NabavnaCijena DECIMAL(10,2) NOT NULL CHECK (NabavnaCijena >= 0),
        DatumIsteka DATE NULL,
        CONSTRAINT FK_Zalihe_Dobavljaci FOREIGN KEY (DobavljacID) REFERENCES dbo.Dobavljaci(DobavljacID)
    );
END
GO

/* =========================
   2. RADNO VRIJEME I TERMINI
   ========================= */

IF OBJECT_ID(N'dbo.Smjene', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Smjene (
        SmjenaID INT IDENTITY(1,1) PRIMARY KEY,
        ZaposlenikID INT NOT NULL,
        Datum DATE NOT NULL,
        Pocetak TIME(0) NOT NULL,
        Kraj TIME(0) NOT NULL,
        Napomena NVARCHAR(250) NULL,
        CONSTRAINT FK_Smjene_Zaposlenici FOREIGN KEY (ZaposlenikID) REFERENCES dbo.Zaposlenici(ZaposlenikID),
        CONSTRAINT CK_Smjene_Vrijeme CHECK (Kraj > Pocetak)
    );
END
GO

IF OBJECT_ID(N'dbo.Termini', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Termini (
        TerminID INT IDENTITY(1,1) PRIMARY KEY,
        PacijentID INT NOT NULL,
        ZaposlenikID INT NOT NULL,
        UslugaID INT NOT NULL,
        Pocetak DATETIME2 NOT NULL,
        Kraj DATETIME2 NOT NULL,
        Status NVARCHAR(25) NOT NULL CHECK (Status IN (N'Zakazan',N'Potvrdjen',N'Zavrsen',N'Otkazan',N'Nije dosao')),
        RazlogPosjete NVARCHAR(300) NULL,
        Napomena NVARCHAR(500) NULL,
        DatumKreiranja DATETIME2 NOT NULL CONSTRAINT DF_Termini_Datum DEFAULT SYSDATETIME(),
        CONSTRAINT FK_Termini_Pacijenti FOREIGN KEY (PacijentID) REFERENCES dbo.Pacijenti(PacijentID),
        CONSTRAINT FK_Termini_Zaposlenici FOREIGN KEY (ZaposlenikID) REFERENCES dbo.Zaposlenici(ZaposlenikID),
        CONSTRAINT FK_Termini_Usluge FOREIGN KEY (UslugaID) REFERENCES dbo.Usluge(UslugaID),
        CONSTRAINT CK_Termini_Vrijeme CHECK (Kraj > Pocetak)
    );
END
GO

/* =========================
   3. MEDICINSKA EVIDENCIJA
   ========================= */

IF OBJECT_ID(N'dbo.MedicinskiKartoni', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.MedicinskiKartoni (
        KartonID INT IDENTITY(1,1) PRIMARY KEY,
        PacijentID INT NOT NULL UNIQUE,
        KrvnaGrupa NVARCHAR(5) NULL,
        Alergije NVARCHAR(500) NULL,
        HronicneBolesti NVARCHAR(500) NULL,
        Terapija NVARCHAR(500) NULL,
        Napomena NVARCHAR(1000) NULL,
        DatumAzuriranja DATETIME2 NOT NULL CONSTRAINT DF_Kartoni_Datum DEFAULT SYSDATETIME(),
        CONSTRAINT FK_Kartoni_Pacijenti FOREIGN KEY (PacijentID) REFERENCES dbo.Pacijenti(PacijentID)
    );
END
GO

IF OBJECT_ID(N'dbo.Dijagnoze', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Dijagnoze (
        DijagnozaID INT IDENTITY(1,1) PRIMARY KEY,
        Sifra NVARCHAR(20) NOT NULL UNIQUE,
        Naziv NVARCHAR(160) NOT NULL,
        Opis NVARCHAR(400) NULL
    );
END
GO

IF OBJECT_ID(N'dbo.StanjeZuba', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.StanjeZuba (
        StanjeZubaID INT IDENTITY(1,1) PRIMARY KEY,
        PacijentID INT NOT NULL,
        OznakaZuba NVARCHAR(5) NOT NULL,
        Status NVARCHAR(40) NOT NULL CHECK (Status IN (N'Zdrav',N'Karijes',N'Plomba',N'Krunica',N'Nedostaje',N'Za lijecenje')),
        Napomena NVARCHAR(300) NULL,
        DatumPregleda DATE NOT NULL,
        CONSTRAINT FK_StanjeZuba_Pacijenti FOREIGN KEY (PacijentID) REFERENCES dbo.Pacijenti(PacijentID),
        CONSTRAINT UQ_StanjeZuba_Pacijent_Zub UNIQUE (PacijentID, OznakaZuba)
    );
END
GO

IF OBJECT_ID(N'dbo.Tretmani', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Tretmani (
        TretmanID INT IDENTITY(1,1) PRIMARY KEY,
        PacijentID INT NOT NULL,
        ZaposlenikID INT NOT NULL,
        TerminID INT NULL,
        DijagnozaID INT NULL,
        UslugaID INT NOT NULL,
        Datum DATE NOT NULL,
        ZubOznaka NVARCHAR(10) NULL,
        Opis NVARCHAR(500) NULL,
        Cijena DECIMAL(10,2) NOT NULL CHECK (Cijena >= 0),
        Status NVARCHAR(25) NOT NULL CHECK (Status IN (N'Planiran',N'U toku',N'Zavrsen',N'Prekinut')),
        CONSTRAINT FK_Tretmani_Pacijenti FOREIGN KEY (PacijentID) REFERENCES dbo.Pacijenti(PacijentID),
        CONSTRAINT FK_Tretmani_Zaposlenici FOREIGN KEY (ZaposlenikID) REFERENCES dbo.Zaposlenici(ZaposlenikID),
        CONSTRAINT FK_Tretmani_Termini FOREIGN KEY (TerminID) REFERENCES dbo.Termini(TerminID),
        CONSTRAINT FK_Tretmani_Dijagnoze FOREIGN KEY (DijagnozaID) REFERENCES dbo.Dijagnoze(DijagnozaID),
        CONSTRAINT FK_Tretmani_Usluge FOREIGN KEY (UslugaID) REFERENCES dbo.Usluge(UslugaID)
    );
END
GO

/* =========================
   4. FINANSIJE
   ========================= */

IF OBJECT_ID(N'dbo.Racuni', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Racuni (
        RacunID INT IDENTITY(1,1) PRIMARY KEY,
        PacijentID INT NOT NULL,
        TerminID INT NULL,
        BrojRacuna NVARCHAR(30) NOT NULL UNIQUE,
        DatumIzdavanja DATE NOT NULL,
        RokPlacanja DATE NULL,
        UkupanIznos DECIMAL(10,2) NOT NULL CHECK (UkupanIznos >= 0),
        Status NVARCHAR(20) NOT NULL CHECK (Status IN (N'Neplacen',N'Djelimicno placen',N'Plaćen',N'Ponisten')),
        Napomena NVARCHAR(300) NULL,
        CONSTRAINT FK_Racuni_Pacijenti FOREIGN KEY (PacijentID) REFERENCES dbo.Pacijenti(PacijentID),
        CONSTRAINT FK_Racuni_Termini FOREIGN KEY (TerminID) REFERENCES dbo.Termini(TerminID)
    );
END
GO

IF OBJECT_ID(N'dbo.StavkeRacuna', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.StavkeRacuna (
        StavkaID INT IDENTITY(1,1) PRIMARY KEY,
        RacunID INT NOT NULL,
        UslugaID INT NULL,
        Opis NVARCHAR(180) NOT NULL,
        Kolicina DECIMAL(8,2) NOT NULL CHECK (Kolicina > 0),
        JedinicnaCijena DECIMAL(10,2) NOT NULL CHECK (JedinicnaCijena >= 0),
        Iznos AS (CONVERT(DECIMAL(12,2), Kolicina * JedinicnaCijena)) PERSISTED,
        CONSTRAINT FK_StavkeRacuna_Racuni FOREIGN KEY (RacunID) REFERENCES dbo.Racuni(RacunID),
        CONSTRAINT FK_StavkeRacuna_Usluge FOREIGN KEY (UslugaID) REFERENCES dbo.Usluge(UslugaID)
    );
END
GO

IF OBJECT_ID(N'dbo.Placanja', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Placanja (
        PlacanjeID INT IDENTITY(1,1) PRIMARY KEY,
        RacunID INT NOT NULL,
        DatumPlacanja DATETIME2 NOT NULL,
        Iznos DECIMAL(10,2) NOT NULL CHECK (Iznos > 0),
        NacinPlacanja NVARCHAR(30) NOT NULL CHECK (NacinPlacanja IN (N'Gotovina',N'Kartica',N'Bankovni transfer')),
        Referenca NVARCHAR(80) NULL,
        CONSTRAINT FK_Placanja_Racuni FOREIGN KEY (RacunID) REFERENCES dbo.Racuni(RacunID)
    );
END
GO

/* =========================
   5. PROMET ZALIHA
   ========================= */

IF OBJECT_ID(N'dbo.PrometZaliha', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.PrometZaliha (
        PrometID INT IDENTITY(1,1) PRIMARY KEY,
        ArtikalID INT NOT NULL,
        KorisnikID INT NULL,
        Datum DATETIME2 NOT NULL CONSTRAINT DF_PrometZaliha_Datum DEFAULT SYSDATETIME(),
        Tip NVARCHAR(20) NOT NULL CHECK (Tip IN (N'Ulaz',N'Izlaz',N'Korekcija')),
        Kolicina DECIMAL(10,2) NOT NULL CHECK (Kolicina > 0),
        Napomena NVARCHAR(250) NULL,
        CONSTRAINT FK_PrometZaliha_Zalihe FOREIGN KEY (ArtikalID) REFERENCES dbo.Zalihe(ArtikalID),
        CONSTRAINT FK_PrometZaliha_Korisnici FOREIGN KEY (KorisnikID) REFERENCES dbo.Korisnici(KorisnikID)
    );
END
GO

/* Indeksi za najcesce pretrage */
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Termini_Pocetak' AND object_id = OBJECT_ID(N'dbo.Termini'))
    CREATE INDEX IX_Termini_Pocetak ON dbo.Termini(Pocetak);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Termini_Pacijent' AND object_id = OBJECT_ID(N'dbo.Termini'))
    CREATE INDEX IX_Termini_Pacijent ON dbo.Termini(PacijentID);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Racuni_Pacijent' AND object_id = OBJECT_ID(N'dbo.Racuni'))
    CREATE INDEX IX_Racuni_Pacijent ON dbo.Racuni(PacijentID);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Pacijenti_Prezime' AND object_id = OBJECT_ID(N'dbo.Pacijenti'))
    CREATE INDEX IX_Pacijenti_Prezime ON dbo.Pacijenti(Prezime, Ime);
GO

/* =========================
   6. TESTNI PODACI
   Podaci se unose samo u praznu bazu.
   ========================= */

IF NOT EXISTS (SELECT 1 FROM dbo.Pacijenti)
BEGIN
    SET IDENTITY_INSERT dbo.Uloge ON;
    INSERT INTO dbo.Uloge (UlogaID, Naziv, Opis) VALUES
    (1,N'Administrator',N'Puni pristup sistemu'),
    (2,N'Stomatolog',N'Rad sa pacijentima, terminima i tretmanima'),
    (3,N'Recepcija',N'Upravljanje pacijentima i terminima'),
    (4,N'Medicinska sestra',N'Podrska stomatoloskom timu');
    SET IDENTITY_INSERT dbo.Uloge OFF;

    SET IDENTITY_INSERT dbo.Zaposlenici ON;
    INSERT INTO dbo.Zaposlenici
        (ZaposlenikID,Ime,Prezime,Pozicija,Telefon,Email,DatumZaposlenja,Aktivan) VALUES
    (1,N'Amar',N'Kovacevic',N'Doktor stomatologije',N'061-111-201',N'amar.kovacevic@dentacore.local','2022-03-01',1),
    (2,N'Lejla',N'Hadzic',N'Specijalista oralne hirurgije',N'061-111-202',N'lejla.hadzic@dentacore.local','2021-06-15',1),
    (3,N'Adnan',N'Mujic',N'Doktor stomatologije',N'061-111-203',N'adnan.mujic@dentacore.local','2023-02-10',1),
    (4,N'Merima',N'Basic',N'Medicinska sestra',N'061-111-204',N'merima.basic@dentacore.local','2023-09-01',1),
    (5,N'Sara',N'Delic',N'Recepcionar',N'061-111-205',N'sara.delic@dentacore.local','2024-01-15',1);
    SET IDENTITY_INSERT dbo.Zaposlenici OFF;

    SET IDENTITY_INSERT dbo.Korisnici ON;
    INSERT INTO dbo.Korisnici
        (KorisnikID,ZaposlenikID,UlogaID,KorisnickoIme,Email,LozinkaHash,Aktivan) VALUES
    (1,5,1,N'admin',N'admin@dentacore.local',N'REPLACE_WITH_BCRYPT_HASH',1),
    (2,1,2,N'amar.k',N'amar.kovacevic@dentacore.local',N'REPLACE_WITH_BCRYPT_HASH',1),
    (3,2,2,N'lejla.h',N'lejla.hadzic@dentacore.local',N'REPLACE_WITH_BCRYPT_HASH',1),
    (4,3,2,N'adnan.m',N'adnan.mujic@dentacore.local',N'REPLACE_WITH_BCRYPT_HASH',1),
    (5,4,4,N'merima.b',N'merima.basic@dentacore.local',N'REPLACE_WITH_BCRYPT_HASH',1);
    SET IDENTITY_INSERT dbo.Korisnici OFF;

    SET IDENTITY_INSERT dbo.Pacijenti ON;
    INSERT INTO dbo.Pacijenti
        (PacijentID,Ime,Prezime,DatumRodjenja,Spol,Telefon,Email,Adresa,Grad,DatumRegistracije,Napomena,Aktivan) VALUES
    (1,N'Ajla',N'Selimovic','1998-04-12','Z',N'061-222-001',N'ajla.selimovic@example.test',N'Crkvice 12',N'Zenica','2025-01-10',NULL,1),
    (2,N'Emir',N'Halilovic','1987-09-23','M',N'061-222-002',N'emir.halilovic@example.test',N'Blatusa 8',N'Zenica','2025-01-12',NULL,1),
    (3,N'Amna',N'Dedic','2001-02-05','Z',N'061-222-003',N'amna.dedic@example.test',N'Radakovo 31',N'Zenica','2025-01-15',N'Alergija na penicilin',1),
    (4,N'Harun',N'Imamovic','1979-11-18','M',N'061-222-004',N'harun.imamovic@example.test',N'Centar 4',N'Zenica','2025-01-20',NULL,1),
    (5,N'Lejla',N'Kadic','1995-06-30','Z',N'061-222-005',N'lejla.kadic@example.test',N'Zmaja od Bosne 19',N'Zenica','2025-02-02',NULL,1),
    (6,N'Faruk',N'Bajric','1990-01-14','M',N'061-222-006',N'faruk.bajric@example.test',N'Crkvice 44',N'Zenica','2025-02-08',NULL,1),
    (7,N'Melisa',N'Avdic','1983-07-09','Z',N'061-222-007',N'melisa.avdic@example.test',N'Radakovo 5',N'Zenica','2025-02-11',N'Kontrolni pregled svakih 6 mjeseci',1),
    (8,N'Kerim',N'Osmanovic','2004-12-21','M',N'061-222-008',N'kerim.osmanovic@example.test',N'Blatusa 22',N'Zenica','2025-02-18',NULL,1),
    (9,N'Emina',N'Smajic','1975-03-17','Z',N'061-222-009',N'emina.smajic@example.test',N'Centar 17',N'Zenica','2025-03-01',NULL,1),
    (10,N'Adis',N'Kurtovic','1992-08-26','M',N'061-222-010',N'adis.kurtovic@example.test',N'Crkvice 7',N'Zenica','2025-03-05',NULL,1),
    (11,N'Naida',N'Beganovic','1989-05-03','Z',N'061-222-011',N'naida.beganovic@example.test',N'Radakovo 18',N'Zenica','2025-03-12',NULL,1),
    (12,N'Tarik',N'Basic','1999-10-11','M',N'061-222-012',N'tarik.basic@example.test',N'Centar 29',N'Zenica','2025-03-18',NULL,1),
    (13,N'Jasmina',N'Zukic','1968-02-28','Z',N'061-222-013',N'jasmina.zukic@example.test',N'Blatusa 11',N'Zenica','2025-04-02',N'Povisen krvni pritisak',1),
    (14,N'Belmin',N'Hasanovic','2002-06-16','M',N'061-222-014',N'belmin.hasanovic@example.test',N'Crkvice 51',N'Zenica','2025-04-10',NULL,1),
    (15,N'Lamija',N'Kovacevic','1996-09-07','Z',N'061-222-015',N'lamija.kovacevic@example.test',N'Radakovo 40',N'Zenica','2025-04-14',NULL,1),
    (16,N'Kenan',N'Mehic','1981-12-02','M',N'061-222-016',N'kenan.mehic@example.test',N'Centar 2',N'Zenica','2025-05-01',NULL,1),
    (17,N'Una',N'Muratovic','2005-04-25','Z',N'061-222-017',N'una.muratovic@example.test',N'Blatusa 36',N'Zenica','2025-05-08',NULL,1),
    (18,N'Edin',N'Kreso','1972-07-19','M',N'061-222-018',N'edin.kreso@example.test',N'Crkvice 9',N'Zenica','2025-05-15',N'Pacemaker - obavezna konsultacija prije zahvata',1),
    (19,N'Anesa',N'Pasic','1993-01-29','Z',N'061-222-019',N'anesa.pasic@example.test',N'Radakovo 12',N'Zenica','2025-05-21',NULL,1),
    (20,N'Faris',N'Dzafic','1985-11-06','M',N'061-222-020',N'faris.dzafic@example.test',N'Centar 33',N'Zenica','2025-06-03',NULL,1);
    SET IDENTITY_INSERT dbo.Pacijenti OFF;

    SET IDENTITY_INSERT dbo.Usluge ON;
    INSERT INTO dbo.Usluge (UslugaID,Naziv,Opis,TrajanjeMinuta,Cijena,Aktivna) VALUES
    (1,N'Kontrolni pregled',N'Pregled stanja zuba i usne supljine',20,20.00,1),
    (2,N'Prvi pregled',N'Inicijalni pregled i plan terapije',30,30.00,1),
    (3,N'Uklanjanje kamenca',N'Ultrazvucno uklanjanje zubnog kamenca',40,50.00,1),
    (4,N'Poliranje zuba',N'Poliranje i zavrsna obrada',20,25.00,1),
    (5,N'Bijela plomba - jednoplosna',N'Kompozitni ispun jedne plohe',40,60.00,1),
    (6,N'Bijela plomba - viseplosna',N'Kompozitni ispun vise ploha',50,85.00,1),
    (7,N'Lijecenje kanala',N'Endodontski tretman zuba',90,180.00,1),
    (8,N'Vadjenje zuba',N'Jednostavna ekstrakcija zuba',40,70.00,1),
    (9,N'Komplikovano vadjenje',N'Komplikovana ekstrakcija',60,130.00,1),
    (10,N'RTG snimak',N'Intraoralni rendgenski snimak',10,15.00,1),
    (11,N'Izbjeljivanje zuba',N'Profesionalno izbjeljivanje',90,250.00,1),
    (12,N'Krunica - konsultacija',N'Pregled i priprema plana protetike',30,35.00,1);
    SET IDENTITY_INSERT dbo.Usluge OFF;

    SET IDENTITY_INSERT dbo.Dobavljaci ON;
    INSERT INTO dbo.Dobavljaci (DobavljacID,Naziv,KontaktOsoba,Telefon,Email,Adresa,Grad) VALUES
    (1,N'Dental Trade BiH',N'Vedran Topic',N'033-555-101',N'prodaja@dentaltrade.example.test',N'Industrijska 10',N'Sarajevo'),
    (2,N'OrtoDent Supply',N'Maja Filipovic',N'032-555-102',N'info@ortodent.example.test',N'Poslovna zona 3',N'Zenica'),
    (3,N'MediPro Dental',N'Adnan Sabanovic',N'035-555-103',N'narudzbe@medipro.example.test',N'Tuzlanska 8',N'Tuzla'),
    (4,N'BioDent Materijali',N'Ivana Maric',N'036-555-104',N'kontakt@biodent.example.test',N'Bulevar 21',N'Mostar');
    SET IDENTITY_INSERT dbo.Dobavljaci OFF;

    SET IDENTITY_INSERT dbo.Zalihe ON;
    INSERT INTO dbo.Zalihe
        (ArtikalID,DobavljacID,Naziv,Kategorija,JedinicaMjere,Kolicina,MinimalnaKolicina,NabavnaCijena,DatumIsteka) VALUES
    (1,1,N'Kompozitni materijal A2',N'Plombirni materijal',N'sprica',8,3,32.50,'2027-10-31'),
    (2,1,N'Kompozitni materijal A3',N'Plombirni materijal',N'sprica',5,3,32.50,'2027-08-31'),
    (3,2,N'Anestetik artikain',N'Anestetik',N'pakovanje',12,5,28.00,'2027-05-31'),
    (4,2,N'Lidokain sprej',N'Anestetik',N'boca',3,2,18.00,'2027-04-30'),
    (5,3,N'Rukavice nitrilne M',N'Zastitna oprema',N'kutija',15,5,12.00,'2029-01-31'),
    (6,3,N'Zastitne maske',N'Zastitna oprema',N'kutija',9,4,8.50,'2028-12-31'),
    (7,1,N'Sterilne gaze',N'Potrosni materijal',N'pakovanje',20,5,4.20,'2028-06-30'),
    (8,4,N'Endodontske iglice',N'Endodoncija',N'pakovanje',4,3,22.00,'2028-03-31'),
    (9,4,N'Papirni poeni',N'Endodoncija',N'pakovanje',7,3,14.50,'2028-02-29'),
    (10,2,N'Sredstvo za dezinfekciju',N'Dezinfekcija',N'litar',6,2,16.00,'2028-11-30'),
    (11,3,N'Sisaljke za jednokratnu upotrebu',N'Potrosni materijal',N'pakovanje',2,4,9.50,'2029-05-31'),
    (12,1,N'Zubni konac',N'Higijena',N'komad',18,5,2.80,NULL);
    SET IDENTITY_INSERT dbo.Zalihe OFF;

    SET IDENTITY_INSERT dbo.Dijagnoze ON;
    INSERT INTO dbo.Dijagnoze (DijagnozaID,Sifra,Naziv,Opis) VALUES
    (1,N'K02.1',N'Karijes dentina',N'Karijes koji zahvata dentin'),
    (2,N'K03.6',N'Naslage na zubima',N'Zubni kamenac i druge naslage'),
    (3,N'K04.0',N'Pulpitis',N'Upala zubne pulpe'),
    (4,N'K05.1',N'Hronicni gingivitis',N'Hronicna upala desni'),
    (5,N'K08.1',N'Gubitak zuba',N'Gubitak zuba usljed povrede ili bolesti'),
    (6,N'Z01.2',N'Rutinski stomatoloski pregled',N'Pregled i procjena oralnog zdravlja');
    SET IDENTITY_INSERT dbo.Dijagnoze OFF;

    SET IDENTITY_INSERT dbo.MedicinskiKartoni ON;
    INSERT INTO dbo.MedicinskiKartoni
        (KartonID,PacijentID,KrvnaGrupa,Alergije,HronicneBolesti,Terapija,Napomena) VALUES
    (1,1,N'A+',NULL,NULL,NULL,NULL),
    (2,2,N'O+',NULL,NULL,NULL,NULL),
    (3,3,N'B+',N'Penicilin',NULL,NULL,N'Obavezno provjeriti alergiju prije propisivanja antibiotika.'),
    (4,4,N'A-',NULL,N'Blaga hipertenzija',N'Prema izjavi pacijenta koristi propisanu terapiju.',NULL),
    (5,5,N'AB+',NULL,NULL,NULL,NULL),
    (6,6,N'O-',NULL,NULL,NULL,NULL),
    (7,7,N'A+',NULL,NULL,NULL,N'Preporucena redovna kontrola.'),
    (8,8,N'B-',NULL,NULL,NULL,NULL),
    (9,9,N'O+',NULL,N'Dijabetes tip 2',N'Prema izjavi pacijenta koristi propisanu terapiju.',N'Provjeriti aktuelnu terapiju prije zahvata.'),
    (10,10,N'A+',NULL,NULL,NULL,NULL),
    (11,11,N'B+',NULL,NULL,NULL,NULL),
    (12,12,N'O+',NULL,NULL,NULL,NULL),
    (13,13,N'AB-',NULL,N'Povisen krvni pritisak',N'Prema izjavi pacijenta koristi propisanu terapiju.',NULL),
    (14,14,N'A-',NULL,NULL,NULL,NULL),
    (15,15,N'O+',NULL,NULL,NULL,NULL),
    (16,16,N'B+',NULL,NULL,NULL,NULL),
    (17,17,N'A+',NULL,NULL,NULL,NULL),
    (18,18,N'O-',NULL,N'Kardiolosko oboljenje - naveden pacemaker',NULL,N'Potrebna konsultacija i provjera dokumentacije prije zahvata.'),
    (19,19,N'AB+',NULL,NULL,NULL,NULL),
    (20,20,N'B-',NULL,NULL,NULL,NULL);
    SET IDENTITY_INSERT dbo.MedicinskiKartoni OFF;

    SET IDENTITY_INSERT dbo.StanjeZuba ON;
    INSERT INTO dbo.StanjeZuba
        (StanjeZubaID,PacijentID,OznakaZuba,Status,Napomena,DatumPregleda) VALUES
    (1,1,N'16',N'Plomba',N'Postojeci kompozitni ispun', '2026-11-20'),
    (2,1,N'26',N'Zdrav',NULL, '2026-11-20'),
    (3,2,N'36',N'Karijes',N'Preporucena sanacija', '2026-11-21'),
    (4,3,N'16',N'Plomba',N'Kompozitni ispun uradjen', '2026-11-22'),
    (5,3,N'17',N'Za lijecenje',N'Planirana endodoncija', '2026-11-22'),
    (6,5,N'28',N'Nedostaje',N'Zub ekstrahiran', '2026-11-25'),
    (7,7,N'11',N'Zdrav',NULL, '2026-11-27'),
    (8,8,N'25',N'Plomba',N'Kompozitni ispun', '2026-11-28'),
    (9,10,N'46',N'Plomba',N'Kompozitni ispun vise ploha', '2026-11-30'),
    (10,13,N'24',N'Krunica',N'Postojeca protetska krunica', '2026-11-11');
    SET IDENTITY_INSERT dbo.StanjeZuba OFF;

    SET IDENTITY_INSERT dbo.Smjene ON;
    INSERT INTO dbo.Smjene (SmjenaID,ZaposlenikID,Datum,Pocetak,Kraj,Napomena) VALUES
    (1,1,'2026-12-07','08:00','16:00',NULL),(2,2,'2026-12-07','10:00','18:00',NULL),
    (3,3,'2026-12-07','08:00','16:00',NULL),(4,4,'2026-12-07','08:00','16:00',NULL),
    (5,5,'2026-12-07','08:00','16:00',NULL),(6,1,'2026-12-08','08:00','16:00',NULL),
    (7,2,'2026-12-08','10:00','18:00',NULL),(8,3,'2026-12-08','08:00','16:00',NULL),
    (9,4,'2026-12-08','08:00','16:00',NULL),(10,5,'2026-12-08','08:00','16:00',NULL),
    (11,1,'2026-12-09','08:00','16:00',NULL),(12,2,'2026-12-09','10:00','18:00',NULL),
    (13,3,'2026-12-09','08:00','16:00',NULL),(14,4,'2026-12-09','08:00','16:00',NULL),
    (15,5,'2026-12-09','08:00','16:00',NULL),(16,1,'2026-12-10','08:00','16:00',NULL),
    (17,2,'2026-12-10','10:00','18:00',NULL),(18,3,'2026-12-10','08:00','16:00',NULL),
    (19,4,'2026-12-10','08:00','16:00',NULL),(20,5,'2026-12-10','08:00','16:00',NULL);
    SET IDENTITY_INSERT dbo.Smjene OFF;

    SET IDENTITY_INSERT dbo.Termini ON;
    INSERT INTO dbo.Termini
        (TerminID,PacijentID,ZaposlenikID,UslugaID,Pocetak,Kraj,Status,RazlogPosjete,Napomena) VALUES
    (1,1,1,1,'2026-12-10T08:00:00','2026-12-10T08:20:00',N'Zavrsen',N'Kontrolni pregled',NULL),
    (2,2,3,5,'2026-12-10T08:30:00','2026-12-10T09:10:00',N'Zavrsen',N'Bol na zubu',NULL),
    (3,3,1,2,'2026-12-10T09:00:00','2026-12-10T09:30:00',N'Potvrdjen',N'Prvi pregled',NULL),
    (4,4,2,8,'2026-12-10T10:00:00','2026-12-10T10:40:00',N'Zakazan',N'Bol u zubu',N'Potvrditi anamnezu prije intervencije.'),
    (5,5,3,3,'2026-12-10T11:00:00','2026-12-10T11:40:00',N'Potvrdjen',N'Zubni kamenac',NULL),
    (6,6,1,6,'2026-12-10T12:00:00','2026-12-10T12:50:00',N'Zakazan',N'Popravka zuba',NULL),
    (7,7,2,1,'2026-12-10T13:00:00','2026-12-10T13:20:00',N'Otkazan',N'Kontrola',N'Pacijent otkazao termin.'),
    (8,8,3,10,'2026-12-10T14:00:00','2026-12-10T14:10:00',N'Zakazan',N'RTG snimanje',NULL),
    (9,9,1,1,'2026-12-11T08:00:00','2026-12-11T08:20:00',N'Potvrdjen',N'Kontrola',NULL),
    (10,10,3,5,'2026-12-11T09:00:00','2026-12-11T09:40:00',N'Zakazan',N'Osjetljivost zuba',NULL),
    (11,11,2,12,'2026-12-11T10:00:00','2026-12-11T10:30:00',N'Zakazan',N'Konsultacija za krunicu',NULL),
    (12,12,1,3,'2026-12-11T11:00:00','2026-12-11T11:40:00',N'Potvrdjen',N'Profesionalno ciscenje',NULL),
    (13,13,2,1,'2026-12-11T13:00:00','2026-12-11T13:20:00',N'Zakazan',N'Kontrolni pregled',NULL),
    (14,14,3,2,'2026-12-11T14:00:00','2026-12-11T14:30:00',N'Zakazan',N'Prvi pregled',NULL),
    (15,15,1,6,'2026-12-12T08:00:00','2026-12-12T08:50:00',N'Zakazan',N'Popravka zuba',NULL),
    (16,16,2,7,'2026-12-12T09:00:00','2026-12-12T10:30:00',N'Potvrdjen',N'Bol i upala',NULL),
    (17,17,3,4,'2026-12-12T11:00:00','2026-12-12T11:20:00',N'Zakazan',N'Poliranje zuba',NULL),
    (18,18,2,1,'2026-12-12T12:00:00','2026-12-12T12:20:00',N'Zakazan',N'Kontrolni pregled',N'Provjeriti medicinsku dokumentaciju.'),
    (19,19,1,11,'2026-12-13T09:00:00','2026-12-13T10:30:00',N'Otkazan',N'Izbjeljivanje',NULL),
    (20,20,3,1,'2026-12-13T11:00:00','2026-12-13T11:20:00',N'Zakazan',N'Kontrolni pregled',NULL),
    (21,1,1,3,'2026-11-20T08:00:00','2026-11-20T08:40:00',N'Zavrsen',N'Uklanjanje kamenca',NULL),
    (22,2,3,1,'2026-11-21T09:00:00','2026-11-21T09:20:00',N'Zavrsen',N'Kontrola nakon plombe',NULL),
    (23,3,1,5,'2026-11-22T10:00:00','2026-11-22T10:40:00',N'Zavrsen',N'Kompozitni ispun',NULL),
    (24,4,2,1,'2026-11-24T11:00:00','2026-11-24T11:20:00',N'Nije dosao',N'Kontrola',NULL),
    (25,5,3,8,'2026-11-25T12:00:00','2026-11-25T12:40:00',N'Zavrsen',N'Ekstrakcija',NULL),
    (26,6,1,1,'2026-11-26T08:00:00','2026-11-26T08:20:00',N'Zavrsen',N'Kontrola',NULL),
    (27,7,2,3,'2026-11-27T09:00:00','2026-11-27T09:40:00',N'Zavrsen',N'Uklanjanje kamenca',NULL),
    (28,8,3,5,'2026-11-28T10:00:00','2026-11-28T10:40:00',N'Zavrsen',N'Popravka zuba',NULL),
    (29,9,1,1,'2026-11-29T11:00:00','2026-11-29T11:20:00',N'Zavrsen',N'Kontrola',NULL),
    (30,10,3,6,'2026-11-30T12:00:00','2026-11-30T12:50:00',N'Zavrsen',N'Kompozitni ispun',NULL);
    SET IDENTITY_INSERT dbo.Termini OFF;

    SET IDENTITY_INSERT dbo.Tretmani ON;
    INSERT INTO dbo.Tretmani
        (TretmanID,PacijentID,ZaposlenikID,TerminID,DijagnozaID,UslugaID,Datum,ZubOznaka,Opis,Cijena,Status) VALUES
    (1,1,1,21,2,3,'2026-11-20',NULL,N'Uklanjanje kamenca i poliranje',50.00,N'Zavrsen'),
    (2,2,3,22,6,1,'2026-11-21',N'36',N'Kontrola nakon prethodnog tretmana',20.00,N'Zavrsen'),
    (3,3,1,23,1,5,'2026-11-22',N'16',N'Kompozitni ispun',60.00,N'Zavrsen'),
    (4,5,3,25,5,8,'2026-11-25',N'28',N'Jednostavna ekstrakcija',70.00,N'Zavrsen'),
    (5,6,1,26,6,1,'2026-11-26',NULL,N'Kontrolni pregled',20.00,N'Zavrsen'),
    (6,7,2,27,2,3,'2026-11-27',NULL,N'Uklanjanje kamenca',50.00,N'Zavrsen'),
    (7,8,3,28,1,5,'2026-11-28',N'25',N'Kompozitni ispun',60.00,N'Zavrsen'),
    (8,9,1,29,6,1,'2026-11-29',NULL,N'Kontrolni pregled',20.00,N'Zavrsen'),
    (9,10,3,30,1,6,'2026-11-30',N'46',N'Kompozitni ispun vise ploha',85.00,N'Zavrsen'),
    (10,3,1,NULL,1,7,'2026-12-15',N'16',N'Planirano endodontsko lijecenje',180.00,N'Planiran');
    SET IDENTITY_INSERT dbo.Tretmani OFF;

    SET IDENTITY_INSERT dbo.Racuni ON;
    INSERT INTO dbo.Racuni
        (RacunID,PacijentID,TerminID,BrojRacuna,DatumIzdavanja,RokPlacanja,UkupanIznos,Status,Napomena) VALUES
    (1,1,21,N'DC-2026-001','2026-11-20','2026-11-20',50.00,N'Plaćen',NULL),
    (2,2,22,N'DC-2026-002','2026-11-21','2026-11-21',20.00,N'Plaćen',NULL),
    (3,3,23,N'DC-2026-003','2026-11-22','2026-11-29',60.00,N'Plaćen',NULL),
    (4,5,25,N'DC-2026-004','2026-11-25','2026-12-02',70.00,N'Plaćen',NULL),
    (5,6,26,N'DC-2026-005','2026-11-26','2026-12-03',20.00,N'Plaćen',NULL),
    (6,7,27,N'DC-2026-006','2026-11-27','2026-12-04',50.00,N'Plaćen',NULL),
    (7,8,28,N'DC-2026-007','2026-11-28','2026-12-05',60.00,N'Djelimicno placen',NULL),
    (8,9,29,N'DC-2026-008','2026-11-29','2026-12-06',20.00,N'Neplacen',NULL),
    (9,10,30,N'DC-2026-009','2026-11-30','2026-12-07',85.00,N'Neplacen',NULL),
    (10,1,NULL,N'DC-2026-010','2026-12-01','2026-12-08',25.00,N'Plaćen',N'Dodatna usluga poliranja');
    SET IDENTITY_INSERT dbo.Racuni OFF;

    SET IDENTITY_INSERT dbo.StavkeRacuna ON;
    INSERT INTO dbo.StavkeRacuna
        (StavkaID,RacunID,UslugaID,Opis,Kolicina,JedinicnaCijena) VALUES
    (1,1,3,N'Uklanjanje kamenca',1,50.00),
    (2,2,1,N'Kontrolni pregled',1,20.00),
    (3,3,5,N'Bijela plomba - jednoplosna',1,60.00),
    (4,4,8,N'Vadjenje zuba',1,70.00),
    (5,5,1,N'Kontrolni pregled',1,20.00),
    (6,6,3,N'Uklanjanje kamenca',1,50.00),
    (7,7,5,N'Bijela plomba - jednoplosna',1,60.00),
    (8,8,1,N'Kontrolni pregled',1,20.00),
    (9,9,6,N'Bijela plomba - viseplosna',1,85.00),
    (10,10,4,N'Poliranje zuba',1,25.00);
    SET IDENTITY_INSERT dbo.StavkeRacuna OFF;

    SET IDENTITY_INSERT dbo.Placanja ON;
    INSERT INTO dbo.Placanja
        (PlacanjeID,RacunID,DatumPlacanja,Iznos,NacinPlacanja,Referenca) VALUES
    (1,1,'2026-11-20T08:45:00',50.00,N'Gotovina',NULL),
    (2,2,'2026-11-21T09:30:00',20.00,N'Kartica',N'POS-1002'),
    (3,3,'2026-11-22T10:45:00',60.00,N'Gotovina',NULL),
    (4,4,'2026-11-25T12:45:00',70.00,N'Kartica',N'POS-1004'),
    (5,5,'2026-11-26T08:30:00',20.00,N'Gotovina',NULL),
    (6,6,'2026-11-27T09:50:00',50.00,N'Bankovni transfer',N'TR-2026-006'),
    (7,7,'2026-11-28T10:50:00',30.00,N'Gotovina',NULL),
    (8,10,'2026-12-01T10:00:00',25.00,N'Kartica',N'POS-1010');
    SET IDENTITY_INSERT dbo.Placanja OFF;

    SET IDENTITY_INSERT dbo.PrometZaliha ON;
    INSERT INTO dbo.PrometZaliha
        (PrometID,ArtikalID,KorisnikID,Datum,Tip,Kolicina,Napomena) VALUES
    (1,1,2,'2026-11-20T08:00:00',N'Izlaz',1,N'Upotreba za tretman'),
    (2,5,5,'2026-11-20T08:05:00',N'Izlaz',2,N'Potrosnja rukavica'),
    (3,3,2,'2026-11-25T11:50:00',N'Izlaz',1,N'Anestetik za intervenciju'),
    (4,7,4,'2026-11-27T08:00:00',N'Ulaz',10,N'Dopuna zaliha'),
    (5,11,4,'2026-12-01T08:00:00',N'Izlaz',1,N'Potrosni materijal');
    SET IDENTITY_INSERT dbo.PrometZaliha OFF;
END
ELSE
BEGIN
    PRINT N'Testni podaci nisu uneseni jer tabela Pacijenti vec sadrzi zapise.';
END
GO

/* =========================
   7. PROVJERA PODATAKA
   ========================= */

SELECT N'Pacijenti' AS Tabela, COUNT(*) AS BrojZapisa FROM dbo.Pacijenti
UNION ALL SELECT N'Zaposlenici', COUNT(*) FROM dbo.Zaposlenici
UNION ALL SELECT N'Termini', COUNT(*) FROM dbo.Termini
UNION ALL SELECT N'Tretmani', COUNT(*) FROM dbo.Tretmani
UNION ALL SELECT N'StanjeZuba', COUNT(*) FROM dbo.StanjeZuba
UNION ALL SELECT N'Zalihe', COUNT(*) FROM dbo.Zalihe
UNION ALL SELECT N'Racuni', COUNT(*) FROM dbo.Racuni
UNION ALL SELECT N'Placanja', COUNT(*) FROM dbo.Placanja;
GO

/* Pregled narednih termina */
SELECT TOP (20)
    t.TerminID,
    p.Ime + N' ' + p.Prezime AS Pacijent,
    z.Ime + N' ' + z.Prezime AS Stomatolog,
    u.Naziv AS Usluga,
    t.Pocetak,
    t.Kraj,
    t.Status
FROM dbo.Termini t
JOIN dbo.Pacijenti p ON p.PacijentID = t.PacijentID
JOIN dbo.Zaposlenici z ON z.ZaposlenikID = t.ZaposlenikID
JOIN dbo.Usluge u ON u.UslugaID = t.UslugaID
ORDER BY t.Pocetak DESC;
GO
