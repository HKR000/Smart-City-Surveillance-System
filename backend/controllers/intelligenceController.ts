import { Request, Response } from "express";
import { CivicIntelligenceService } from "../services/ai/CivicIntelligenceService";
import { CivicCaseRepository } from "../services/CivicCaseRepository";

export class IntelligenceController {
  /**
   * Run triage on a case
   */
  static async triageCase(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const rec = await CivicIntelligenceService.triageCase(id);
      res.json(rec);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * Detect duplicates for a case
   */
  static async detectDuplicates(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const rec = await CivicIntelligenceService.detectDuplicates(id);
      res.json(rec);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * Find similar cases
   */
  static async getSimilarCases(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const rec = await CivicIntelligenceService.getSimilarCases(id);
      res.json(rec);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * Summarize a case
   */
  static async summarizeCase(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const rec = await CivicIntelligenceService.summarizeCase(id);
      res.json(rec);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * Draft citizen response
   */
  static async draftCitizenResponse(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { channel } = req.body;
      const rec = await CivicIntelligenceService.draftCitizenResponse(id, channel || "PORTAL");
      res.json(rec);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * Submit Human-in-the-Loop decision (ACCEPT, MODIFY, REJECT)
   */
  static async submitDecision(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { recommendationId, action, notes, modifiedValue } = req.body;

      if (!recommendationId || !action) {
        res.status(400).json({ error: "Missing recommendationId or action (ACCEPT | MODIFY | REJECT)" });
        return;
      }

      const user = (req as any).user;
      const actor = user
        ? { id: user.id, name: user.username, role: user.role }
        : { id: "console-op", name: req.body.officerName || "Control Room Officer", role: req.body.officerRole || "Surveillance Operator" };

      const updatedCase = await CivicIntelligenceService.submitDecision(
        id,
        recommendationId,
        action,
        actor,
        notes,
        modifiedValue
      );

      res.json(updatedCase);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  }

  /**
   * Get macro incident clusters
   */
  static async getClusters(req: Request, res: Response): Promise<void> {
    try {
      const clusters = await CivicIntelligenceService.getIncidentClusters();
      res.json(clusters);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * Get emerging localized problems
   */
  static async getEmergingProblems(req: Request, res: Response): Promise<void> {
    try {
      const alerts = await CivicIntelligenceService.getEmergingProblems();
      res.json(alerts);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * Get recurring chronic infrastructure hazards
   */
  static async getRecurringInfrastructure(req: Request, res: Response): Promise<void> {
    try {
      const hazards = await CivicIntelligenceService.getRecurringInfrastructure();
      res.json(hazards);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * Get predictive maintenance recommendations
   */
  static async getPredictiveMaintenance(req: Request, res: Response): Promise<void> {
    try {
      const signals = await CivicIntelligenceService.getPredictiveMaintenance();
      res.json(signals);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * Generate authority briefing
   */
  static async generateBriefing(req: Request, res: Response): Promise<void> {
    try {
      const { role, period } = req.body;
      const briefing = await CivicIntelligenceService.generateBriefing(role, period);
      res.json(briefing);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
}
