
import prisma from "../config/prisma.js";

const getDashboard = async (db = prisma) => {
    // Početak i kraj dana
    const now = new Date();

    const pocetakDana = new Date(now);
    pocetakDana.setHours(0, 0, 0, 0);

    const krajDana = new Date(pocetakDana);
    krajDana.setDate(krajDana.getDate() + 1);

    // Početak i kraj mjeseca
    const pocetakMjeseca = new Date(
        now.getFullYear(),
        now.getMonth(),
        1
    );

    const pocetakSljedecegMjeseca = new Date(
        now.getFullYear(),
        now.getMonth() + 1,
        1
    );

    // 1. Ukupan broj aktivnih pacijenata
    const ukupnoPacijenata = await db.pacijenti.count({
        where: {
            Aktivan: true,
        },
    });

    // 2. Današnji termini
    const termini = await db.termini.findMany({
        where: {
            Pocetak: {
                gte: pocetakDana,
                lt: krajDana,
            },
        },
        include: {
            Pacijenti: true,
            Zaposlenici: true,
            Usluge: true,
        },
        orderBy: {
            Pocetak: "asc",
        },
    });

    // 3. Mjesečni prihod - evidentirane uplate
    const uplate = await db.placanja.aggregate({
        where: {
            DatumPlacanja: {
                gte: pocetakMjeseca,
                lt: pocetakSljedecegMjeseca,
            },
        },
        _sum: {
            Iznos: true,
        },
    });

    const mjesecniPrihod = Number(
        uplate._sum.Iznos ?? 0
    );

    // 4. Artikli kojima je količina na minimumu ili ispod njega
    
const rezultatZaliha = await db.$queryRaw`
    SELECT COUNT(*) AS broj
    FROM Zalihe
    WHERE Kolicina <= MinimalnaKolicina
`;

const niskeZalihe = Number(rezultatZaliha[0].broj);


    // Priprema termina za frontend
    const formatVrijeme = (datum) => {
        return new Intl.DateTimeFormat("bs-BA", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
        }).format(datum);
    };

    const formatiraniTermini = termini.map((termin) => ({
        id: termin.TerminID,

        pacijent: `${termin.Pacijenti?.Ime ?? ""} ${
            termin.Pacijenti?.Prezime ?? ""
        }`.trim(),

        zaposlenik: `${termin.Zaposlenici?.Ime ?? ""} ${
            termin.Zaposlenici?.Prezime ?? ""
        }`.trim(),

        usluga: termin.Usluge?.Naziv ?? "",

        vrijeme: formatVrijeme(termin.Pocetak),

        status: termin.Status,
    }));

    return {
        ukupnoPacijenata,
        danasnjiTermini: termini.length,
        mjesecniPrihod,
        niskeZalihe,
        termini: formatiraniTermini,
    };
};

const countByStatus = (groups) => Object.fromEntries(
    groups.map(({ Status, _count }) => [Status, Number(_count._all)]),
);

export const getAnalytics = async (db, { from, to, start, endExclusive }) => {
    const dateFilter = { gte: start, lt: endExclusive };
    const [
        newPatients,
        appointmentGroups,
        examGroups,
        collectedPayments,
        invoices,
        payments,
        stockStats,
    ] = await Promise.all([
        db.pacijenti.count({ where: { DatumRegistracije: dateFilter } }),
        db.termini.groupBy({
            by: ["Status"],
            where: { Pocetak: dateFilter },
            _count: { _all: true },
        }),
        db.pregledi.groupBy({
            by: ["Status"],
            where: { Datum: dateFilter },
            _count: { _all: true },
        }),
        db.placanja.aggregate({
            where: { DatumPlacanja: dateFilter },
            _sum: { Iznos: true },
        }),
        db.racuni.aggregate({
            where: {
                DatumIzdavanja: dateFilter,
                Status: { not: "Ponisten" },
            },
            _sum: { UkupanIznos: true },
            _count: { _all: true },
        }),
        db.placanja.findMany({
            where: { DatumPlacanja: dateFilter },
            select: { DatumPlacanja: true, Iznos: true },
        }),
        db.$queryRaw`
            SELECT
                COUNT(CASE WHEN Kolicina <= MinimalnaKolicina THEN 1 END) AS NiskeZalihe,
                COUNT(*) AS AktivniArtikli,
                COALESCE(SUM(CAST(Kolicina AS decimal(18, 4)) * CAST(NabavnaCijena AS decimal(18, 4))), 0) AS VrijednostZaliha
            FROM Zalihe
            WHERE Aktivan = 1
        `,
    ]);

    const monthlyRevenue = new Map();
    for (const payment of payments) {
        const key = new Date(payment.DatumPlacanja).toISOString().slice(0, 7);
        monthlyRevenue.set(key, (monthlyRevenue.get(key) || 0) + Number(payment.Iznos));
    }

    const months = [];
    const month = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), 1));
    while (month < endExclusive) {
        const key = month.toISOString().slice(0, 7);
        months.push({ mjesec: key, prihod: Number((monthlyRevenue.get(key) || 0).toFixed(2)) });
        month.setUTCMonth(month.getUTCMonth() + 1);
    }

    const terminiPoStatusu = countByStatus(appointmentGroups);
    const preglediPoStatusu = countByStatus(examGroups);
    const stock = stockStats[0] || {};

    return {
        period: { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) },
        pacijentiNovi: newPatients,
        termini: {
            ukupno: Object.values(terminiPoStatusu).reduce((sum, count) => sum + count, 0),
            poStatusu: terminiPoStatusu,
        },
        pregledi: {
            ukupno: Object.values(preglediPoStatusu).reduce((sum, count) => sum + count, 0),
            zavrseni: preglediPoStatusu["Završen"] || 0,
            poStatusu: preglediPoStatusu,
        },
        finansije: {
            izdano: Number(invoices._sum.UkupanIznos || 0),
            brojRacuna: Number(invoices._count._all || 0),
            naplaceno: Number(collectedPayments._sum.Iznos || 0),
        },
        zalihe: {
            aktivniArtikli: Number(stock.AktivniArtikli || 0),
            niskeZalihe: Number(stock.NiskeZalihe || 0),
            vrijednost: Number(stock.VrijednostZaliha || 0),
        },
        prihodPoMjesecu: months,
    };
};

const dashboardService = {
    getDashboard: () => getDashboard(),
    getAnalytics: (range) => getAnalytics(prisma, range),
};

export default dashboardService;
