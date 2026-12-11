
import { Router } from "express";
import pacijentiController from "../controllers/pacijentiController.js";

const router = Router();

router.get("/", pacijentiController.getAll);
router.get("/:id", pacijentiController.getById);
router.post("/", pacijentiController.create);
router.put("/:id", pacijentiController.update);
router.delete("/:id", pacijentiController.deactivate);

export default router;
