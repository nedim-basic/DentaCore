import { Router } from "express";
import medicinskiKartoniController from "../controllers/medicinskiKartoniController.js";
import { authenticate } from "../middleware/authMiddleWare.js";
import { requirePermission } from "../middleware/permissionMiddleware.js";

const router = Router();

router.use(authenticate);
router.get(
  "/:pacijentId",
  requirePermission("medicinski_kartoni.view"),
  medicinskiKartoniController.getByPatient,
);
router.put(
  "/:pacijentId",
  requirePermission("medicinski_kartoni.update"),
  medicinskiKartoniController.updateProfile,
);
router.post(
  "/:pacijentId/anamneze",
  requirePermission("medicinski_kartoni.update"),
  medicinskiKartoniController.addAnamnesis,
);
router.patch(
  "/:pacijentId/anamneze/:id/deaktiviraj",
  requirePermission("medicinski_kartoni.update"),
  medicinskiKartoniController.deactivateAnamnesis,
);
router.post(
  "/:pacijentId/dijagnoze",
  requirePermission("medicinski_kartoni.update"),
  medicinskiKartoniController.addDiagnosis,
);
router.patch(
  "/:pacijentId/dijagnoze/:id/deaktiviraj",
  requirePermission("medicinski_kartoni.update"),
  medicinskiKartoniController.deactivateDiagnosis,
);
router.put(
  "/:pacijentId/zubi/:oznaka",
  requirePermission("medicinski_kartoni.update"),
  medicinskiKartoniController.saveTooth,
);

export default router;
