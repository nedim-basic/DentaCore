
import express from "express";
import {
    getProfil,
    updateProfil,
    changePassword,
    uploadProfilnaSlika,
    ukloniProfilnuSliku,
} from "../controllers/profilController.js";

import { authenticate } from "../middleware/authMiddleWare.js";
import uploadProfilneSlike from "../middleware/uploadProfilneSlike.js";

const router = express.Router();

router.get("/", authenticate, getProfil);
router.put("/", authenticate, updateProfil);
router.put("/lozinka", authenticate, changePassword);

router.post(
    "/slika",
    authenticate,
    uploadProfilneSlike.single("slika"),
    uploadProfilnaSlika
);

router.delete("/slika", authenticate, ukloniProfilnuSliku);

export default router;
