# DentaCore – Sistem za upravljanje stomatološkom ordinacijom

**DentaCore** je web aplikacija namijenjena digitalizaciji i unapređenju poslovanja stomatoloških ordinacija. Cilj projekta je objediniti svakodnevne administrativne i operativne aktivnosti ordinacije kroz jedinstven, pregledan i jednostavan sistem.

Aplikacija je razvijena kao full-stack web rješenje, koristeći React na frontend strani i Node.js sa Express.js na backend strani, uz Microsoft SQL Server kao sistem za upravljanje bazom podataka.

> Projekat je razvijen u okviru akademskog predmeta **Metode razvoja softvera** na Politehničkom fakultetu Univerziteta u Zenici.

---

## Sadržaj

- [Glavne funkcionalnosti](#glavne-funkcionalnosti)
- [Tehnologije](#tehnologije)
- [Arhitektura projekta](#arhitektura-projekta)
- [Preduslovi](#preduslovi)
- [Instalacija i pokretanje](#instalacija-i-pokretanje)
- [Konfiguracija okruženja](#konfiguracija-okruženja)
- [Baza podataka](#baza-podataka)
- [Sigurnost](#sigurnost)
- [Plan razvoja](#plan-razvoja)
- [Testiranje](#testiranje)
- [Autor](#autor)
- [Licenca](#licenca)

---

## Glavne funkcionalnosti

### Implementirane funkcionalnosti

- **Dashboard** – operativni pregled termina i statistika ordinacije.
- **Pacijenti** – pretraga, pregled, dodavanje, uređivanje i deaktivacija pacijenata.
- **Termini** – zakazivanje, izmjene i statusi; backend provjerava preklapanje termina pacijenta i zaposlenika.
- **Zaposlenici i smjene** – upravljanje zaposlenicima, aktivacijom i dnevnim smjenama; smjene istog zaposlenika ne mogu se preklapati.
- **Usluge i pregledi** – katalog stomatoloških usluga, evidencija pregleda i tretmana te povezivanje pregleda s računima.
- **Zalihe** – artikli, pakovanja, proizvođači, promet, inventure, izvještaji te PDF/Excel izvoz.
- **Finansije** – računi, stavke, popusti, plaćanja, otkazivanje računa i sažeti finansijski pokazatelji.
- **Medicinski kartoni** – zdravstveni podaci, anamneze, dijagnoze i interaktivni FDI prikaz stanja zuba sa historijom promjena.
- **Korisnici i dozvole** – prijava, profil, uloge i kontrola pristupa po dozvolama.
- **Izvještaji i analitika** – datumski filtrirani pregled pacijenata, termina, pregleda, naplate i vrijednosti zaliha.
- **Responsive korisnički interfejs** – prilagođen različitim veličinama ekrana i tamnoj temi.

---

## Tehnologije

| Kategorija         | Tehnologija          |
| ------------------ | -------------------- |
| Frontend           | React                |
| Build alat         | Vite                 |
| Programski jezik   | JavaScript (ES6+)    |
| Stilizacija        | Tailwind CSS         |
| Ikone              | Lucide React         |
| Backend            | Node.js              |
| Backend framework  | Express.js           |
| ORM                | Prisma               |
| Baza podataka      | Microsoft SQL Server |
| Kontejnerizacija   | Docker               |
| Autentifikacija    | JSON Web Token (JWT) |
| Hashiranje lozinki | bcryptjs             |
| Verzije koda       | Git i GitHub         |

---

## Arhitektura projekta

Projekat je organizovan kao monorepo, sa odvojenim frontend i backend aplikacijama.

```text
DentaCore/
│
├── client/                     # React frontend
│   ├── src/
│   │   ├── Components/
│   │   ├── Context/
│   │   ├── Layouts/
│   │   ├── Pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── server/                     # Express backend
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seedFeaturePermissions.js
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   └── services/
│   ├── prisma7.config.ts
│   ├── server.js
│   └── package.json
│
├── docker-compose.yml
├── .gitignore
├── .gitattributes
├── LICENSE.md
├── LICENSE-BA.md
├── README.MD
└── package.json
```

*Napomena: Struktura prikazuje organizaciju projekta; pojedini direktoriji i moduli mogu se mijenjati tokom razvoja.*

---

## Preduslovi

Prije instalacije potrebno je imati instalirane sljedeće alate:

- [Node.js](https://nodejs.org/)
- [npm](https://www.npmjs.com/)
- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)

Preporučuje se korištenje Visual Studio Code editora.

---

## Instalacija i pokretanje

### 1. Kloniranje repozitorija

```bash
git clone https://github.com/nedim-basic/DentaCore.git
```

Ulazak u projektni direktorij:

```bash
cd DentaCore
```

### 2. Instalacija zavisnosti

Instalacija zavisnosti iz lockfile-a:

```bash
npm ci
```

Instalacija zavisnosti frontend aplikacije:

```bash
npm ci --prefix client
```

Instalacija zavisnosti backend aplikacije:

```bash
npm ci --prefix server
```

### 3. Konfiguracija okruženja

U direktoriju `server` kreirati `.env` datoteku na osnovu primjera:

U PowerShellu:

```powershell
Copy-Item server/.env.example server/.env
```

Urediti vrijednosti u `server/.env` prema vlastitoj konfiguraciji. Potrebne su vrijednosti `DATABASE_URL`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `MSSQL_SA_PASSWORD` i `JWT_SECRET`.

### 4. Pokretanje baze podataka

Provjeriti da je Docker Desktop pokrenut, a zatim iz glavnog direktorija projekta izvršiti:

```powershell
docker compose --env-file ./server/.env up -d
```

Ova komanda pokreće Microsoft SQL Server 2022 kontejner.

### 5. Generisanje Prisma Clienta

Iz direktorija `server` pokrenuti:

```bash
npx prisma generate
```

Zatim sinhronizovati strukturu baze podataka:

```bash
npx prisma db push
```

Za inicijalno dodavanje dozvola za zaposlenike, smjene i medicinske kartone (pokrenuti nakon inicijalnog postavljanja baze):

```bash
npm run db:seed-feature-permissions --prefix server
```

### 6. Pokretanje aplikacije

Iz glavnog direktorija projekta:

```bash
npm run dev
```

Frontend i backend aplikacije pokreću se pomoću zajedničke razvojne skripte definisane u glavnom `package.json` fajlu.

---

## Konfiguracija okruženja

Backend koristi `.env` datoteku za konfiguraciju baze podataka, autentifikacije i ostalih parametara.

Primjer konfiguracije:

```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=1433
DB_NAME=DentaCore
DB_USER=sa
DB_PASSWORD=your_database_password

DATABASE_URL="sqlserver://localhost:1433;database=DentaCore;user=sa;password=your_database_password;encrypt=true;trustServerCertificate=true"

JWT_SECRET=your_secret_key
JWT_EXPIRES_IN=1d

MSSQL_SA_PASSWORD=your_sql_server_password
```

**Važno:** Stvarne pristupne podatke i tajne ključeve nikada ne objavljivati na GitHubu. `.env` datoteka treba biti isključena iz Git repozitorija.

---

## Baza podataka

Za pohranu podataka koristi se **Microsoft SQL Server 2022**, dok se za komunikaciju između backend aplikacije i baze koristi Prisma ORM.

Prisma omogućava definisanje modela, upravljanje relacijama i generisanje klijenta za pristup podacima.

Baza podataka obuhvata modele za:

- Korisnike i uloge
- Zaposlenike
- Pacijente
- Termine
- Usluge
- Tretmane i dijagnoze
- Medicinske kartone
- Zalihe i dobavljače
- Račune i plaćanja
- Smjene

---

## Sigurnost

U projektu se primjenjuju osnovni sigurnosni mehanizmi:

- JWT autentifikacija korisnika.
- Hashiranje lozinki pomoću bcryptjs biblioteke.
- Middleware zaštita ruta.
- Provjera aktivnog statusa korisničkog računa.
- Čuvanje osjetljivih konfiguracijskih podataka u `.env` datoteci.
- Razdvajanje frontend i backend aplikacije.

---

## Plan razvoja

- [x] Inicijalizacija full-stack aplikacije i SQL Server/Prisma integracije
- [x] Autentifikacija, profili, korisnici, uloge i dozvole
- [x] Pacijenti, termini, usluge, pregledi i tretmani
- [x] Zaposlenici i upravljanje smjenama
- [x] Zalihe, inventure i izvještaji zaliha
- [x] Finansijski modul i evidencija plaćanja
- [x] Dashboard sa operativnim pokazateljima
- [x] Medicinski kartoni, anamneze, dijagnoze i historija stomatološkog statusa zuba
- [x] Datumski filtrirani objedinjeni izvještaji kroz kliničke, finansijske i inventurne module

## Testiranje

Backend testovi:

```bash
npm test --prefix server
```

Provjera frontend koda i produkcijska izgradnja:

```bash
npm run lint --prefix client
npm run build --prefix client
```

---

## Autor

**Nedim Bašić**

Student Softverskog inženjerstva
Politehnički fakultet Univerziteta u Zenici

**Projekat:** DentaCore
**Akademski predmet:** Metode razvoja softvera
**Godina:** 2026.

---

## Licenca

DentaCore je vlasnički softver (*Proprietary Software – All Rights Reserved*).

Sva prava na izvorni kod, dizajn, dokumentaciju i ostale originalne materijale pripadaju autoru, osim komponenti trećih strana koje podliježu vlastitim licencama.

Pregledanje i akademska evaluacija projekta dozvoljeni su u skladu s uslovima licence.

Za detaljne uslove korištenja pogledati:

- [LICENSE – English](LICENSE.md)
- [LICENSE-BA.md – Bosanski prevod](LICENSE-BA.md)

**© 2026 Nedim Bašić. Sva prava zadržana.**
