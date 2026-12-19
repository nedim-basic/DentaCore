import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { createPreglediService } from "../src/services/preglediService.js";
import { createPreglediController } from "../src/controllers/preglediController.js";
import { createPreglediRouter } from "../src/routes/preglediRoute.js";
import { createFinansijeService } from "../src/services/finansijeService.js";
import { createFinansijeController } from "../src/controllers/finansijeController.js";
import { createFinansijeRouter } from "../src/routes/finansijeRoute.js";

const createIntegrationDb = () => {
  const state = {
    pacijenti: [
      { PacijentID: 1, Ime: "Amina", Prezime: "Kovač", Telefon: "061111222", Email: "amina@test.ba", Aktivan: true },
    ],
    zaposlenici: [
      { ZaposlenikID: 2, Ime: "Amar", Prezime: "Kovačević", Pozicija: "Stomatolog", Aktivan: true },
    ],
    usluge: [
      { UslugaID: 3, Naziv: "Uklanjanje kamenca", Cijena: 50, Aktivna: true },
      { UslugaID: 5, Naziv: "Bijela plomba", Cijena: 60, Aktivna: true },
    ],
    termini: [
      {
        TerminID: 10,
        PacijentID: 1,
        ZaposlenikID: 2,
        UslugaID: 3,
        Pocetak: new Date("2026-12-19T10:00:00Z"),
        Kraj: new Date("2026-12-19T10:30:00Z"),
        Status: "Zakazan",
      },
    ],
    pregledi: [],
    tretmani: [],
    racuni: [],
    stavkeRacuna: [],
    placanja: [],
    nextPregledId: 1,
    nextTretmanId: 1,
    nextRacunId: 1,
    nextStavkaId: 1,
    nextPlacanjeId: 1,
  };

  const hydratePregled = (p) => ({
    ...p,
    Pacijenti: state.pacijenti.find((x) => x.PacijentID === p.PacijentID),
    Zaposlenici: state.zaposlenici.find((x) => x.ZaposlenikID === p.ZaposlenikID),
    Termini: p.TerminID
      ? (() => {
          const t = state.termini.find((x) => x.TerminID === p.TerminID);
          return t
            ? { ...t, Usluge: state.usluge.find((u) => u.UslugaID === t.UslugaID) }
            : null;
        })()
      : null,
    Tretmani: state.tretmani
      .filter((t) => t.PregledID === p.PregledID)
      .map((t) => ({
        ...t,
        Usluge: state.usluge.find((u) => u.UslugaID === t.UslugaID),
      })),
    Racuni: state.racuni
      .filter((r) => r.PregledID === p.PregledID)
      .map((r) => ({
        ...r,
        StavkeRacuna: state.stavkeRacuna.filter((s) => s.RacunID === r.RacunID),
        Placanja: state.placanja.filter((pl) => pl.RacunID === r.RacunID),
      })),
  });

  const db = {
    pacijenti: {
      findUnique: async ({ where }) =>
        state.pacijenti.find((p) => p.PacijentID === where.PacijentID) || null,
      findMany: async () => state.pacijenti,
    },
    zaposlenici: {
      findUnique: async ({ where }) =>
        state.zaposlenici.find((z) => z.ZaposlenikID === where.ZaposlenikID) || null,
      findMany: async () => state.zaposlenici,
    },
    usluge: {
      findUnique: async ({ where }) =>
        state.usluge.find((u) => u.UslugaID === where.UslugaID) || null,
      findMany: async ({ where } = {}) => {
        if (where?.UslugaID?.in) {
          return state.usluge.filter((u) => where.UslugaID.in.includes(u.UslugaID));
        }
        return state.usluge;
      },
    },
    termini: {
      findUnique: async ({ where }) =>
        state.termini.find((t) => t.TerminID === where.TerminID) || null,
      findMany: async () => state.termini,
      update: async ({ where, data }) => {
        const idx = state.termini.findIndex((t) => t.TerminID === where.TerminID);
        state.termini[idx] = { ...state.termini[idx], ...data };
        return state.termini[idx];
      },
    },
    pregledi: {
      count: async () => state.pregledi.length,
      findMany: async () => state.pregledi.map(hydratePregled),
      findUnique: async ({ where }) => {
        const p = state.pregledi.find((x) => x.PregledID === where.PregledID);
        return p ? hydratePregled(p) : null;
      },
      create: async ({ data }) => {
        const created = {
          PregledID: state.nextPregledId++,
          ...data,
          DatumZavrsetka: null,
          DatumStorniranja: null,
          RazlogStorniranja: null,
        };
        state.pregledi.push(created);
        return hydratePregled(created);
      },
      update: async ({ where, data }) => {
        const idx = state.pregledi.findIndex((x) => x.PregledID === where.PregledID);
        state.pregledi[idx] = { ...state.pregledi[idx], ...data };
        return hydratePregled(state.pregledi[idx]);
      },
    },
    tretmani: {
      create: async ({ data }) => {
        const created = { TretmanID: state.nextTretmanId++, ...data };
        state.tretmani.push(created);
        return created;
      },
    },
    stavkeRacuna: {
      findFirst: async ({ where }) => {
        const ids = where?.TretmanID?.in || [];
        return (
          state.stavkeRacuna.find((s) => {
            if (!ids.includes(s.TretmanID)) return false;
            const r = state.racuni.find((x) => x.RacunID === s.RacunID);
            return r && r.Status !== "Ponisten";
          }) || null
        );
      },
    },
    racuni: {
      findFirst: async ({ where }) => {
        const prefix = where?.BrojRacuna?.startsWith || "";
        const matches = state.racuni.filter((r) => r.BrojRacuna.startsWith(prefix));
        return matches.length ? matches[matches.length - 1] : null;
      },
      findUnique: async ({ where }) => {
        const r = state.racuni.find((x) =>
          where.RacunID
            ? x.RacunID === where.RacunID
            : x.BrojRacuna === where.BrojRacuna,
        );
        if (!r) return null;
        return {
          ...r,
          StavkeRacuna: state.stavkeRacuna.filter((s) => s.RacunID === r.RacunID),
          Placanja: state.placanja.filter((p) => p.RacunID === r.RacunID),
        };
      },
      create: async ({ data }) => {
        const racunId = state.nextRacunId++;
        const created = {
          RacunID: racunId,
          PacijentID: data.PacijentID,
          TerminID: data.TerminID ?? null,
          PregledID: data.PregledID ?? null,
          BrojRacuna: data.BrojRacuna,
          DatumIzdavanja: data.DatumIzdavanja,
          RokPlacanja: data.RokPlacanja ?? null,
          Medjuzbir: data.Medjuzbir,
          PopustTip: data.PopustTip ?? null,
          PopustVrijednost: data.PopustVrijednost ?? 0,
          PopustIznos: data.PopustIznos ?? 0,
          UkupanIznos: data.UkupanIznos,
          Status: data.Status,
          Napomena: data.Napomena ?? null,
        };
        state.racuni.push(created);

        const items = (data.StavkeRacuna?.create || []).map((s) => {
          const item = { StavkaID: state.nextStavkaId++, RacunID: racunId, ...s };
          state.stavkeRacuna.push(item);
          return item;
        });

        return {
          ...created,
          Pacijenti: state.pacijenti.find((p) => p.PacijentID === data.PacijentID),
          StavkeRacuna: items,
          Placanja: [],
        };
      },
    },
    placanja: {
      create: async ({ data }) => {
        const created = { PlacanjeID: state.nextPlacanjeId++, ...data };
        state.placanja.push(created);
        return created;
      },
    },
    $transaction: async (fn) => fn(db),
  };

  return { db, state };
};

