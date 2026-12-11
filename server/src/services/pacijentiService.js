
import prisma from "../config/prisma.js";

const pacijentiService = {
    // Dohvat svih pacijenata
    async getAll({ search, page = 1, limit = 10, aktivni = true }) {
        const skip = (page - 1) * limit;

        const where = {
            ...(aktivni ? { Aktivan: true } : {}),
            ...(search
                ? {
                    OR: [
                        { Ime: { contains: search } },
                        { Prezime: { contains: search } },
                        { Telefon: { contains: search } },
                        { Email: { contains: search } },
                    ],
                }
                : {}),
        };

        const [pacijenti, total] = await Promise.all([
            prisma.pacijenti.findMany({
                where,
                skip,
                take: limit,
                orderBy: [
                    { Prezime: "asc" },
                    { Ime: "asc" },
                ],
            }),
            prisma.pacijenti.count({ where }),
        ]);

        return {
            data: pacijenti,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        };
    },

    // Dohvat jednog pacijenta
    async getById(id) {
        return prisma.pacijenti.findUnique({
            where: { PacijentID: id },
        });
    },

    // Dodavanje pacijenta
    async create(data) {
        return prisma.pacijenti.create({
            data: {
                Ime: data.Ime.trim(),
                Prezime: data.Prezime.trim(),
                DatumRodjenja: new Date(data.DatumRodjenja),
                Spol: data.Spol,
                Telefon: data.Telefon.trim(),
                Email: data.Email?.trim() || null,
                Adresa: data.Adresa?.trim() || null,
                Grad: data.Grad?.trim() || "Zenica",
                Napomena: data.Napomena?.trim() || null,
            },
        });
    },

    // Izmjena pacijenta
    async update(id, data) {
        const updateData = {};

        const stringFields = [
            "Ime",
            "Prezime",
            "Spol",
            "Telefon",
            "Email",
            "Adresa",
            "Grad",
            "Napomena",
        ];

        for (const field of stringFields) {
            if (data[field] !== undefined) {
                updateData[field] =
                    typeof data[field] === "string"
                        ? data[field].trim() || null
                        : data[field];
            }
        }

        if (data.DatumRodjenja !== undefined) {
            updateData.DatumRodjenja = new Date(data.DatumRodjenja);
        }

        return prisma.pacijenti.update({
            where: { PacijentID: id },
            data: updateData,
        });
    },

    // Deaktivacija pacijenta
    async deactivate(id) {
        return prisma.pacijenti.update({
            where: { PacijentID: id },
            data: { Aktivan: false },
        });
    },
};

export default pacijentiService;
