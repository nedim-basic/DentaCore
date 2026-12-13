
import { Router } from "express";
import pacijentiController from "../controllers/pacijentiController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { requirePermission } from "../middleware/permissionMiddleware.js";

const router = Router();

router.get(
  "/",
  authenticate,
  requirePermission("pacijenti.view"),
  pacijentiController.getAll
);

router.get(
  "/:id",
  authenticate,
  requirePermission("pacijenti.view"),
  pacijentiController.getById
);

router.post(
  "/",
  authenticate,
  requirePermission("pacijenti.create"),
  pacijentiController.create
);

router.put(
  "/:id",
  authenticate,
  requirePermission("pacijenti.update"),
  pacijentiController.update
);

router.delete(
  "/:id",
  authenticate,
  requirePermission("pacijenti.deactivate"),
  pacijentiController.deactivate
);

export default router;
