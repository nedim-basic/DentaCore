import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  RACUN_STATUS,
  calculateInvoiceStatus,
  calculateLineItems,
  calculateDiscountCents,
  createFinansijeService,
} from "../src/services/finansijeService.js";

const createMockDb = () => {
  const state = {
    pacijenti: [{ PacijentID: 1, Ime: "Amina", Prezime: "Kovač", Aktivan: true }],
    termini: [{ TerminID: 10, PacijentID: 1 }],
    usluge: [{ UslugaID: 3, Naziv: "Uklanjanje kamenca", Cijena: 50, Aktivna: true }],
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
        const matches = state.racuni.filter((r) =>
          r.BrojRacuna.startsWith(prefix),
        );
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
          Pacijenti: state.pacijenti.find(
            (p) => p.PacijentID === data.PacijentID,
          ),
          StavkeRacuna: data.StavkeRacuna?.create || [],
        };
        state.racuni.push(newRacun);

        if (data.Placanja?.create) {
          state.placanja.push({
            PlacanjeID: state.nextPlacanjeId++,
            RacunID: racunId,
            ...data.Placanja.create,
          });
        }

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
        const created = {
          PlacanjeID: state.nextPlacanjeId++,
          ...data,
        };
        state.placanja.push(created);
        return created;
      },
    },
    $transaction: async (fn) => fn(db),
  };

  return { db, state };
};

describe("calculateInvoiceStatus", () => {
  it("returns Neplacen when nothing is paid", () => {
    assert.equal(calculateInvoiceStatus(100, 0), RACUN_STATUS.NEPLACEN);
  });

  it("returns Djelimicno placen when partially paid", () => {
    assert.equal(
      calculateInvoiceStatus(100, 33.33),
      RACUN_STATUS.DJELIMICNO_PLACEN,
    );
  });

  it("returns Plaćen when paid in full without floating-point drift", () => {
    assert.equal(
      calculateInvoiceStatus(100, 33.33 + 33.33 + 33.34),
      RACUN_STATUS.PLACEN,
    );
  });

  it("preserves Ponisten regardless of amounts", () => {
    assert.equal(
      calculateInvoiceStatus(100, 0, RACUN_STATUS.PONISTEN),
      RACUN_STATUS.PONISTEN,
    );
  });
});

describe("calculateLineItems", () => {
  it("calculates total accurately and omits computed Iznos column", () => {
    const result = calculateLineItems([
      { UslugaID: 3, Opis: "Uklanjanje kamenca", Kolicina: 2, JedinicnaCijena: 50 },
      { Opis: "Dodatni materijal", Kolicina: 1.5, JedinicnaCijena: 10 },
    ]);

    assert.equal(result.ukupanIznos, 115);
    assert.equal(result.items.length, 2);
    assert.equal("Iznos" in result.items[0], false);
  });

  it("applies percentage and fixed discounts on line items", () => {
    const result = calculateLineItems([
      {
        Opis: "Plomba",
        Kolicina: 1,
        JedinicnaCijena: 100,
        PopustTip: "PROCENAT",
        PopustVrijednost: 20,
      },
      {
        Opis: "Poliranje",
        Kolicina: 2,
        JedinicnaCijena: 25,
        PopustTip: "IZNOS",
        PopustVrijednost: 10,
      },
    ]);

    assert.equal(result.items[0].PopustIznos, 20);
    assert.equal(result.items[1].PopustIznos, 10);
    assert.equal(result.ukupanIznos, 120);
  });

  it("rejects discount exceeding line or invoice total and percent > 100", () => {
    assert.throws(
      () => calculateDiscountCents(5000, "PROCENAT", 120),
      /INVALID_DISCOUNT_PERCENT/,
    );
    assert.throws(
      () => calculateDiscountCents(5000, "IZNOS", 60),
      /DISCOUNT_EXCEEDS_TOTAL/,
    );
  });

  it("rejects empty line items", () => {
    assert.throws(() => calculateLineItems([]), /EMPTY_LINE_ITEMS/);
  });

  it("rejects non-positive quantity", () => {
    assert.throws(
      () => calculateLineItems([{ Opis: "Test", Kolicina: 0, JedinicnaCijena: 10 }]),
      /INVALID_LINE_ITEM_KOLICINA/,
    );
  });
});

