import { Router } from "express";
import { IntelligenceController } from "../controllers/intelligenceController";

const router = Router();

// Single Case Intelligence Endpoints
router.post("/cases/:id/triage", IntelligenceController.triageCase);
router.post("/cases/:id/duplicates", IntelligenceController.detectDuplicates);
router.get("/cases/:id/similar", IntelligenceController.getSimilarCases);
router.post("/cases/:id/summarize", IntelligenceController.summarizeCase);
router.post("/cases/:id/draft-response", IntelligenceController.draftCitizenResponse);
router.post("/cases/:id/decision", IntelligenceController.submitDecision);

// Macro Pattern Intelligence Endpoints
router.get("/clusters", IntelligenceController.getClusters);
router.get("/emerging-problems", IntelligenceController.getEmergingProblems);
router.get("/recurring-infrastructure", IntelligenceController.getRecurringInfrastructure);
router.get("/predictive-maintenance", IntelligenceController.getPredictiveMaintenance);
router.post("/authority-briefing", IntelligenceController.generateBriefing);

export default router;
