import { Router, Request, Response } from "express";
import { EmergencyResponseService } from "../services/EmergencyResponseService";
import { EmergencyDispatchAdapter } from "../services/EmergencyDispatchAdapter";

const router = Router();

// GET /api/emergency/cases - Retrieve all active emergency cases
router.get("/cases", async (req: Request, res: Response) => {
  try {
    const cases = await EmergencyResponseService.getEmergencyCases();
    res.json({ success: true, count: cases.length, cases });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/emergency/dispatch-adapter/status - Inspection of adapter readiness
router.get("/dispatch-adapter/status", (req: Request, res: Response) => {
  try {
    const status = EmergencyDispatchAdapter.getStatus();
    res.json({ success: true, adapter: status });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/emergency/create - Rapid Emergency Intake / Detection
router.post("/create", async (req: Request, res: Response) => {
  try {
    const {
      title,
      emergencyType,
      threatLevel,
      description,
      location,
      wardZone,
      hazardPerimeterMeters,
      evacuationRequired,
      estimatedAffectedPopulation,
      reporterName,
      reporterRole,
    } = req.body;

    if (!title || !emergencyType || !location) {
      return res.status(400).json({ success: false, error: "title, emergencyType, and location are required." });
    }

    const newEmergency = await EmergencyResponseService.createEmergency({
      title,
      emergencyType,
      threatLevel: threatLevel || "CRITICAL_LIFE_SAFETY",
      description: description || `Critical ${emergencyType} emergency detected in sector grid.`,
      location,
      wardZone: wardZone || "Ward 14 (Sector 62 Central)",
      hazardPerimeterMeters,
      evacuationRequired,
      estimatedAffectedPopulation,
      reporterName,
      reporterRole,
    });

    res.status(201).json({ success: true, case: newEmergency });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/emergency/:id/triage - Stage 2: Triage & SOP recommendation
router.post("/:id/triage", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      threatLevel,
      hazardPerimeterMeters,
      evacuationRequired,
      incidentCommander,
      tacticalNotes,
      actorName,
      actorRole,
    } = req.body;

    const result = await EmergencyResponseService.triageEmergency(id, {
      threatLevel: threatLevel || "CRITICAL_LIFE_SAFETY",
      hazardPerimeterMeters: hazardPerimeterMeters || 400,
      evacuationRequired: evacuationRequired ?? true,
      incidentCommander: incidentCommander || "Duty Commander (EOC)",
      tacticalNotes: tacticalNotes || "Initial triage completed. High-priority dispatch authorized.",
      actorName: actorName || "Command Officer",
      actorRole: actorRole || "Dispatcher",
    });

    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/emergency/:id/dispatch - Stage 3: Dispatch via EmergencyDispatchAdapter (CAP v1.2)
router.post("/:id/dispatch", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { agencyTypes, actorName, actorRole, customNotes } = req.body;

    if (!agencyTypes || !Array.isArray(agencyTypes) || agencyTypes.length === 0) {
      return res.status(400).json({
        success: false,
        error: "agencyTypes array is required (e.g. ['FIRE_101', 'AMBULANCE_108', 'POLICE_112'])",
      });
    }

    const result = await EmergencyResponseService.dispatchEmergency(id, {
      agencyTypes,
      actorName: actorName || "Incident Dispatcher",
      actorRole: actorRole || "Command Center",
      customNotes,
    });

    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH /api/emergency/:id/transition - Stages 4-7: RESPONDING -> ON_SCENE -> CONTAINED -> RESOLVED
router.patch("/:id/transition", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { targetStatus, actorName, actorRole, notes, containmentPercentage, casualtiesReported, evacuationCount } =
      req.body;

    if (!targetStatus) {
      return res.status(400).json({ success: false, error: "targetStatus is required." });
    }

    const result = await EmergencyResponseService.transitionEmergency(id, targetStatus, {
      actorName: actorName || "Tactical Responder",
      actorRole: actorRole || "Commander",
      notes: notes || `Advanced emergency status to ${targetStatus}`,
      containmentPercentage,
      casualtiesReported,
      evacuationCount,
    });

    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/emergency/:id/sitrep - Append Situation Report (SITREP) update
router.post("/:id/sitrep", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { author, role, situationReport, containmentPercentage, casualtiesReported, evacuationCount } = req.body;

    if (!situationReport) {
      return res.status(400).json({ success: false, error: "situationReport text is required." });
    }

    const result = await EmergencyResponseService.addSitrep(id, {
      author: author || "On-Scene Officer",
      role: role || "Field Crew",
      situationReport,
      containmentPercentage: containmentPercentage ?? 50,
      casualtiesReported,
      evacuationCount,
    });

    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/emergency/:id/review - Stage 8: Post-Incident Review & Debriefing
router.post("/:id/review", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      reviewedBy,
      commanderSignOff,
      rootCauseAnalysis,
      lessonsLearned,
      preventiveActionItems,
      agencyPerformanceRating,
    } = req.body;

    if (!commanderSignOff || !rootCauseAnalysis) {
      return res.status(400).json({
        success: false,
        error: "commanderSignOff and rootCauseAnalysis are required for post-incident review.",
      });
    }

    const result = await EmergencyResponseService.submitPostIncidentReview(id, {
      reviewedBy: reviewedBy || "Chief Safety Inspector",
      commanderSignOff,
      rootCauseAnalysis,
      lessonsLearned: lessonsLearned || ["Maintain 50m clear radius around trunk valves."],
      preventiveActionItems: preventiveActionItems || ["Schedule quarterly ultrasonic thickness inspection."],
      agencyPerformanceRating: agencyPerformanceRating || { FIRE_101: 5, AMBULANCE_108: 5, POLICE_112: 4 },
    });

    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
