
import prisma from "../config/prisma.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const login = async (identifier, password) => {
    const korisnik = await prisma.korisnici.findFirst({
        where: {
            OR: [
                { KorisnickoIme: identifier },
                { Email: identifier },
            ],
        },
        include: {
            Uloge: true,
            Zaposlenici: true,
        },
    });

    // Ista poruka za pogrešno korisničko ime i lozinku.
    if (!korisnik || !korisnik.Aktivan) {
        throw new Error("Neispravni pristupni podaci.");
    }

    const passwordIsValid = await bcrypt.compare(
        password,
        korisnik.LozinkaHash
    );

    if (!passwordIsValid) {
        throw new Error("Neispravni pristupni podaci.");
    }

    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET nije konfigurisan.");
    }

    const token = jwt.sign(
        {
            korisnikId: korisnik.KorisnikID,
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "1d",
        }
    );

    return {
        token,
        korisnik: {
            korisnikId: korisnik.KorisnikID,
            korisnickoIme: korisnik.KorisnickoIme,
            email: korisnik.Email,
            ime: korisnik.Zaposlenici?.Ime ?? "",
            prezime: korisnik.Zaposlenici?.Prezime ?? "",
            uloga: korisnik.Uloge.Naziv,
        },
    };
};

export default { login };
