import { Request, Response } from "express";
import { CivicCaseService } from "../services/CivicCaseService";
import { CivicCaseStatus } from "../../src/types";

export class CaseController {
  static async listCases(req: Request, res: Response): Promise<void> {
    try {
      const { 
        status, 
        department, 
        severity, 
        wardZone, 
        type, 
        search, 
        assignedTeam, 
        assignedAuthority,
        page,
        limit,
        sortBy,
        sortOrder,
        paginate
      } = req.query;

      const user = (req as any).user;
      const userRole = (user?.role || "").toLowerCase();
      const isAdmin = userRole.includes("admin");
      const isField = userRole.includes("field");
      const isCitizen = userRole.includes("citizen");

      // Role-Based Secrecy & Data Scoping:
      // 1. Citizens: Can see ALL cases for public transparency, but ONLY case name and resolved/not-resolved status.
      // 2. Field Ops (Resolvers): Strictly scope to cases assigned to this specific Team Head ID
      let cases = await CivicCaseService.getAllCases({
        status: status as string,
        department: department as string,
        severity: severity as string,
        wardZone: wardZone as string,
        type: type as string,
        search: search as string,
        assignedTeam: assignedTeam as string,
        assignedAuthority: assignedAuthority as string,
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        sortBy: sortBy as any,
        sortOrder: sortOrder as any,
      });

      // Strict Team Head isolation: Field Ops ONLY see tasks assigned to their Team Head ID
      if (isField && user?.username) {
        const myId = user.username.toLowerCase();
        cases = cases.filter(
          (c) => (c.assignedAuthority || "").toLowerCase() === myId
        );
      }

      // Privacy Masking for Field Operatives (Resolvers do not need victim contact PII)
      if (isField) {
        cases = cases.map(c => ({
          ...c,
          reporter: {
            name: c.reporter?.anonymous ? "Anonymous Citizen" : "Citizen Reporter (Verified)",
            phone: c.reporter?.phone 
              ? c.reporter.phone.replace(/(\+?\d{2,4}\s?\d{2,3})\d{5}/, "$1*****") 
              : "Protected (Contact Dispatcher)",
            email: c.reporter?.email 
              ? c.reporter.email.replace(/(.{2})(.*)(@.*)/, "$1***$3") 
              : undefined,
            role: "Citizen",
            anonymous: true,
          }
        }));
      }

      // Public Transparency Masking for Citizens: ONLY expose case name (title) and resolved/not-resolved status
      if (isCitizen || (!isAdmin && !isField)) {
        cases = cases.map(c => {
          const isResolved = ["RESOLVED", "VERIFIED", "CLOSED"].includes(String(c.status || "").toUpperCase());
          return {
            id: c.id,
            title: c.title,
            status: isResolved ? "RESOLVED" : "NOT_RESOLVED",
            isResolved,
            createdAt: c.createdAt,
            updatedAt: c.updatedAt,
          } as any;
        });
      }

      const paginationMeta = (cases as any).pagination || {
        total: cases.length,
        page: Number(page) || 1,
        limit: Number(limit) || cases.length,
        totalPages: 1,
      };

      res.setHeader("X-Total-Count", String(paginationMeta.total));

      if (paginate === "true" || page || limit) {
        res.json({
          cases,
          pagination: paginationMeta,
        });
      } else {
        res.json(cases);
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  static async getCase(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const caseItem = await CivicCaseService.getCaseById(id);
      if (!caseItem) {
        res.status(404).json({ error: `Civic Case #${id} not found.` });
        return;
      }

      const user = (req as any).user;
      const userRole = (user?.role || "").toLowerCase();
      const isAdmin = userRole.includes("admin");
      const isField = userRole.includes("field");

      // Strict Team Head check on single case lookup
      if (isField && user?.username && (caseItem.assignedAuthority || "").toLowerCase() !== user.username.toLowerCase()) {
        res.status(403).json({ error: "Access Denied: This case is assigned to another Team Head." });
        return;
      }

      // Field Ops: Resolvers receive technical hazard details but protected reporter PII
      if (isField && caseItem.reporter) {
        caseItem.reporter = {
          name: caseItem.reporter.anonymous ? "Anonymous Citizen" : "Citizen Reporter (Verified)",
          phone: caseItem.reporter.phone 
            ? caseItem.reporter.phone.replace(/(\+?\d{2,4}\s?\d{2,3})\d{5}/, "$1*****") 
            : "Protected (Contact Dispatcher)",
          email: caseItem.reporter.email 
            ? caseItem.reporter.email.replace(/(.{2})(.*)(@.*)/, "$1***$3") 
            : undefined,
          role: "Citizen",
          anonymous: true,
        };
      } else if (!isAdmin) {
        // Citizens / Public tracking: Filter out internal comments & sensitive officer logs
        if (caseItem.comments) {
          caseItem.comments = caseItem.comments.filter(c => !c.isInternal);
        }
        if (caseItem.auditHistory) {
          caseItem.auditHistory = caseItem.auditHistory.map(a => ({
            ...a,
            actor: { id: "officer", name: "Municipal Authority", role: a.actor?.role || "Staff" },
            justification: a.action === "STATUS_TRANSITIONED" ? `Status updated to ${caseItem.status}.` : "Processing grievance.",
          }));
        }
      }

      res.json(caseItem);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  static async createCase(req: Request, res: Response): Promise<void> {
    try {
      const { title, description, location, severity, urgency, department, category, subcategory, reporter, imageUrl, sopStep, reportingSource } = req.body;

      if (!title || !description || !location || typeof location.lat !== "number" || typeof location.lng !== "number") {
        res.status(400).json({ error: "Title, description, and valid location coordinates (lat, lng) are required." });
        return;
      }

      const user = (req as any).user;
      const actor = user
        ? { id: user.id, name: user.username, role: user.role }
        : undefined;

      const created = await CivicCaseService.createCase({
        title,
        description,
        location,
        severity,
        urgency,
        department,
        category,
        subcategory,
        reporter: reporter || { name: user?.username || "Citizen Reporter", role: user?.role || "Citizen" },
        imageUrl,
        sopStep,
        reportingSource,
        actor,
      });

      res.status(201).json(created);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  }

  static async transitionStatus(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { newStatus, justification, department, assignedAuthority, assignedTeam, resolutionSummary, workOrderDetails, proofPhotoUrl, feedbackRating, closingRemarks, escalationReason, escalatedTo } = req.body;

      if (!newStatus || !justification) {
        res.status(400).json({ error: "Both 'newStatus' and an operational 'justification' note are mandatory." });
        return;
      }

      const user = (req as any).user;
      const actor = user
        ? { id: user.id, name: user.username, role: user.role }
        : { id: "operator-console", name: req.body.actorName || "Control Room Operator", role: req.body.actorRole || "Surveillance Operator" };

      const result = await CivicCaseService.transitionStatus(
        id,
        newStatus as CivicCaseStatus,
        actor,
        justification,
        {
          department,
          assignedAuthority,
          assignedTeam,
          resolutionSummary,
          workOrderDetails,
          proofPhotoUrl,
          feedbackRating,
          closingRemarks,
          escalationReason,
          escalatedTo,
        }
      );

      if (!result.success) {
        res.status(400).json({ error: result.error });
        return;
      }

      res.json(result.case);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  static async addComment(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { text, isInternal } = req.body;

      if (!text || text.trim().length === 0) {
        res.status(400).json({ error: "Comment text cannot be blank." });
        return;
      }

      const user = (req as any).user;
      const author = user
        ? { id: user.id, name: user.username, role: user.role }
        : { id: "anon", name: req.body.authorName || "Citizen", role: req.body.authorRole || "Citizen" };

      const updated = await CivicCaseService.addComment(id, author, text, !!isInternal);
      if (!updated) {
        res.status(404).json({ error: `Case ${id} not found.` });
        return;
      }

      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  static async verifyCase(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { rating, feedback, proofPhotoUrl } = req.body;

      const user = (req as any).user;
      const actor = user
        ? { id: user.id, name: user.username, role: user.role }
        : { id: "citizen-verifier", name: req.body.verifierName || "Citizen Verifier", role: "Citizen" };

      const result = await CivicCaseService.transitionStatus(
        id,
        "VERIFIED",
        actor,
        feedback || "Citizen inspected resolution on-site and confirmed satisfactory repair.",
        {
          feedbackRating: rating || 5,
          proofPhotoUrl,
        }
      );

      if (!result.success) {
        res.status(400).json({ error: result.error });
        return;
      }

      res.json(result.case);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  static async getSummaryStats(req: Request, res: Response): Promise<void> {
    try {
      const stats = await CivicCaseService.getSummaryStats();
      res.json(stats);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  static async addEvidence(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { url, caption, type, phase } = req.body;

      if (!url) {
        res.status(400).json({ error: "Photo or document 'url' is required." });
        return;
      }

      const user = (req as any).user;
      const actor = user
        ? { id: user.id, name: user.username, role: user.role }
        : { id: "field-worker-1", name: req.body.actorName || "Field Responder", role: req.body.actorRole || "Field_Worker" };

      const updated = await CivicCaseService.addEvidence(
        id,
        { url, caption, type, phase },
        actor
      );

      if (!updated) {
        res.status(404).json({ error: `Case ${id} not found.` });
        return;
      }

      res.status(201).json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  static async recordFieldInspection(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { notes, arrivedAtLocation, coordinates, safetyHazards } = req.body;

      if (!notes || notes.trim().length < 5) {
        res.status(400).json({ error: "Physical inspection observations (min 5 characters) are required." });
        return;
      }

      const user = (req as any).user;
      const actor = user
        ? { id: user.id, name: user.username, role: user.role }
        : { id: "field-worker-1", name: req.body.actorName || "Field Responder", role: req.body.actorRole || "Field_Worker" };

      const updated = await CivicCaseService.recordFieldInspection(
        id,
        { notes, arrivedAtLocation, coordinates, safetyHazards },
        actor
      );

      if (!updated) {
        res.status(404).json({ error: `Case ${id} not found.` });
        return;
      }

      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  static async requestReassignment(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { reason, suggestedDepartment, suggestedTeam, inabilityCategory } = req.body;

      if (!reason || reason.trim().length < 5) {
        res.status(400).json({ error: "A detailed operational reason (min 5 characters) is required." });
        return;
      }

      const user = (req as any).user;
      const actor = user
        ? { id: user.id, name: user.username, role: user.role }
        : { id: "field-worker-1", name: req.body.actorName || "Field Responder", role: req.body.actorRole || "Field_Worker" };

      const result = await CivicCaseService.requestReassignment(
        id,
        { reason, suggestedDepartment, suggestedTeam, inabilityCategory },
        actor
      );

      if (!result.success) {
        res.status(400).json({ error: result.error });
        return;
      }

      res.json(result.case);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  static async extractCaseFromNaturalInput(req: Request, res: Response): Promise<void> {
    try {
      const { text, location, imageUrl, videoFrameBase64, visualEvidenceSummary } = req.body;
      const mediaAttached = Boolean(imageUrl || videoFrameBase64);
      let input = (text && typeof text === "string") ? text.trim() : "";
      
      if (!input && !mediaAttached) {
        res.status(400).json({ error: "Please describe the problem or attach a photo / video." });
        return;
      }

      if (!input && mediaAttached) {
        input = visualEvidenceSummary || "On-spot citizen visual evidence recorded via mobile phone camera.";
      }

      const lower = input.toLowerCase();

      // 1. Contextual Clues Extraction
      const contextClues: string[] = [];
      if (lower.includes("school") || lower.includes("children") || lower.includes("student")) {
        contextClues.push("School Zone: Elevated child & pedestrian vulnerability");
      }
      if (lower.includes("swerv") || lower.includes("brake") || lower.includes("skid") || lower.includes("hit")) {
        contextClues.push("Traffic Hazard: Active vehicular swerving / collision risk");
      }
      if (lower.includes("hospital") || lower.includes("ambulance") || lower.includes("patient")) {
        contextClues.push("Medical Corridor: Emergency vehicle access priority");
      }
      if (lower.includes("night") || lower.includes("dark") || lower.includes("crime") || lower.includes("unsafe")) {
        contextClues.push("Night Safety: Elevated risk due to low visibility or dark corridor");
      }
      if (lower.includes("flooding") || lower.includes("overflow") || lower.includes("smell") || lower.includes("odor")) {
        contextClues.push("Public Health & Sanitation: Environmental contamination hazard");
      }

      // 2. Extracted Landmark / Location from text
      let extractedLocation = location?.address || "";
      const locationMatches = input.match(/(?:outside|near|opposite|behind|at|on|along)\s+([a-zA-Z0-9\s,\-]+?)(?:\.|$|,|and\s)/i);
      if (locationMatches && locationMatches[1]) {
        extractedLocation = locationMatches[1].trim();
      }
      if (!extractedLocation) {
        extractedLocation = "Sector 62, Noida Urban Corridor";
      }

      // 3. Domain, Category, Severity & Department Determination
      let category = "Roads & Street Infrastructure";
      let subcategory = "Pothole & Surface Defect";
      let department = "Public Works Department (PWD)";
      let severity = "Medium";
      let urgency = "Standard";
      let expectedSlaHours = 24;
      let problem = input.length > 70 ? `${input.substring(0, 67)}...` : input;

      if (lower.includes("pothole") || lower.includes("road") || lower.includes("asphalt") || lower.includes("gaddha") || lower.includes("footpath") || lower.includes("divider")) {
        category = "Roads & Street Infrastructure";
        subcategory = lower.includes("footpath") ? "Pedestrian Footpath Defect" : "Pothole & Surface Defect";
        department = "Public Works Department (PWD)";
        problem = lower.includes("pothole") ? "Road Pothole / Asphalt Cave-in" : "Road Surface Deterioration";
        
        if (contextClues.length > 0 || lower.includes("deep") || lower.includes("large") || lower.includes("danger")) {
          severity = "High";
          urgency = "High";
          expectedSlaHours = 24;
        } else {
          severity = "Medium";
          expectedSlaHours = 48;
        }
      } else if (lower.includes("water") || lower.includes("pipe") || lower.includes("leak") || lower.includes("burst") || lower.includes("drain") || lower.includes("sewer") || lower.includes("paani") || lower.includes("jal")) {
        category = "Water Supply & Urban Drainage";
        subcategory = lower.includes("sewer") ? "Sewer Line Overflow" : lower.includes("drain") ? "Blocked Stormwater Drain" : "Potable Water Pipeline Rupture";
        department = "Noida Jal Board";
        problem = lower.includes("burst") ? "Main Water Pipeline Burst" : lower.includes("sewer") ? "Raw Sewerage Overflow" : "Water Pipeline Leakage & Flooding";
        
        if (lower.includes("burst") || lower.includes("flooding") || lower.includes("contaminated")) {
          severity = "High";
          urgency = "Immediate";
          expectedSlaHours = 12;
        } else {
          severity = "Medium";
          expectedSlaHours = 24;
        }
      } else if (lower.includes("garbage") || lower.includes("waste") || lower.includes("trash") || lower.includes("kachra") || lower.includes("dump") || lower.includes("smell") || lower.includes("animal")) {
        category = "Public Waste & Sanitation";
        subcategory = lower.includes("dead") ? "Deceased Animal Removal" : lower.includes("dump") ? "Illegal Open Waste Dumping" : "Overflowing Community Dumpster";
        department = "Health & Sanitation Department";
        problem = lower.includes("dump") ? "Illegal Open Garbage Dump" : "Overflowing Trash Compactor";
        severity = lower.includes("hospital") || lower.includes("school") ? "High" : "Medium";
        expectedSlaHours = 12;
      } else if (lower.includes("light") || lower.includes("pole") || lower.includes("dark") || lower.includes("electric") || lower.includes("wire") || lower.includes("bijli")) {
        category = "Electrical & Streetlights";
        subcategory = lower.includes("wire") ? "Exposed Live Wire Hazard" : "Streetlight Outage Blackspot";
        department = "Electrical Maintenance Wing (PVVNL / Noida)";
        problem = lower.includes("wire") ? "Exposed Live Electrical Wire" : "Non-Functional Streetlight Cluster";
        if (lower.includes("wire") || lower.includes("spark")) {
          severity = "Critical";
          urgency = "Immediate";
          expectedSlaHours = 4;
        } else {
          severity = "Medium";
          expectedSlaHours = 48;
        }
      } else if (lower.includes("fire") || lower.includes("gas") || lower.includes("collapse") || lower.includes("cylinder") || lower.includes("aag")) {
        category = "Life-Safety Emergency";
        subcategory = lower.includes("gas") ? "Chemical / Gas Vapor Leak" : "Active Structural Fire";
        department = "Noida Fire Services & Disaster Control";
        problem = lower.includes("gas") ? "Hazardous Gas Leak" : "Structural Fire / Emergency";
        severity = "Critical";
        urgency = "Immediate";
        expectedSlaHours = 2;
      }

      res.json({
        success: true,
        extraction: {
          problem,
          originalDescription: input,
          category,
          subcategory,
          severity,
          urgency,
          department,
          expectedSlaHours,
          contextClues,
          extractedLocation,
          confidence: 94,
          coordinates: location || { lat: 28.6273, lng: 77.3725 }
        }
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
}

