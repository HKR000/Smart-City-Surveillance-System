import { Router, Request, Response } from "express";
import { RoutingRepository } from "../services/RoutingRepository";
import { RoutingEngine } from "../services/RoutingEngine";
import { RoutingValidator } from "../services/RoutingValidator";
import { CivicCaseRepository } from "../services/CivicCaseRepository";
import { CivicCaseService } from "../services/CivicCaseService";
import { AuthService } from "../services/AuthService";

const router = Router();

// 1. GET /api/routing/hierarchy
router.get("/hierarchy", (req: Request, res: Response) => {
  try {
    const hierarchy = RoutingRepository.getFullHierarchy();
    res.json(hierarchy);
  } catch (err: any) {
    console.error("[RoutingRoutes] Error fetching hierarchy:", err);
    res.status(500).json({ error: "Failed to fetch routing hierarchy", details: err.message });
  }
});

// 2. GET /api/routing/rules
router.get("/rules", (req: Request, res: Response) => {
  try {
    const rules = RoutingRepository.getRules();
    res.json(rules);
  } catch (err: any) {
    res.status(500).json({ error: "Failed to fetch routing rules", details: err.message });
  }
});

// 3. POST /api/routing/rules
router.post("/rules", (req: Request, res: Response) => {
  try {
    const { name, description, priority, conditions, actions } = req.body;
    if (!name || !actions?.targetDepartmentId) {
      res.status(400).json({ error: "Rule name and targetDepartmentId are required." });
      return;
    }

    const id = req.body.id || `RULE-${Date.now().toString(36).toUpperCase()}`;
    const newRule = RoutingRepository.saveRule({
      id,
      name,
      description: description || "",
      enabled: req.body.enabled !== false,
      priority: Number(priority) || 50,
      conditions: conditions || {},
      actions,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    res.status(201).json(newRule);
  } catch (err: any) {
    res.status(500).json({ error: "Failed to create rule", details: err.message });
  }
});

// 4. PUT /api/routing/rules/:id
router.put("/rules/:id", (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const existing = RoutingRepository.getRuleById(id);
    if (!existing) {
      res.status(404).json({ error: `Rule ${id} not found.` });
      return;
    }

    const updated = RoutingRepository.saveRule({
      ...existing,
      ...req.body,
      id,
      updatedAt: new Date().toISOString(),
    });

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: "Failed to update rule", details: err.message });
  }
});

// 5. DELETE /api/routing/rules/:id
router.delete("/rules/:id", (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const success = RoutingRepository.deleteRule(id);
    if (!success) {
      res.status(404).json({ error: `Rule ${id} not found.` });
      return;
    }
    res.json({ success: true, deletedRuleId: id });
  } catch (err: any) {
    res.status(500).json({ error: "Failed to delete rule", details: err.message });
  }
});

// 6. PATCH /api/routing/rules/:id/toggle
router.patch("/rules/:id/toggle", (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { enabled } = req.body;
    const rule = RoutingRepository.toggleRule(id, Boolean(enabled));
    if (!rule) {
      res.status(404).json({ error: `Rule ${id} not found.` });
      return;
    }
    res.json(rule);
  } catch (err: any) {
    res.status(500).json({ error: "Failed to toggle rule", details: err.message });
  }
});

// 7. GET /api/routing/forbidden-pairings
router.get("/forbidden-pairings", (req: Request, res: Response) => {
  try {
    const forbidden = RoutingRepository.getForbiddenPairings();
    res.json(forbidden);
  } catch (err: any) {
    res.status(500).json({ error: "Failed to fetch forbidden pairings", details: err.message });
  }
});

// 8. POST /api/routing/simulate
router.post("/simulate", (req: Request, res: Response) => {
  try {
    const { title, category, subcategory, description, wardZone, severity, isEmergency, forcedDepartmentId, manualOverride, overrideJustification } = req.body;
    if (!category) {
      res.status(400).json({ error: "Category is required for routing simulation." });
      return;
    }

    const simulation = RoutingEngine.simulateRouting({
      title: title || "Simulated Case",
      category,
      subcategory,
      description: description || "Simulation test description",
      wardZone: wardZone || "Ward 14 - Sector 62",
      severity: severity || "Medium",
      isEmergency: Boolean(isEmergency),
      forcedDepartmentId,
      manualOverride: Boolean(manualOverride),
      overrideJustification,
      actor: {
        id: "sim-user",
        name: "Command Simulator",
        role: "Administrator",
        department: "Oversight",
      },
    });

    res.json(simulation);
  } catch (err: any) {
    console.error("[RoutingRoutes] Simulation error:", err);
    res.status(500).json({ error: "Routing simulation failed", details: err.message });
  }
});

