import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { createFinansijeService } from "../src/services/finansijeService.js";
import { createFinansijeController } from "../src/controllers/finansijeController.js";
import { createFinansijeRouter } from "../src/routes/finansijeRoute.js";

const createInMemoryDb = () => {
  const state = {
    pacijenti: [
      { PacijentID: 1, Ime: "Amina", Prezime: "Kovač", Telefon: "061111222", Aktivan: true },
    ],
    termini: [{ TerminID: 10, PacijentID: 1, Pocetak: new Date("2026-12-19T10:00:00Z"), Status: "Završen" }],
    usluge: [
      { UslugaID: 3, Naziv: "Uklanjanje kamenca", Cijena: 50, Aktivna: true },
    ],
    racuni: [],
    placanja: [],
    nextRacunId: 1,
    nextPlacanjeId: 1,
  };

  const db = {
    pacijenti: {
      findUnique: async ({ where }) =>
        state.pacijenti.find((p) => p.PacijentID === where.PacijentID) || null,
      findMany: async () => state.pacijenti,
    },
    termini: {
      findUnique: async ({ where }) =>
        state.termini.find((t) => t.TerminID === where.TerminID) || null,
    },
    usluge: {
      findMany: async ({ where } = {}) => {
        if (where?.UslugaID?.in) {
          return state.usluge.filter((u) => where.UslugaID.in.includes(u.UslugaID));
        }
        return state.usluge;
      },
    },
    racuni: {
      findFirst: async ({ where }) => {
        const prefix = where?.BrojRacuna?.startsWith || "";
        const matches = state.racuni.filter((r) => r.BrojRacuna.startsWith(prefix));
        return matches.length ? matches[matches.length - 1] : null;
      },
      findUnique: async ({ where }) => {
        const racun = state.racuni.find((r) =>
          where.RacunID
            ? r.RacunID === where.RacunID
            : r.BrojRacuna === where.BrojRacuna,
        );
        if (!racun) return null;
        return {
          ...racun,
          Placanja: state.placanja.filter((p) => p.RacunID === racun.RacunID),
        };
      },
      findMany: async () =>
        state.racuni.map((r) => ({
          ...r,
          Placanja: state.placanja.filter((p) => p.RacunID === r.RacunID),
        })),
      count: async () => state.racuni.length,
      create: async ({ data }) => {
        const racunId = state.nextRacunId++;
        const newRacun = {
          RacunID: racunId,
          PacijentID: data.PacijentID,
          TerminID: data.TerminID ?? null,
          BrojRacuna: data.BrojRacuna,
          DatumIzdavanja: data.DatumIzdavanja,
          RokPlacanja: data.RokPlacanja ?? null,
          UkupanIznos: data.UkupanIznos,
          Status: data.Status,
          Napomena: data.Napomena ?? null,
          Pacijenti: state.pacijenti.find((p) => p.PacijentID === data.PacijentID),
          StavkeRacuna: data.StavkeRacuna?.create || [],
        };
        state.racuni.push(newRacun);
        return {
          ...newRacun,
          Placanja: state.placanja.filter((p) => p.RacunID === racunId),
        };
      },
      update: async ({ where, data }) => {
        const idx = state.racuni.findIndex((r) => r.RacunID === where.RacunID);
        state.racuni[idx] = { ...state.racuni[idx], ...data };
        const updated = state.racuni[idx];
        return {
          ...updated,
          Placanja: state.placanja.filter((p) => p.RacunID === updated.RacunID),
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

  return db;
};

describe("Finansije HTTP API integration", () => {
  let server;
  let baseUrl;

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
            "finansije.view",
            "finansije.create",
            "finansije.update",
            "finansije.cancel",
          ],
    };
    next();
  };

  before(async () => {
    const db = createInMemoryDb();
    const service = createFinansijeService(db);
    const controller = createFinansijeController(service);
    const router = createFinansijeRouter({
      controller,
      authMiddleware: mockAuth,
    });

    const app = express();
    app.use(express.json());
    app.use("/api/finansije", router);

    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api/finansije`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it("enforces authentication (401) and RBAC permissions (403)", async () => {
    const unauth = await fetch(`${baseUrl}/summary`, {
      headers: { "x-test-perms": "none" },
    });
    assert.equal(unauth.status, 401);

    const forbidden = await fetch(`${baseUrl}/summary`, {
      headers: { "x-test-perms": "pacijenti.view" },
    });
    assert.equal(forbidden.status, 403);
  });

  it("GET /lookups returns active patients and services", async () => {
    const res = await fetch(`${baseUrl}/lookups`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.pacijenti.length, 1);
    assert.equal(body.data.usluge.length, 1);
  });

  it("POST /racuni validates input and creates an invoice", async () => {
    const badRes = await fetch(`${baseUrl}/racuni`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ PacijentID: 1, Stavke: [] }),
    });
    assert.equal(badRes.status, 400);

    const res = await fetch(`${baseUrl}/racuni`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        PacijentID: 1,
        DatumIzdavanja: "2026-12-19",
        Stavke: [
          {
            UslugaID: 3,
            Opis: "Uklanjanje kamenca",
            Kolicina: 2,
            JedinicnaCijena: 50,
          },
        ],
      }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.BrojRacuna, "DC-2026-001");
    assert.equal(body.data.UkupanIznos, 100);
    assert.equal(body.data.Status, "Neplacen");
  });

  it("GET /racuni and GET /racuni/:id return paginated and detailed invoices", async () => {
    const listRes = await fetch(`${baseUrl}/racuni?page=1&limit=10`);
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.data.length, 1);
    assert.equal(listBody.pagination.total, 1);

    const badIdRes = await fetch(`${baseUrl}/racuni/abc`);
    assert.equal(badIdRes.status, 400);

    const notFoundRes = await fetch(`${baseUrl}/racuni/999`);
    assert.equal(notFoundRes.status, 404);

    const detailRes = await fetch(`${baseUrl}/racuni/1`);
    assert.equal(detailRes.status, 200);
    const detailBody = await detailRes.json();
    assert.equal(detailBody.data.PreostaliIznos, 100);
  });

  it("POST /racuni/:id/placanja handles partial payment, overpayment guard, and full payment", async () => {
    const partialRes = await fetch(`${baseUrl}/racuni/1/placanja`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ Iznos: 40, NacinPlacanja: "Gotovina" }),
    });
    assert.equal(partialRes.status, 201);
    const partialBody = await partialRes.json();
    assert.equal(partialBody.data.Status, "Djelimicno placen");
    assert.equal(partialBody.data.PreostaliIznos, 60);

    const overRes = await fetch(`${baseUrl}/racuni/1/placanja`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ Iznos: 70, NacinPlacanja: "Kartica" }),
    });
    assert.equal(overRes.status, 400);

    const fullRes = await fetch(`${baseUrl}/racuni/1/placanja`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ Iznos: 60, NacinPlacanja: "Kartica", Referenca: "POS-1" }),
    });
    assert.equal(fullRes.status, 201);
    const fullBody = await fullRes.json();
    assert.equal(fullBody.data.Status, "Plaćen");
    assert.equal(fullBody.data.PreostaliIznos, 0);
  });

  it("PATCH /racuni/:id/ponisti blocks cancelling paid invoices and allows cancelling unpaid ones", async () => {
    const cancelPaid = await fetch(`${baseUrl}/racuni/1/ponisti`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ Napomena: "Test" }),
    });
    assert.equal(cancelPaid.status, 409);

    const createUnpaid = await fetch(`${baseUrl}/racuni`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        PacijentID: 1,
        DatumIzdavanja: "2026-12-19",
        Stavke: [{ Opis: "Pregled", Kolicina: 1, JedinicnaCijena: 20 }],
      }),
    });
    assert.equal(createUnpaid.status, 201);

    const cancelUnpaid = await fetch(`${baseUrl}/racuni/2/ponisti`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ Napomena: "Greška" }),
    });
    assert.equal(cancelUnpaid.status, 200);
    const cancelBody = await cancelUnpaid.json();
    assert.equal(cancelBody.data.Status, "Ponisten");
  });

  it("GET /racuni rejects invalid calendar dates and inverted date ranges", async () => {
    const invalidDateRes = await fetch(`${baseUrl}/racuni?from=2026-02-31`);
    assert.equal(invalidDateRes.status, 400);

    const invertedRangeRes = await fetch(
      `${baseUrl}/racuni?from=2026-12-20&to=2026-12-10`,
    );
    assert.equal(invertedRangeRes.status, 400);
  });

  it("GET /summary returns aggregated financial KPIs", async () => {
    const res = await fetch(`${baseUrl}/summary`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.ukupnoFakturisano, 100);
    assert.equal(body.data.ukupnoNaplaceno, 100);
    assert.equal(body.data.potrazivanja, 0);
    assert.equal(body.data.brojRacuna, 2);
  });
});
