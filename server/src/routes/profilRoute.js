
import express from "express";

import {
    getProfil,
    updateProfil,
    changePassword,
    uploadProfilnaSlika,
    ukloniProfilnuSliku,
} from "../controllers/profilController.js";

import { authenticate } from "../middleware/authMiddleWare.js";
import { requirePermission } from "../middleware/permissionMiddleware.js";
import uploadProfilneSlike from "../middleware/uploadProfilneSlike.js";

const router = express.Router();

// Pregled vlastitog profila
router.get(
    "/",
    authenticate,
    requirePermission("profil.view"),
    getProfil
);

// Izmjena vlastitih podataka
router.put(
    "/",
    authenticate,
    requirePermission("profil.update"),
    updateProfil
);

// Promjena vlastite lozinke
router.put(
    "/lozinka",
    authenticate,
    requirePermission("profil.update"),
    changePassword
);

// Promjena profilne fotografije
router.post(
    "/slika",
    authenticate,
    requirePermission("profil.update"),
    uploadProfilneSlike.single("slika"),
    uploadProfilnaSlika
);

// Uklanjanje profilne fotografije
router.delete(
    "/slika",
    authenticate,
    requirePermission("profil.update"),
    ukloniProfilnuSliku
);

export default router;
