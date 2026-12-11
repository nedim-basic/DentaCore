
import profilService from "../services/profilService.js";

import fs from "node:fs/promises";
import path from "node:path";

export const getProfil = async (req, res) => {
    try {
        const profil = await profilService.getProfil(req.user.korisnikId);

        return res.status(200).json({
            success: true,
            data: profil,
        });
    } catch (error) {
        console.error("Greška pri dohvatu profila:", error);

        return res.status(404).json({
            success: false,
            message: error.message || "Greška pri dohvatu profila.",
        });
    }
};

export const updateProfil = async (req, res) => {
    try {
        const { ime, prezime, email, telefon, adresa } = req.body;

        if (
            !ime?.trim() ||
            !prezime?.trim() ||
            !email?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Ime, prezime i e-mail su obavezni.",
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email.trim())) {
            return res.status(400).json({
                success: false,
                message: "Unesite ispravnu e-mail adresu.",
            });
        }

        const profil = await profilService.updateProfil(
            req.user.korisnikId,
            {
                ime,
                prezime,
                email,
                telefon,
                adresa,
            }
        );

        return res.status(200).json({
            success: true,
            message: "Profil je uspješno ažuriran.",
            data: profil,
        });
    } catch (error) {
        console.error("Greška pri izmjeni profila:", error);

        if (error.message?.includes("već zauzeta")) {
            return res.status(409).json({
                success: false,
                message: error.message,
            });
        }

        return res.status(500).json({
            success: false,
            message: error.message || "Greška pri izmjeni profila.",
        });
    }
};

export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmPassword } = req.body;

        if (!currentPassword || !newPassword || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Popunite sva polja.",
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Nova lozinka mora imati najmanje 8 karaktera.",
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Nove lozinke se ne podudaraju.",
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                success: false,
                message: "Nova lozinka mora biti drugačija od trenutne.",
            });
        }

        await profilService.changePassword(
            req.user.korisnikId,
            currentPassword,
            newPassword
        );

        return res.status(200).json({
            success: true,
            message: "Lozinka je uspješno promijenjena.",
        });

    } catch (error) {
        console.error("Greška pri promjeni lozinke:", error);

        if (error.message === "Trenutna lozinka nije ispravna.") {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        return res.status(500).json({
            success: false,
            message: "Došlo je do greške pri promjeni lozinke.",
        });
    }
};



export const uploadProfilnaSlika = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Odaberite fotografiju.",
            });
        }

        const imagePath = `/uploads/profiles/${req.file.filename}`;

        const result = await profilService.updateProfilnaSlika(
            req.user.korisnikId,
            imagePath
        );

        if (result.previousImage) {
            const oldFilename = path.basename(result.previousImage);
            const oldPath = path.join(
                process.cwd(),
                "uploads",
                "profiles",
                oldFilename
            );

            await fs.unlink(oldPath).catch(() => {});
        }

        return res.status(200).json({
            success: true,
            message: "Profilna fotografija je uspješno promijenjena.",
            data: result.profil,
        });
    } catch (error) {
        console.error("Greška pri uploadu fotografije:", error);

        if (req.file) {
            await fs.unlink(req.file.path).catch(() => {});
        }

        return res.status(500).json({
            success: false,
            message: error.message || "Greška pri uploadu fotografije.",
        });
    }
};

export const ukloniProfilnuSliku = async (req, res) => {
    try {
        const result = await profilService.ukloniProfilnuSliku(
            req.user.korisnikId
        );

        if (result.previousImage) {
            const filename = path.basename(result.previousImage);
            const imagePath = path.join(
                process.cwd(),
                "uploads",
                "profiles",
                filename
            );

            await fs.unlink(imagePath).catch(() => {});
        }

        return res.status(200).json({
            success: true,
            message: "Profilna fotografija je uklonjena.",
            data: result.profil,
        });
    } catch (error) {
        console.error("Greška pri uklanjanju fotografije:", error);

        return res.status(500).json({
            success: false,
            message: "Greška pri uklanjanju fotografije.",
        });
    }
};