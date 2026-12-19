
import { Router } from "express";
import inventureController from "../controllers/inventureController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { requirePermission } from "../middleware/permissionMiddleware.js";

const router = Router();

// Kreiranje inventure
router.post(
  "/",
  authenticate,
  requirePermission("zalihe.update"),
  inventureController.create,
);

export default router;
