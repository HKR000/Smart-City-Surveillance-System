import express from "express";
import { SlaRepository } from "../services/SlaRepository";
import { SlaEngine } from "../services/SlaEngine";
import { CivicCaseRepository } from "../services/CivicCaseRepository";
import { CivicCaseService } from "../services/CivicCaseService";

const router = express.Router();

/**
 * GET /api/sla/summary
 * Returns city-wide SLA health statistics and department compliance rankings.
 */
router.get("/summary", async (req, res) => {
  try {
    const cases = await CivicCaseService.getAllCases();
    const summary = SlaEngine.getCitySummary(cases);
    res.json(summary);
  } catch (err: any) {
    console.error("[SlaRoutes] Error fetching summary:", err);
    res.status(500).json({ error: "Failed to generate SLA summary" });
  }
});

/**
 * GET /api/sla/policies
 * Returns all configured SLA policies.
 */
router.get("/policies", (req, res) => {
  try {
    const policies = SlaRepository.getAllPolicies();
    res.json(policies);
  } catch (err: any) {
    console.error("[SlaRoutes] Error fetching policies:", err);
    res.status(500).json({ error: "Failed to fetch SLA policies" });
  }
});

/**
 * POST /api/sla/policies
 * Creates or updates an SLA policy.
 */
router.post("/policies", (req, res) => {
  try {
    const {
      id,
      name,
      description,
      enabled = true,
      departmentId = "*",
      category = "*",
      severity = "*",
      jurisdiction = "*",
      targetResolutionHours = 24,
      warningThresholdPct = 70,
      atRiskThresholdPct = 85,
      escalationTiers = []
    } = req.body;

    if (!name) {
      return res.status(400).json({ error: "Policy name is required." });
    }

    const policyId = id || `POL-${Date.now()}`;
    const policy = {
      id: policyId,
      name,
      description: description || "",
      enabled: Boolean(enabled),
      departmentId,
      category,
      severity,
      jurisdiction,
      targetResolutionHours: Number(targetResolutionHours),
      warningThresholdPct: Number(warningThresholdPct),
      atRiskThresholdPct: Number(atRiskThresholdPct),
      escalationTiers
    };

    SlaRepository.savePolicy(policy);
    res.status(201).json({ message: "Policy saved successfully", policy });
  } catch (err: any) {
    console.error("[SlaRoutes] Error saving policy:", err);
    res.status(500).json({ error: "Failed to save SLA policy" });
  }
});

/**
 * PATCH /api/sla/policies/:id/toggle
 * Enables or disables an SLA policy.
 */
router.patch("/policies/:id/toggle", (req, res) => {
  try {
    const { id } = req.params;
    const newState = SlaRepository.togglePolicy(id);
    res.json({ id, enabled: newState });
  } catch (err: any) {
    console.error("[SlaRoutes] Error toggling policy:", err);
    res.status(500).json({ error: "Failed to toggle SLA policy" });
  }
});

/**
 * GET /api/sla/cases/:id
 * Returns live deterministic SLA calculation and milestones for a case.
 */
router.get("/cases/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const c = await CivicCaseService.getCaseById(id);
    if (!c) return res.status(404).json({ error: "Case not found" });

    const calculation = SlaEngine.calculateCaseSla(c);
    res.json({
      caseId: c.id,
      milestones: c.milestones,
      calculation,
      escalation: c.escalation
    });
  } catch (err: any) {
    console.error("[SlaRoutes] Error fetching case SLA:", err);
    res.status(500).json({ error: "Failed to fetch case SLA" });
  }
});

/**
 * POST /api/sla/cases/:id/escalate
 * Triggers manual authority escalation.
 */
router.post("/cases/:id/escalate", async (req, res) => {
  try {
    const { id } = req.params;
    const {
      reason,
      actorName = "Authority Operator",
      actorRole = "Supervisor",
      escalateToRole
    } = req.body;

    if (!reason || reason.trim().length < 5) {
      return res.status(400).json({ error: "Escalation reason (min 5 chars) is mandatory." });
    }

    const updated = await SlaEngine.manualEscalate(
      id,
      { id: "usr-" + Date.now(), name: actorName, role: actorRole },
      reason,
      escalateToRole
    );

    res.json({
      message: `Case ${id} successfully escalated to Level ${updated.escalation?.level}.`,
      case: updated
    });
  } catch (err: any) {
    console.error("[SlaRoutes] Error escalating case:", err);
    res.status(500).json({ error: err.message || "Failed to escalate case" });
  }
});

/**
 * POST /api/sla/evaluate-batch
 * Batch evaluates all active cases to check approaching breach warnings and trigger auto-escalations.
 */
router.post("/evaluate-batch", async (req, res) => {
  try {
    const cases = await CivicCaseRepository.getAll();
    const activeCases = cases.filter(
      c => c.status !== "RESOLVED" && c.status !== "VERIFIED" && c.status !== "CLOSED"
    );

    const results = [];
    for (const c of activeCases) {
      const evalRes = await SlaEngine.evaluateActiveCase(c.id);
      if (evalRes.actionsTriggered.length > 0) {
        results.push({
          caseId: c.id,
          actions: evalRes.actionsTriggered,
          breachState: evalRes.calculation.breachState
        });
      }
    }

    res.json({
      evaluatedCount: activeCases.length,
      actionsCount: results.length,
      triggeredActions: results
    });
  } catch (err: any) {
    console.error("[SlaRoutes] Error running batch evaluation:", err);
    res.status(500).json({ error: "Batch evaluation failed" });
  }
});

export default router;