// 9. POST /api/routing/reassign/:caseId
router.post("/reassign/:caseId", async (req: Request, res: Response) => {
  try {
    const { caseId } = req.params;
    const { newDepartmentId, newTeamId, newWorkerId, newWardZone, justification, supervisorOverride, actor } = req.body;

    if (!newDepartmentId || !justification) {
      res.status(400).json({ error: "newDepartmentId and justification are required for reassignment." });
      return;
    }

    const actorPayload = actor || {
      id: "duty-officer",
      name: "Duty Commander",
      role: "City Administrator",
      department: "Central Operations",
    };

    const result = await RoutingEngine.reassignCase(caseId, {
      newDepartmentId,
      newTeamId,
      newWorkerId,
      newWardZone,
      justification,
      supervisorOverride: Boolean(supervisorOverride),
      actor: actorPayload,
    });

    if (!result.success) {
      res.status(422).json({ error: result.error });
      return;
    }

    res.json(result);
  } catch (err: any) {
    console.error("[RoutingRoutes] Reassignment error:", err);
    res.status(500).json({ error: "Reassignment execution failed", details: err.message });
  }
});

// 10. GET /api/routing/audit
router.get("/audit", async (req: Request, res: Response) => {
  try {
    const cases = await CivicCaseRepository.getAll();
    const allAuditRecords = cases
      .flatMap((c) => (c.responsibilityHistory || []).map((r) => ({ ...r, caseTitle: c.title, caseCurrentStatus: c.status })))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    res.json(allAuditRecords);
  } catch (err: any) {
    res.status(500).json({ error: "Failed to fetch responsibility audit feed", details: err.message });
  }
});

// 11. GET /api/routing/recommendations - Auto-evaluate all cases and compute live team availability
router.get("/recommendations", async (req: Request, res: Response) => {
  try {
    const cases = await CivicCaseRepository.getAll();
    const departments = RoutingRepository.getDepartments();
    const allTeams = RoutingRepository.getTeams();

    // Compute live active case count per team directly from SQLite cases
    const activeStatuses = new Set(["REPORTED", "RECEIVED", "VALIDATING", "VALIDATED", "TRIAGED", "ASSIGNED", "DISPATCHED", "ACKNOWLEDGED", "IN_PROGRESS", "ESCALATED"]);
    const liveTeamLoad: Record<string, number> = {};
    for (const c of cases) {
      if (activeStatuses.has(c.status) && c.assignedTeam) {
        const key = c.assignedTeam.toLowerCase();
        liveTeamLoad[key] = (liveTeamLoad[key] || 0) + 1;
      }
    }

    const allUsers = AuthService.getAllUsers();
    const enrichedTeams = allTeams.map((t) => {
      const liveCount = liveTeamLoad[t.name.toLowerCase()] || 0;
      const lead = t.leadWorkerId ? RoutingRepository.getWorkerById(t.leadWorkerId) : undefined;
      const teamHeadUsername = RoutingRepository.getTeamHeadUsername(t.id);
      const headUser = allUsers.find((u: any) => u.username?.toLowerCase() === teamHeadUsername.toLowerCase());
      return {
        ...t,
        activeCasesCount: liveCount,
        availability: liveCount === 0 ? "FREE" : liveCount <= 2 ? "LOW_LOAD" : "BUSY",
        teamHeadUsername,
        teamHeadName: headUser?.name || lead?.name || "Team Head",
        leadWorkerName: headUser?.name || lead?.name || "Team Head",
      };
    });

    const departmentSummary = departments.map((d) => {
      const deptTeams = enrichedTeams
        .filter((t) => t.departmentId === d.id)
        .sort((a, b) => a.activeCasesCount - b.activeCasesCount);
      return {
        id: d.id,
        name: d.name,
        code: d.code,
        totalTeams: deptTeams.length,
        freeTeamsCount: deptTeams.filter((t) => t.availability === "FREE").length,
        teams: deptTeams,
      };
    });

    const pendingStatuses = new Set(["REPORTED", "RECEIVED", "VALIDATING", "VALIDATED", "TRIAGED", "AWAITING_INFORMATION"]);

    const recommendations = cases.map((c) => {
      const resolution = RoutingEngine.resolveRouting({
        caseId: c.id,
        title: c.title,
        category: c.category || c.subcategory || "Infrastructure",
        subcategory: c.subcategory,
        description: c.description,
        wardZone: c.wardZone,
        location: c.location,
        severity: c.severity,
        isEmergency: c.severity === "Critical",
      });

      const recDept = resolution.hierarchy.department;
      const deptTeams = enrichedTeams
        .filter((t) => t.departmentId === recDept.id)
        .sort((a, b) => a.activeCasesCount - b.activeCasesCount);

      const bestFreeTeam = deptTeams[0] || resolution.hierarchy.team;

      return {
        case: {
          id: c.id,
          title: c.title,
          description: c.description,
          category: c.category,
          subcategory: c.subcategory,
          severity: c.severity,
          status: c.status,
          wardZone: c.wardZone,
          location: c.location,
          department: c.department,
          assignedTeam: c.assignedTeam,
          createdAt: c.createdAt,
          reporter: c.reporter,
        },
        needsApproval: pendingStatuses.has(c.status) || !c.assignedTeam,
        recommendation: {
          department: { id: recDept.id, name: recDept.name, code: recDept.code },
          team: bestFreeTeam,
          availableTeams: deptTeams,
          decisionType: resolution.decisionType,
          reasons: resolution.reasons,
          sopReference: c.sopStep || c.aiRecommendations?.sopReference || "Standard Municipal Dispatch SOP",
        },
      };
    });

    res.json({
      recommendations,
      departmentSummary,
      stats: {
        totalCases: cases.length,
        pendingApproval: recommendations.filter((r) => r.needsApproval).length,
        totalFreeTeams: enrichedTeams.filter((t) => t.availability === "FREE").length,
        totalTeams: enrichedTeams.length,
      },
    });
  } catch (err: any) {
    console.error("[RoutingRoutes] Error generating recommendations:", err);
    res.status(500).json({ error: "Failed to generate routing recommendations", details: err.message });
  }
});