describe("finansijeService lifecycle", () => {
  it("creates an invoice, records partial & full payments, and prevents overpayment", async () => {
    const { db } = createMockDb();
    const service = createFinansijeService(db);

    const racun = await service.createRacun({
      PacijentID: 1,
      TerminID: 10,
      DatumIzdavanja: "2026-12-19",
      Stavke: [
        { UslugaID: 3, Opis: "Uklanjanje kamenca", Kolicina: 2, JedinicnaCijena: 50 },
      ],
    });

    assert.equal(racun.BrojRacuna, "DC-2026-001");
    assert.equal(racun.UkupanIznos, 100);
    assert.equal(racun.Status, RACUN_STATUS.NEPLACEN);
    assert.equal(racun.PreostaliIznos, 100);

    const afterPartial = await service.addPlacanje(racun.RacunID, {
      Iznos: 40,
      NacinPlacanja: "Gotovina",
    });
    assert.equal(afterPartial.Status, RACUN_STATUS.DJELIMICNO_PLACEN);
    assert.equal(afterPartial.UkupnoPlaceno, 40);
    assert.equal(afterPartial.PreostaliIznos, 60);

    await assert.rejects(
      () =>
        service.addPlacanje(racun.RacunID, {
          Iznos: 70,
          NacinPlacanja: "Kartica",
        }),
      /OVERPAYMENT/,
    );

    const afterFull = await service.addPlacanje(racun.RacunID, {
      Iznos: 60,
      NacinPlacanja: "Kartica",
      Referenca: "POS-9001",
    });
    assert.equal(afterFull.Status, RACUN_STATUS.PLACEN);
    assert.equal(afterFull.PreostaliIznos, 0);

    await assert.rejects(
      () => service.cancelRacun(racun.RacunID),
      /CANNOT_CANCEL_WITH_PAYMENTS/,
    );
  });

  it("cancels an unpaid invoice and blocks further payments on it", async () => {
    const { db } = createMockDb();
    const service = createFinansijeService(db);

    const racun = await service.createRacun({
      PacijentID: 1,
      DatumIzdavanja: "2026-12-19",
      Stavke: [{ Opis: "Kontrolni pregled", Kolicina: 1, JedinicnaCijena: 20 }],
    });

    const cancelled = await service.cancelRacun(racun.RacunID, "Greška u unosu");
    assert.equal(cancelled.Status, RACUN_STATUS.PONISTEN);
    assert.equal(cancelled.PreostaliIznos, 0);

    await assert.rejects(
      () =>
        service.addPlacanje(racun.RacunID, {
          Iznos: 20,
          NacinPlacanja: "Gotovina",
        }),
      /RACUN_CANCELLED/,
    );
  });

  it("computes summary KPIs excluding cancelled invoices", async () => {
    const { db } = createMockDb();
    const service = createFinansijeService(db);

    const r1 = await service.createRacun({
      PacijentID: 1,
      DatumIzdavanja: "2026-12-19",
      Stavke: [{ Opis: "Pregled", Kolicina: 1, JedinicnaCijena: 50 }],
      PocetnoPlacanje: { Iznos: 30, NacinPlacanja: "Gotovina" },
    });

    const r2 = await service.createRacun({
      PacijentID: 1,
      DatumIzdavanja: "2026-12-19",
      Stavke: [{ Opis: "Stornirani račun", Kolicina: 1, JedinicnaCijena: 200 }],
    });
    await service.cancelRacun(r2.RacunID);

    const summary = await service.getSummary();
    assert.equal(summary.ukupnoFakturisano, 50);
    assert.equal(summary.ukupnoNaplaceno, 30);
    assert.equal(summary.potrazivanja, 20);
    assert.equal(summary.brojRacuna, 2);
    assert.equal(summary.statusi[RACUN_STATUS.DJELIMICNO_PLACEN], 1);
    assert.equal(summary.statusi[RACUN_STATUS.PONISTEN], 1);
    assert.equal(summary.poNacinuPlacanja.Gotovina, 30);
    assert.ok(r1.RacunID);
  });
});
