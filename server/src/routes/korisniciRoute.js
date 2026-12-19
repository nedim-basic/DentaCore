import { Router } from "express";
import korisniciController from "../controllers/korisniciController.js";
import { authenticate } from "../middleware/authMiddleWare.js";
import { requirePermission } from "../middleware/permissionMiddleware.js";

const router = Router();

router.get(
  "/uloge/:id/dopustenja",
  authenticate,
  requirePermission("uloge.view"),
  korisniciController.getDopustenjaUloge,
);

router.put(
  "/uloge/:id/dopustenja",
  authenticate,
  requirePermission("uloge.update_permissions"),
  korisniciController.updateDopustenjaUloge,
);

router.get(
    "/uloge",
    authenticate,
    requirePermission("uloge.view"),
    korisniciController.getAllUloge,
);

router.get(
  "/:id/dopustenja",
  authenticate,
  requirePermission("korisnici.permissions.view"),
  korisniciController.getDopustenja,
);

router.put(
  "/:id/dopustenja",
  authenticate,
  requirePermission("korisnici.permissions.update"),
  korisniciController.updateDopustenja,
);

router.get(
  "/",
  authenticate,
  requirePermission("korisnici.view"),
  korisniciController.getAll,
);

router.get(
  "/:id",
  authenticate,
  requirePermission("korisnici.view"),
  korisniciController.getById,
);

router.get(
  "/uloge/:id/korisnici",
  authenticate,
  requirePermission("uloge.view"),
  korisniciController.getKorisniciUloge
);

router.put(
  "/uloge/:id/korisnici",
  authenticate,
  requirePermission("uloge.update"),
  korisniciController.updateKorisniciUloge
);

router.post(
  "/",
  authenticate,
  requirePermission("korisnici.create"),
  korisniciController.create,
);

router.put(
  "/:id",
  authenticate,
  requirePermission("korisnici.update"),
  korisniciController.update,
);

router.delete(
  "/:id",
  authenticate,
  requirePermission("korisnici.deactivate"),
  korisniciController.deactivate,
);

export default router;
