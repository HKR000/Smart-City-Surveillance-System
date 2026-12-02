import { Router } from "express";
import { CaseController } from "../controllers/caseController";
import { optionalAuth } from "../middlewares/authMiddleware";

const router = Router();
router.use(optionalAuth);

router.get("/stats/summary", CaseController.getSummaryStats);
router.get("/", CaseController.listCases);
router.post("/extract", CaseController.extractCaseFromNaturalInput);
router.get("/:id", CaseController.getCase);
router.post("/", CaseController.createCase);
router.patch("/:id/transition", CaseController.transitionStatus);
router.post("/:id/comments", CaseController.addComment);
router.post("/:id/verify", CaseController.verifyCase);
router.post("/:id/evidence", CaseController.addEvidence);
router.post("/:id/inspect", CaseController.recordFieldInspection);
router.post("/:id/reassign", CaseController.requestReassignment);

export default router;