// 12. POST /api/routing/approve/:caseId - Admin reviews & approves automatic routing in one click
router.post("/approve/:caseId", async (req: Request, res: Response) => {
  try {
    const { caseId } = req.params;
    const { departmentId, teamId, justification, actor } = req.body;

    const existingCase = await CivicCaseService.getCaseById(caseId);
    if (!existingCase) {
      res.status(404).json({ error: `Case ${caseId} not found.` });
      return;
    }

    const dept = departmentId
      ? RoutingRepository.getDepartmentById(departmentId)
      : RoutingEngine.resolveRouting({
          caseId,
          title: existingCase.title,
          category: existingCase.category || existingCase.subcategory || "Infrastructure",
          subcategory: existingCase.subcategory,
          description: existingCase.description,
          wardZone: existingCase.wardZone,
          severity: existingCase.severity,
        }).hierarchy.department;

    if (!dept) {
      res.status(400).json({ error: "Target department could not be resolved." });
      return;
    }

    const deptTeams = RoutingRepository.getTeams(dept.id);
    const team = teamId
      ? RoutingRepository.getTeamById(teamId)
      : deptTeams[0];

    const leadWorker = team?.leadWorkerId ? RoutingRepository.getWorkerById(team.leadWorkerId) : undefined;
    const teamHeadUsername = RoutingRepository.getTeamHeadUsername(team?.id || team?.name);
    const targetStatus = existingCase.status === "DISPATCHED" || existingCase.status === "IN_PROGRESS" ? existingCase.status : "DISPATCHED";
    const actorObj = actor || { id: "user-admin", name: "admin", role: "Admin" };
    const justifText = justification || `Admin approved AI Auto-Routing to ${dept.name} (${team?.name || "Department Squad"}). Assigned to Team Head: ${teamHeadUsername}.`;

    const transitionResult = await CivicCaseService.transitionStatus(
      caseId,
      targetStatus,
      actorObj,
      justifText,
      {
        department: dept.name,
        assignedTeam: team?.name || `${dept.name} Rapid Squad`,
        assignedAuthority: teamHeadUsername,
      }
    );

    if (!transitionResult.success) {
      res.status(400).json({ error: transitionResult.error || "Failed to transition case status." });
      return;
    }

    res.json({
      success: true,
      case: transitionResult.case,
      routedTo: {
        department: dept.name,
        team: team?.name || `${dept.name} Rapid Squad`,
        teamHead: teamHeadUsername,
        worker: leadWorker?.name || teamHeadUsername,
      },
    });
  } catch (err: any) {
    console.error("[RoutingRoutes] Approval error:", err);
    res.status(500).json({ error: "Failed to approve and route case", details: err.message });
  }
});

export default router;
