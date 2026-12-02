import { Request, Response } from "express";
import { CityService } from "../services/CityService";

export class CityController {
  static async getState(req: Request, res: Response): Promise<void> {
    try {
      // In the future, this will wait CityService.getStateFromDB()
      const state = CityService.getState();
      res.json(state);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  // Stubs for other endpoints being migrated...
  static async spatialQuery(req: Request, res: Response): Promise<void> {
    const { queryType, radiusMeters, referenceLocation, incidentId } = req.body;
    if (!referenceLocation) {
      res.status(400).json({ error: "Reference location is required" });
      return;
    }
    // Simulation placeholder logic for now
    res.json({ queryType, matches: [], distanceMeters: 0 });
  }

  static async reportIncident(req: Request, res: Response): Promise<void> {
    // Handling of incident reports by citizens
    res.json({ message: "Incident logged." });
  }
}
