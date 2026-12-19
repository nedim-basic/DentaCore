
import { Router } from "express";
import zaliheController from "../controllers/zaliheController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { requirePermission } from "../middleware/permissionMiddleware.js";

const router = Router();

// Pregled artikala
// Historija promjena artikla
router.get(
  "/",
  authenticate,
  requirePermission("zalihe.view"),
  zaliheController.getAll,
);

// Pregled prometa zaliha.
router.get(
  "/promet",
  authenticate,
  requirePermission("zalihe.view"),
  zaliheController.getPromet,
);
router.get(
"/:id/historija",
  authenticate,
  requirePermission("zalihe.view"),
  zaliheController.getHistorija,
);

router.get(
  "/opcije-izmjene",
  authenticate,
  requirePermission("zalihe.view"),
  zaliheController.getOpcijeIzmjene,
);

// Detalji artikla
router.get(
  "/:id",
  authenticate,
  requirePermission("zalihe.view"),
  zaliheController.getById,
);

// Izmjena osnovnih podataka artikla
router.put(
  "/:id",
  authenticate,
  requirePermission("zalihe.update"),
  zaliheController.update,
);
// Pakovanja i konverzije
router.get(
  "/:id/pakovanja",
  authenticate,
  requirePermission("zalihe.view"),
  zaliheController.getPakovanja,
);

router.post(
  "/:id/pakovanja",
  authenticate,
  requirePermission("zalihe.update"),
  zaliheController.createPakovanje,
);

router.put(
  "/:id/pakovanja/:pakovanjeId",
  authenticate,
  requirePermission("zalihe.update"),
  zaliheController.updatePakovanje,
);


router.patch(
  "/:id/pakovanja/:pakovanjeId/deaktiviraj",
  authenticate,
  requirePermission("zalihe.update"),
  zaliheController.deactivatePakovanje,
);

export default router;
