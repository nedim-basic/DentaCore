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
- [Autor](#autor)
- [Licenca](#licenca)

---

## Glavne funkcionalnosti

### Implementirane funkcionalnosti

- **Dashboard** – pregled najvažnijih informacija i statističkih podataka o poslovanju ordinacije.
- **Upravljanje pacijentima** – pregled, dodavanje, uređivanje i deaktivacija pacijenata.
- **Autentifikacija korisnika** – prijava korisnika i zaštita pristupa aplikaciji.
- **Korisnički profil** – pregled i upravljanje podacima korisničkog profila.
- **Responsive korisnički interfejs** – prilagođen prikaz na različitim veličinama ekrana.

### Planirane funkcionalnosti

- Upravljanje terminima i rasporedom pregleda.
- Upravljanje zaposlenicima i njihovim smjenama.
- Evidencija stomatoloških usluga i tretmana.
- Upravljanje zalihama i medicinskim materijalom.
- Finansijsko poslovanje i evidencija plaćanja.
- Upravljanje korisničkim ulogama i dozvolama.
- Izvještaji i analitika poslovanja.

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
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── context/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── server/                     # Express backend
│   ├── prisma/
│   │   └── schema.prisma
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
├── LICENSE
├── LICENSE-BA.md
├── README.md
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
git clone https://github.com/USERNAME/DentaCore.git
```

Ulazak u projektni direktorij:

```bash
cd DentaCore
```

### 2. Instalacija zavisnosti

Instalacija zavisnosti u glavnom direktoriju:

```bash
npm install
```

Instalacija zavisnosti frontend aplikacije:

```bash
cd client
npm install
cd ..
```

Instalacija zavisnosti backend aplikacije:

```bash
cd server
npm install
cd ..
```

### 3. Konfiguracija okruženja

U direktoriju `server` kreirati `.env` datoteku na osnovu primjera:

U PowerShellu:

```powershell
Copy-Item server/.env.example server/.env
```

Urediti vrijednosti u `server/.env` prema vlastitoj konfiguraciji.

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

- [x] Inicijalizacija projekta i Git repozitorija
- [x] Postavljanje React frontend aplikacije
- [x] Postavljanje Express backend aplikacije
- [x] Konfiguracija Microsoft SQL Server baze
- [x] Integracija Prisma ORM-a
- [x] Implementacija autentifikacije
- [x] CRUD operacije za pacijente
- [x] Implementacija dashboarda
- [x] Osnovna struktura korisničkog profila
- [x] Upravljanje terminima
- [x] Autentifikacija i autorizacija
- [x] Upravljanje zaposlenicima
- [x] Upravljanje korisnicima i ulogama
- [ ] Upravljanje zalihama
- [ ] Finansijski modul
- [ ] Izvještaji i analitika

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

- [LICENSE – English](LICENSE)
- [LICENSE-BA.md – Bosanski prevod](LICENSE-BA.md)

**© 2026 Nedim Bašić. Sva prava zadržana.**
