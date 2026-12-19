import { Router } from "express";
import finansijeController from "../controllers/finansijeController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { requirePermission } from "../middleware/permissionMiddleware.js";

const router = Router();

router.get(
  "/summary",
  authenticate,
  requirePermission("finansije.view"),
  finansijeController.getSummary,
);

router.get(
  "/lookups",
  authenticate,
  requirePermission("finansije.view"),
  finansijeController.getLookups,
);

router.get(
  "/racuni",
  authenticate,
  requirePermission("finansije.view"),
  finansijeController.getAllRacuni,
);

router.get(
  "/racuni/:id",
  authenticate,
  requirePermission("finansije.view"),
  finansijeController.getRacunById,
);

router.post(
  "/racuni",
  authenticate,
  requirePermission("finansije.create"),
  finansijeController.createRacun,
);

router.post(
  "/racuni/:id/placanja",
  authenticate,
  requirePermission("finansije.update"),
  finansijeController.addPlacanje,
);

router.patch(
  "/racuni/:id/ponisti",
  authenticate,
  requirePermission("finansije.cancel"),
  finansijeController.cancelRacun,
);

export default router;