describe("Pregledi & Exam-to-Invoice HTTP API integration", () => {
  let server;
  let baseUrl;
  let state;

  const mockAuth = (req, res, next) => {
    const header = req.headers["x-test-perms"];
    if (header === "none") {
      return res.status(401).json({ success: false, message: "Potrebna je prijava." });
    }
    req.user = {
      korisnikId: 1,
      dopustenja: header
        ? header.split(",").map((s) => s.trim())
        : [
            "pregledi.view",
            "pregledi.create",
            "pregledi.update",
            "pregledi.cancel",
            "finansije.view",
            "finansije.create",
            "finansije.update",
            "finansije.cancel",
            "finansije.discount",
          ],
    };
    next();
  };

  before(async () => {
    const ctx = createIntegrationDb();
    state = ctx.state;

    const app = express();
    app.use(express.json());
    app.use(
      "/api/pregledi",
      createPreglediRouter({
        controller: createPreglediController(createPreglediService(ctx.db)),
        authMiddleware: mockAuth,
      }),
    );
    app.use(
      "/api/finansije",
      createFinansijeRouter({
        controller: createFinansijeController(createFinansijeService(ctx.db)),
        authMiddleware: mockAuth,
      }),
    );

    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        baseUrl = `http://127.0.0.1:${server.address().port}/api`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it("enforces RBAC on pregledi and finansije.discount", async () => {
    const unauth = await fetch(`${baseUrl}/pregledi`, {
      headers: { "x-test-perms": "none" },
    });
    assert.equal(unauth.status, 401);

    const noPerm = await fetch(`${baseUrl}/pregledi`, {
      headers: { "x-test-perms": "pacijenti.view" },
    });
    assert.equal(noPerm.status, 403);
  });

  it("runs full workflow: Termin -> Pregled -> Tretmani -> Zavrsi -> Racun with discount", async () => {
    // 1. Create Pregled linked to TerminID 10
    const createRes = await fetch(`${baseUrl}/pregledi`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        TerminID: 10,
        NapomenaStomatologa: "Početni pregled",
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.data.PacijentID, 1);
    assert.equal(created.data.ZaposlenikID, 2);

    // 2. Add two treatments
    const t1Res = await fetch(`${baseUrl}/pregledi/1/tretmani`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ UslugaID: 3 }),
    });
    assert.equal(t1Res.status, 201);

    const t2Res = await fetch(`${baseUrl}/pregledi/1/tretmani`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ UslugaID: 5, ZubOznaka: "16" }),
    });
    assert.equal(t2Res.status, 201);
    const t2Body = await t2Res.json();
    assert.equal(t2Body.data.Tretmani.length, 2);
    assert.equal(t2Body.data.BrojNefakturisanihTretmana, 2);

    // 3. Finish Pregled -> updates Termin.Status to Završen
    const finishRes = await fetch(`${baseUrl}/pregledi/1/zavrsi`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ NapomenaStomatologa: "Sve uredno." }),
    });
    assert.equal(finishRes.status, 200);
    assert.equal(state.termini[0].Status, "Završen");

    // 4. Reject discount without finansije.discount permission
    const noDiscountPerm = await fetch(
      `${baseUrl}/finansije/racuni/iz-pregleda/1`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-test-perms": "finansije.create",
        },
        body: JSON.stringify({ PopustTip: "PROCENAT", PopustVrijednost: 10 }),
      },
    );
    assert.equal(noDiscountPerm.status, 403);

    // 5. Create invoice from exam with 10% invoice discount (50 + 60 = 110 -> 11 KM off = 99 KM)
    const billRes = await fetch(`${baseUrl}/finansije/racuni/iz-pregleda/1`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        DatumIzdavanja: "2026-12-19",
        PopustTip: "PROCENAT",
        PopustVrijednost: 10,
      }),
    });
    assert.equal(billRes.status, 201);
    const billBody = await billRes.json();
    assert.equal(billBody.data.Medjuzbir, 110);
    assert.equal(billBody.data.PopustIznos, 11);
    assert.equal(billBody.data.UkupanIznos, 99);
    assert.equal(billBody.data.PregledID, 1);
    assert.equal(billBody.data.StavkeRacuna.length, 2);

    // 6. Prevent double-billing same treatments
    const doubleBillRes = await fetch(
      `${baseUrl}/finansije/racuni/iz-pregleda/1`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      },
    );
    assert.equal(doubleBillRes.status, 409);

    // 7. Prevent cancelling exam with active invoice
    const cancelRes = await fetch(`${baseUrl}/pregledi/1/storniraj`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ RazlogStorniranja: "Test" }),
    });
    assert.equal(cancelRes.status, 409);
  });
});
