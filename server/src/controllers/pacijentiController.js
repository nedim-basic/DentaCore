
import pacijentiService from "../services/pacijentiService.js";

const isValidId = (id) =>
    Number.isInteger(Number(id)) && Number(id) > 0;

const isValidDate = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value;
};

const validatePatient = (data, partial = false) => {
    const requiredFields = [
        "Ime",
        "Prezime",
        "DatumRodjenja",
        "Spol",
        "Telefon",
    ];

    if (!partial) {
        for (const field of requiredFields) {
            if (data[field] === undefined || data[field] === null ||
                data[field] === "") {
                return `Polje ${field} je obavezno.`;
            }
        }
    }

    if (data.Ime !== undefined &&
        (typeof data.Ime !== "string" || !data.Ime.trim() || data.Ime.length > 60)) {
        return "Ime mora imati od 1 do 60 znakova.";
    }

    if (data.Prezime !== undefined &&
        (typeof data.Prezime !== "string" || !data.Prezime.trim() || data.Prezime.length > 60)) {
        return "Prezime mora imati od 1 do 60 znakova.";
    }

    if (data.DatumRodjenja !== undefined && !isValidDate(data.DatumRodjenja)) {
        return "Datum rođenja mora biti u formatu YYYY-MM-DD.";
    }

    if (data.Spol !== undefined && !["M", "Ž"].includes(data.Spol)) {
        return "Spol mora biti M ili Ž.";
    }

    if (data.Telefon !== undefined &&
        (typeof data.Telefon !== "string" || !data.Telefon.trim() || data.Telefon.length > 30)) {
        return "Telefon je obavezan i može imati najviše 30 znakova.";
    }

    if (data.Email !== undefined && data.Email !== null && data.Email !== "") {
        if (
            typeof data.Email !== "string" ||
            data.Email.length > 120 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.Email)
        ) {
            return "E-mail adresa nije ispravna.";
        }
    }

    if (data.Adresa !== undefined && data.Adresa !== null &&
        (typeof data.Adresa !== "string" || data.Adresa.length > 160)) {
        return "Adresa može imati najviše 160 znakova.";
    }

    if (data.Grad !== undefined &&
        (typeof data.Grad !== "string" || !data.Grad.trim() || data.Grad.length > 80)) {
        return "Grad može imati od 1 do 80 znakova.";
    }

    if (data.Napomena !== undefined && data.Napomena !== null &&
        (typeof data.Napomena !== "string" || data.Napomena.length > 500)) {
        return "Napomena može imati najviše 500 znakova.";
    }

    return null;
};

const handleError = (res, error) => {
    console.error(error);

    if (error.code === "P2025") {
        return res.status(404).json({
            success: false,
            message: "Pacijent nije pronađen.",
        });
    }

    return res.status(500).json({
        success: false,
        message: "Došlo je do greške na serveru.",
    });
};

const pacijentiController = {
    async getAll(req, res) {
        try {
            const page = Number(req.query.page ?? 1);
            const limit = Number(req.query.limit ?? 10);
            const search = String(req.query.search ?? "").trim();

            if (
                !Number.isInteger(page) || page < 1 ||
                !Number.isInteger(limit) || limit < 1 || limit > 100
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Neispravni parametri paginacije.",
                });
            }

            const aktivni = req.query.aktivni !== "false";

            const result = await pacijentiService.getAll({
                search,
                page,
                limit,
                aktivni,
            });

            return res.json({
                success: true,
                ...result,
            });
        } catch (error) {
            return handleError(res, error);
        }
    },

    async getById(req, res) {
        try {
            if (!isValidId(req.params.id)) {
                return res.status(400).json({
                    success: false,
                    message: "Neispravan ID pacijenta.",
                });
            }

            const pacijent = await pacijentiService.getById(
                Number(req.params.id)
            );

            if (!pacijent) {
                return res.status(404).json({
                    success: false,
                    message: "Pacijent nije pronađen.",
                });
            }

            return res.json({
                success: true,
                data: pacijent,
            });
        } catch (error) {
            return handleError(res, error);
        }
    },

    async create(req, res) {
        try {
            const validationError = validatePatient(req.body);

            if (validationError) {
                return res.status(400).json({
                    success: false,
                    message: validationError,
                });
            }

            const pacijent = await pacijentiService.create(req.body);

            return res.status(201).json({
                success: true,
                message: "Pacijent je uspješno dodan.",
                data: pacijent,
            });
        } catch (error) {
            return handleError(res, error);
        }
    },

    async update(req, res) {
        try {
            if (!isValidId(req.params.id)) {
                return res.status(400).json({
                    success: false,
                    message: "Neispravan ID pacijenta.",
                });
            }

            const validationError = validatePatient(req.body, true);

            if (validationError) {
                return res.status(400).json({
                    success: false,
                    message: validationError,
                });
            }

            const pacijent = await pacijentiService.update(
                Number(req.params.id),
                req.body
            );

            return res.json({
                success: true,
                message: "Podaci pacijenta su uspješno ažurirani.",
                data: pacijent,
            });
        } catch (error) {
            return handleError(res, error);
        }
    },

    async deactivate(req, res) {
        try {
            if (!isValidId(req.params.id)) {
                return res.status(400).json({
                    success: false,
                    message: "Neispravan ID pacijenta.",
                });
            }

            const pacijent = await pacijentiService.deactivate(
                Number(req.params.id)
            );

            return res.json({
                success: true,
                message: "Pacijent je uspješno deaktiviran.",
                data: pacijent,
            });
        } catch (error) {
            return handleError(res, error);
        }
    },
};

export default pacijentiController;
