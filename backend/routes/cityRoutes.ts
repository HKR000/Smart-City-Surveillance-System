import { Router } from "express";
import { CityController } from "../controllers/cityController";

const router = Router();

router.get("/state", CityController.getState);
router.post("/spatial-query", CityController.spatialQuery);
router.post("/report", CityController.reportIncident);

export default router;
