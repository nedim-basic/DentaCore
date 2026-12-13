
import { Router } from "express";
import uslugeController from "../controllers/uslugeController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { requirePermission } from "../middleware/permissionMiddleware.js";

const router = Router();

router.get(
  "/",
  authenticate,
  requirePermission("usluge.view"),
  uslugeController.getAll,
);

router.get(
  "/:id",
  authenticate,
  requirePermission("usluge.view"),
  uslugeController.getById,
);

router.post(
  "/",
  authenticate,
  requirePermission("usluge.create"),
  uslugeController.create,
);

router.put(
  "/:id",
  authenticate,
  requirePermission("usluge.update"),
  uslugeController.update,
);

router.delete(
  "/:id",
  authenticate,
  requirePermission("usluge.deactivate"),
  uslugeController.deactivate,
);

export default router;
