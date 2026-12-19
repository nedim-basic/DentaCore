import { Router } from "express";
import zaposleniciController from "../controllers/zaposleniciController.js";
import { authenticate } from "../middleware/authMiddleWare.js";
import { requirePermission } from "../middleware/permissionMiddleware.js";

const router = Router();

router.use(authenticate);
router.get("/", requirePermission("zaposlenici.view"), zaposleniciController.getAll);
router.post("/", requirePermission("zaposlenici.create"), zaposleniciController.create);
router.put("/:id", requirePermission("zaposlenici.update"), zaposleniciController.update);
router.patch("/:id/deaktiviraj", requirePermission("zaposlenici.deactivate"), zaposleniciController.deactivate);
router.patch("/:id/aktiviraj", requirePermission("zaposlenici.update"), zaposleniciController.reactivate);

router.get("/smjene", requirePermission("smjene.view"), zaposleniciController.getShifts);
router.get("/smjene/zaposlenici", requirePermission("smjene.view"), zaposleniciController.getActiveOptions);
router.post("/smjene", requirePermission("smjene.create"), zaposleniciController.saveShift);
router.put("/smjene/:id", requirePermission("smjene.update"), zaposleniciController.saveShift);
router.delete("/smjene/:id", requirePermission("smjene.delete"), zaposleniciController.deleteShift);

export default router;
