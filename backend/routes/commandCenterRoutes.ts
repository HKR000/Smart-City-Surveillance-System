import { Router, Request, Response } from "express";
import { CommandCenterService } from "../services/CommandCenterService";

const router = Router();

// GET /api/command-center/overview
router.get("/overview", async (req: Request, res: Response) => {
  try {
    const wardFilter = req.query.ward as string | undefined;
    const overview = await CommandCenterService.getOverview(wardFilter);
    res.json(overview);
  } catch (error) {
    console.error("Failed to load Command Center overview:", error);
    res.status(500).json({ error: "Failed to load Command Center overview" });
  }
});

// GET /api/command-center/queue
router.get("/queue", async (req: Request, res: Response) => {
  try {
    const wardFilter = req.query.ward as string | undefined;
    const queueType = (req.query.type as string) || "immediate";
    const overview = await CommandCenterService.getOverview(wardFilter);

    if (queueType === "critical") {
      return res.json(overview.criticalIncidents);
    } else if (queueType === "sla") {
      return res.json(overview.slaRisk.casesAtRisk);
    } else if (queueType === "escalated") {
      return res.json(overview.escalationQueue);
    } else if (queueType === "aging") {
      return res.json(overview.agingCases);
    }

    return res.json(overview.prioritizedQueue);
  } catch (error) {
    console.error("Failed to load Command Center queue:", error);
    res.status(500).json({ error: "Failed to load Command Center queue" });
  }
});

export default router;
