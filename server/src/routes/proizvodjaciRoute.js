
import express from "express";
import proizvodjaciController from "../controllers/proizvodjaciController.js";
import { authenticate } from "../middleware/authMiddleWare.js";

const router = express.Router();

// Dohvat svih proizvođača
router.get("/", authenticate, proizvodjaciController.getAll);

// Dohvat jednog proizvođača
router.get("/:id", authenticate, proizvodjaciController.getById);

// Kreiranje proizvođača
router.post("/", authenticate, proizvodjaciController.create);

// Izmjena proizvođača
router.put("/:id", authenticate, proizvodjaciController.update);

// Deaktiviranje proizvođača
router.patch("/:id/deaktiviraj", authenticate, proizvodjaciController.deactivate);

export default router;
