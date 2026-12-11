
import prisma from "../config/prisma.js";

const getDashboard = async () => {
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
    const ukupnoPacijenata = await prisma.pacijenti.count({
        where: {
            Aktivan: true,
        },
    });

    // 2. Današnji termini
    const termini = await prisma.termini.findMany({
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
    const uplate = await prisma.placanja.aggregate({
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
    
const rezultatZaliha = await prisma.$queryRaw`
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

export default {
    getDashboard,
};
