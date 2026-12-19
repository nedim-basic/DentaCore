
import { Router } from "express";
import terminiController from "../controllers/terminiController.js";
import { authenticate } from "../middleware/authMiddleWare.js";
import { requirePermission } from "../middleware/permissionMiddleware.js";

const router = Router();

router.use(authenticate);
router.get("/", requirePermission("termini.view"), terminiController.getAll);
router.get("/form-options", requirePermission("termini.view"), terminiController.getFormOptions);
router.get("/:id", requirePermission("termini.view"), terminiController.getById);
router.post("/", requirePermission("termini.create"), terminiController.create);
router.put("/:id", requirePermission("termini.update"), terminiController.update);
router.patch("/:id/status", requirePermission("termini.update"), terminiController.updateStatus);
router.delete("/:id", requirePermission("termini.cancel"), terminiController.cancel);

export default router;
