
import prisma from "../config/prisma.js";
import bcrypt from "bcryptjs";

const getProfil = async (korisnikId) => {
    const korisnik = await prisma.korisnici.findUnique({
        where: {
            KorisnikID: Number(korisnikId),
        },
        include: {
            Uloge: true,
            Zaposlenici: true,
        },
    });

    if (!korisnik || !korisnik.Aktivan) {
        throw new Error("Korisnik nije pronađen ili nije aktivan.");
    }

    return {
        ime: korisnik.Zaposlenici?.Ime ?? "",
        prezime: korisnik.Zaposlenici?.Prezime ?? "",
        email: korisnik.Email,
        telefon: korisnik.Zaposlenici?.Telefon ?? "",
        adresa: korisnik.Zaposlenici?.Adresa ?? "",
        profilnaSlika: korisnik.ProfilnaSlika ?? null,
        korisnickoIme: korisnik.KorisnickoIme,
        uloga: korisnik.Uloge.Naziv,
        datumKreiranja: korisnik.DatumKreiranja,
        aktivan: korisnik.Aktivan,
    };
};

const updateProfil = async (korisnikId, data) => {
    const id = Number(korisnikId);

    const korisnik = await prisma.korisnici.findUnique({
        where: { KorisnikID: id },
        include: { Zaposlenici: true },
    });

    if (!korisnik || !korisnik.Aktivan) {
        throw new Error("Korisnik nije pronađen ili nije aktivan.");
    }

    const email = data.email.trim();

    const emailExists = await prisma.korisnici.findFirst({
        where: {
            Email: email,
            NOT: { KorisnikID: id },
        },
    });

    if (emailExists) {
        throw new Error("Ova e-mail adresa već je zauzeta.");
    }

    if (korisnik.ZaposlenikID !== null) {
        const employeeEmailExists = await prisma.zaposlenici.findFirst({
            where: {
                Email: email,
                NOT: {
                    ZaposlenikID: korisnik.ZaposlenikID,
                },
            },
        });

        if (employeeEmailExists) {
            throw new Error("Ova e-mail adresa već je zauzeta.");
        }

        await prisma.$transaction([
            prisma.korisnici.update({
                where: { KorisnikID: id },
                data: { Email: email },
            }),

            prisma.zaposlenici.update({
                where: {
                    ZaposlenikID: korisnik.ZaposlenikID,
                },
                data: {
                    Ime: data.ime.trim(),
                    Prezime: data.prezime.trim(),
                    Email: email,
                    Telefon: data.telefon?.trim() || null,
                    Adresa: data.adresa?.trim() || null,
                },
            }),
        ]);
    } else {
        await prisma.korisnici.update({
            where: { KorisnikID: id },
            data: { Email: email },
        });

        if (data.adresa?.trim()) {
            throw new Error(
                "Adresa se može uređivati samo za korisnika povezanog sa zaposlenikom."
            );
        }
    }

    return getProfil(id);
};

const updateProfilnaSlika = async (korisnikId, imagePath) => {
    const id = Number(korisnikId);

    const korisnik = await prisma.korisnici.findUnique({
        where: { KorisnikID: id },
    });

    if (!korisnik || !korisnik.Aktivan) {
        throw new Error("Korisnik nije pronađen ili nije aktivan.");
    }

    const previousImage = korisnik.ProfilnaSlika;

    await prisma.korisnici.update({
        where: { KorisnikID: id },
        data: { ProfilnaSlika: imagePath },
    });

    return {
        previousImage,
        profil: await getProfil(id),
    };
};

const ukloniProfilnuSliku = async (korisnikId) => {
    const id = Number(korisnikId);

    const korisnik = await prisma.korisnici.findUnique({
        where: { KorisnikID: id },
    });

    if (!korisnik || !korisnik.Aktivan) {
        throw new Error("Korisnik nije pronađen ili nije aktivan.");
    }

    const previousImage = korisnik.ProfilnaSlika;

    await prisma.korisnici.update({
        where: { KorisnikID: id },
        data: { ProfilnaSlika: null },
    });

    return {
        previousImage,
        profil: await getProfil(id),
    };
};

const changePassword = async (
    korisnikId,
    currentPassword,
    newPassword
) => {
    const korisnik = await prisma.korisnici.findUnique({
        where: {
            KorisnikID: Number(korisnikId),
        },
    });

    if (!korisnik || !korisnik.Aktivan) {
        throw new Error("Korisnik nije pronađen.");
    }

    const isPasswordValid = await bcrypt.compare(
        currentPassword,
        korisnik.LozinkaHash
    );

    if (!isPasswordValid) {
        throw new Error("Trenutna lozinka nije ispravna.");
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await prisma.korisnici.update({
        where: {
            KorisnikID: Number(korisnikId),
        },
        data: {
            LozinkaHash: hashedPassword,
        },
    });

    return true;
};

export default {
    getProfil,
    updateProfil,
    updateProfilnaSlika,
    ukloniProfilnuSliku,
    changePassword,
};
