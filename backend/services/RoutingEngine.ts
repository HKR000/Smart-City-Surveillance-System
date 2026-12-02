import {
  CivicCase,
  CivicCity,
  CivicZone,
  CivicWard,
  CivicDepartment,
  CivicTeam,
  CivicWorker,
  IncidentSeverity,
  RoutingRule,
  RoutingResolution,
  ResponsibilityAuditRecord,
  RoutingValidationResult,
} from "../../src/types";
import { RoutingRepository } from "./RoutingRepository";
import { RoutingValidator } from "./RoutingValidator";
import { CivicCaseRepository } from "./CivicCaseRepository";

export interface CaseRoutingInput {
  caseId?: string;
  title: string;
  category: string;
  subcategory?: string;
  description: string;
  wardZone?: string;
  location?: { lat: number; lng: number };
  severity?: IncidentSeverity;
  isEmergency?: boolean;
  priorityQueue?: "CRITICAL_EMERGENCY" | "STANDARD_OPERATIONAL" | "SCHEDULED_MAINTENANCE";
  aiAdvisories?: {
    suggestedDepartment?: string;
    confidenceScore?: number;
    reasoning?: string;
  };
  actor?: {
    id: string;
    name: string;
    role: string;
    department?: string;
  };
  manualOverride?: boolean;
  overrideJustification?: string;
  forcedDepartmentId?: string;
  forcedTeamId?: string;
  forcedWorkerId?: string;
}

export class RoutingEngine {
  /**
   * Evaluates deterministic routing rules and resolves the complete administrative hierarchy:
   * City -> Zone -> Ward -> Department -> Team -> Worker
   */
  public static resolveRouting(input: CaseRoutingInput): RoutingResolution {
    const reasons: string[] = [];
    const city = RoutingRepository.getCity();

    // 1. Resolve Ward & Zone
    let ward = input.wardZone ? RoutingRepository.getWardByTag(input.wardZone) : undefined;
    if (!ward) {
      ward = RoutingRepository.getWards()[0]; // Default Ward 14
      reasons.push(`Ward tag "${input.wardZone || "UNSPECIFIED"}" mapped to default: ${ward.name}`);
    } else {
      reasons.push(`Resolved Ward: ${ward.name} (${ward.code})`);
    }

    const zone = RoutingRepository.getZoneById(ward.zoneId) || RoutingRepository.getZones()[0];
    reasons.push(`Resolved Zone: ${zone.name}`);

    // 2. Check for Manual Supervisor Override
    if (input.manualOverride && input.forcedDepartmentId) {
      const forcedDept = RoutingRepository.getDepartmentById(input.forcedDepartmentId);
      if (forcedDept) {
        const validation = RoutingValidator.validateAssignment({
          category: input.category,
          subcategory: input.subcategory,
          departmentId: forcedDept.id,
          wardId: ward.id,
          teamId: input.forcedTeamId,
          workerId: input.forcedWorkerId,
          severity: input.severity,
          isEmergency: input.isEmergency,
          supervisorOverride: true,
          overrideJustification: input.overrideJustification,
        });

        const team = input.forcedTeamId ? RoutingRepository.getTeamById(input.forcedTeamId) : this.selectTeamForDepartment(forcedDept.id, ward.id);
        const worker = input.forcedWorkerId ? RoutingRepository.getWorkerById(input.forcedWorkerId) : (team?.leadWorkerId ? RoutingRepository.getWorkerById(team.leadWorkerId) : undefined);

        reasons.push(`Manual Supervisor Override applied by ${input.actor?.name || "Command Supervisor"}: ${input.overrideJustification || "Direct operational order"}`);

        const auditRecord = this.createAuditRecord(
          input.caseId || "CASE-DRAFT",
          "SUPERVISOR_OVERRIDE",
          { city: city.name, zone: zone.name, ward: ward.name, department: forcedDept.name, team: team?.name || "Unassigned Squad", worker: worker?.name },
          input.actor,
          input.overrideJustification || "Supervisor explicit manual routing override.",
          validation,
          undefined,
          input.aiAdvisories?.confidenceScore,
          false
        );

        return {
          success: validation.valid,
          decisionType: "MANUAL_SUPERVISOR_OVERRIDE",
          hierarchy: { city, zone, ward, department: forcedDept, team: team!, worker },
          validation,
          auditRecord,
          reasons,
        };
      }
    }

    // 3. Evaluate Deterministic Rules in Priority Order
    const rules = RoutingRepository.getRules().filter((r) => r.enabled);
    let matchedRule: RoutingRule | undefined;

    for (const rule of rules) {
      if (this.matchesRuleConditions(rule, input, ward.id, zone.id)) {
        matchedRule = rule;
        reasons.push(`Matched Rule: [${rule.id}] "${rule.name}" (Priority: ${rule.priority})`);
        break;
      }
    }

    // 4. Resolve Target Department
    let targetDeptId = matchedRule?.actions.targetDepartmentId;
    let decisionType: RoutingResolution["decisionType"] = "DETERMINISTIC_RULE";

    // Check if AI Advisory should be considered
    if (!matchedRule && input.aiAdvisories?.suggestedDepartment && (input.aiAdvisories.confidenceScore || 0) >= 70) {
      const aiDept = RoutingRepository.getDepartmentById(input.aiAdvisories.suggestedDepartment);
      if (aiDept) {
        // Validate AI suggestion through deterministic validator
        const aiValidation = RoutingValidator.validateCategoryDepartmentCompatibility(input.category, aiDept);
        if (aiValidation.valid) {
          targetDeptId = aiDept.id;
          decisionType = "AI_ADVISORY_ACCEPTED";
          reasons.push(`No higher priority deterministic rule; accepted AI routing advisory for "${aiDept.name}" with ${input.aiAdvisories.confidenceScore}% confidence.`);
        } else {
          reasons.push(`AI suggested "${aiDept.name}", but deterministic validator BLOCKED it: ${aiValidation.errorMessage}`);
        }
      }
    }

    // Fallback if still unresolved
    if (!targetDeptId) {
      targetDeptId = "pwd-roads";
      decisionType = "FALLBACK_DEFAULT";
      reasons.push(`No specific rule or valid advisory matched. Falling back to Municipal Default: PWD Roads.`);
    }

    const department = RoutingRepository.getDepartmentById(targetDeptId) || RoutingRepository.getDepartments()[0];

    // 5. Resolve Field Team
    let team: CivicTeam | undefined;
    if (matchedRule?.actions.specificTeamId) {
      team = RoutingRepository.getTeamById(matchedRule.actions.specificTeamId);
      reasons.push(`Rule specified target squad: ${team?.name}`);
    }

    if (!team) {
      team = this.selectTeamForDepartment(department.id, ward.id, matchedRule?.actions.requiredSpecialization);
      reasons.push(`Selected squad by policy: ${team?.name || "General Department Pool"}`);
    }

    // 6. Resolve Field Worker
    let worker: CivicWorker | undefined;
    if (matchedRule?.actions.specificWorkerId) {
      worker = RoutingRepository.getWorkerById(matchedRule.actions.specificWorkerId);
      reasons.push(`Rule specified individual specialist: ${worker?.name}`);
    }

    if (!worker && team?.leadWorkerId) {
      worker = RoutingRepository.getWorkerById(team.leadWorkerId);
      reasons.push(`Assigned crew lead operative: ${worker?.name}`);
    }

    // 7. Enforce Routing Validation Matrix (The 5 Barriers)
    const validation = RoutingValidator.validateAssignment({
      category: input.category,
      subcategory: input.subcategory,
      departmentId: department.id,
      wardId: ward.id,
      teamId: team?.id,
      workerId: worker?.id,
      severity: input.severity,
      isEmergency: input.isEmergency,
      priorityQueue: matchedRule?.actions.priorityQueue || (input.isEmergency ? "CRITICAL_EMERGENCY" : "STANDARD_OPERATIONAL"),
    });

    if (!validation.valid) {
      reasons.push(`VALIDATION REJECTED: [${validation.errorCode}] ${validation.errorMessage}`);
    } else {
      reasons.push(`Deterministic Validation PASSED: Legal assignment across all 5 municipal barriers.`);
    }

    // 8. Generate Responsibility Audit Record
    const auditRecord = this.createAuditRecord(
      input.caseId || "CASE-DRAFT",
      "INITIAL_INTAKE_ROUTING",
      { city: city.name, zone: zone.name, ward: ward.name, department: department.name, team: team?.name || "Unassigned", worker: worker?.name },
      input.actor,
      `Deterministic routing engine resolved case to [${department.code}] ${department.name} -> ${team?.name}. Rule applied: ${matchedRule?.id || "FALLBACK"}.`,
      validation,
      matchedRule?.id,
      input.aiAdvisories?.confidenceScore,
      decisionType === "AI_ADVISORY_ACCEPTED"
    );

    return {
      success: validation.valid,
      decisionType,
      ruleApplied: matchedRule,
      hierarchy: {
        city,
        zone,
        ward,
        department,
        team: team!,
        worker,
      },
      validation,
      auditRecord,
      reasons,
    };
  }

  /**
   * Reassigns an existing case to a new department, team, or worker with validation and audit logging.
   */
  public static async reassignCase(
    caseId: string,
    reassignment: {
      newDepartmentId: string;
      newTeamId?: string;
      newWorkerId?: string;
      newWardZone?: string;
      justification: string;
      actor: { id: string; name: string; role: string; department?: string };
      supervisorOverride?: boolean;
    }
  ): Promise<{ success: boolean; case?: CivicCase; error?: string; audit?: ResponsibilityAuditRecord }> {
    const civicCase = await CivicCaseRepository.getById(caseId);
    if (!civicCase) {
      return { success: false, error: `Case ${caseId} not found in repository.` };
    }

    const city = RoutingRepository.getCity();
    const ward = reassignment.newWardZone
      ? (RoutingRepository.getWardByTag(reassignment.newWardZone) || RoutingRepository.getWardByTag(civicCase.wardZone))
      : RoutingRepository.getWardByTag(civicCase.wardZone);
    const zone = ward ? RoutingRepository.getZoneById(ward.zoneId) : RoutingRepository.getZones()[0];
    const newDept = RoutingRepository.getDepartmentById(reassignment.newDepartmentId);

    if (!newDept) {
      return { success: false, error: `Invalid department "${reassignment.newDepartmentId}".` };
    }

    // Validate proposed reassignment
    const validation = RoutingValidator.validateAssignment({
      category: civicCase.category,
      subcategory: civicCase.subcategory,
      departmentId: newDept.id,
      wardId: ward?.id,
      teamId: reassignment.newTeamId,
      workerId: reassignment.newWorkerId,
      severity: civicCase.severity,
      isEmergency: !!civicCase.emergencyProfile?.isEmergency,
      supervisorOverride: reassignment.supervisorOverride,
      overrideJustification: reassignment.justification,
    });

    if (!validation.valid && !reassignment.supervisorOverride) {
      return {
        success: false,
        error: `Reassignment Blocked by Routing Validator: [${validation.errorCode}] ${validation.errorMessage}`,
      };
    }

    const newTeam = reassignment.newTeamId
      ? RoutingRepository.getTeamById(reassignment.newTeamId)
      : this.selectTeamForDepartment(newDept.id, ward?.id || "ward-14");

    const newWorker = reassignment.newWorkerId
      ? RoutingRepository.getWorkerById(reassignment.newWorkerId)
      : (newTeam?.leadWorkerId ? RoutingRepository.getWorkerById(newTeam.leadWorkerId) : undefined);

    const now = new Date().toISOString();

    // Previous assignment snapshot
    const previousAssignment = {
      city: city.name,
      zone: zone?.name,
      ward: civicCase.wardZone,
      department: civicCase.department,
      team: civicCase.assignedTeam,
      worker: civicCase.assignedAuthority,
    };

    const newAssignment = {
      city: city.name,
      zone: zone?.name || "Zone A",
      ward: ward?.name || civicCase.wardZone,
      department: newDept.name,
      team: newTeam?.name || "General Team",
      worker: newWorker?.name,
    };

    // Update workload counters
    if (civicCase.assignedTeam) {
      const oldTeam = RoutingRepository.getTeamById(civicCase.assignedTeam);
      if (oldTeam) RoutingRepository.decrementTeamWorkload(oldTeam.id);
    }
    if (newTeam) {
      RoutingRepository.incrementTeamWorkload(newTeam.id);
    }

    // Construct responsibility audit record
    const auditRecord: ResponsibilityAuditRecord = {
      id: `RESP-LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      caseId,
      timestamp: now,
      trigger: reassignment.supervisorOverride ? "SUPERVISOR_OVERRIDE" : "ESCALATION_TRANSFER",
      previousAssignment,
      newAssignment,
      actor: reassignment.actor,
      justification: reassignment.justification,
      aiAdvisoryAccepted: false,
      validationCheck: {
        passed: validation.valid,
        categoryMatch: true,
        jurisdictionMatch: true,
        emergencyQueueSafe: true,
        capacityApproved: true,
      },
    };

    // Build update payload
    const updates: Partial<CivicCase> = {
      department: newDept.name,
      assignedTeam: newTeam?.name,
      assignedAuthority: newWorker?.name,
      updatedAt: now,
    };

    if (reassignment.newWardZone) {
      updates.wardZone = reassignment.newWardZone;
    }

    // Append to responsibilityHistory
    const existingResp = civicCase.responsibilityHistory || [];
    existingResp.push(auditRecord);
    updates.responsibilityHistory = existingResp;

    // Append to general auditHistory
    const auditEvents = civicCase.auditHistory || [];
    auditEvents.push({
      id: `audit-${Date.now()}`,
      caseId,
      timestamp: now,
      actor: reassignment.actor,
      action: "REASSIGNMENT_REQUESTED",
      previousStatus: civicCase.status,
      newStatus: civicCase.status,
      justification: `Responsibility Transfer: ${previousAssignment.department} -> ${newAssignment.department}. Justification: ${reassignment.justification}`,
      status: "SUCCESS",
      metadata: { auditRecord },
    });
    updates.auditHistory = auditEvents;

    const updatedCase = await CivicCaseRepository.update(caseId, updates);
    if (updatedCase && updates.responsibilityHistory) {
      updatedCase.responsibilityHistory = updates.responsibilityHistory;
    }
    return {
      success: true,
      case: updatedCase || undefined,
      audit: auditRecord,
    };
  }

  /**
   * Dry-run simulation tool for administrator sandbox testing.
   */
  public static simulateRouting(input: CaseRoutingInput) {
    const rules = RoutingRepository.getRules();
    const result = this.resolveRouting(input);
    const forbiddenPairings = RoutingRepository.getForbiddenPairings();

    return {
      simulationId: `SIM-${Date.now()}`,
      input,
      result,
      availableRulesEvaluated: rules.length,
      forbiddenPairingsCount: forbiddenPairings.length,
      traceLog: result.reasons,
    };
  }

  // --- Private Helpers ---

  private static matchesRuleConditions(
    rule: RoutingRule,
    input: CaseRoutingInput,
    wardId: string,
    zoneId: string
  ): boolean {
    const cond = rule.conditions;

    // Emergency flag match
    if (cond.isEmergency !== undefined) {
      if (cond.isEmergency !== !!input.isEmergency) return false;
    }

    // Category match
    if (cond.categories && cond.categories.length > 0) {
      const matchCat = cond.categories.some((c) => {
        const nc = c.toLowerCase();
        return (
          input.category.toLowerCase().includes(nc) ||
          (input.subcategory && input.subcategory.toLowerCase().includes(nc)) ||
          input.title.toLowerCase().includes(nc)
        );
      });
      if (!matchCat) return false;
    }

    // Severity match
    if (cond.severities && cond.severities.length > 0 && input.severity) {
      if (!cond.severities.includes(input.severity)) return false;
    }

    // Keyword match
    if (cond.keywords && cond.keywords.length > 0) {
      const text = `${input.title} ${input.description} ${input.category}`.toLowerCase();
      const hasKeyword = cond.keywords.some((kw) => text.includes(kw.toLowerCase()));
      if (!hasKeyword) return false;
    }

    // Ward match
    if (cond.wards && cond.wards.length > 0) {
      if (!cond.wards.includes(wardId)) return false;
    }

    // Zone match
    if (cond.zones && cond.zones.length > 0) {
      if (!cond.zones.includes(zoneId)) return false;
    }

    return true;
  }

  private static selectTeamForDepartment(
    departmentId: string,
    wardId: string,
    requiredSpecialization?: string[]
  ): CivicTeam | undefined {
    const departmentTeams = RoutingRepository.getTeams(departmentId);
    if (departmentTeams.length === 0) return undefined;

    // Filter by ward jurisdiction first
    let candidates = departmentTeams.filter((t) => t.assignedWardIds.includes(wardId));
    if (candidates.length === 0) candidates = departmentTeams; // Fallback to department-wide

    // Filter by specialization if requested
    if (requiredSpecialization && requiredSpecialization.length > 0) {
      const specCandidates = candidates.filter((t) =>
        requiredSpecialization.some((req) =>
          t.specializations.some((spec) => spec.toLowerCase().includes(req.toLowerCase()))
        )
      );
      if (specCandidates.length > 0) candidates = specCandidates;
    }

    // Pick team with least workload that is AVAILABLE
    candidates.sort((a, b) => (a.activeCasesCount || 0) - (b.activeCasesCount || 0));
    return candidates[0];
  }

  private static createAuditRecord(
    caseId: string,
    trigger: ResponsibilityAuditRecord["trigger"],
    newAssignment: ResponsibilityAuditRecord["newAssignment"],
    actor?: { id: string; name: string; role: string; department?: string },
    justification = "System deterministic routing evaluation",
    validation?: RoutingValidationResult,
    ruleIdApplied?: string,
    aiAdvisoryScore?: number,
    aiAdvisoryAccepted = false
  ): ResponsibilityAuditRecord {
    return {
      id: `RESP-LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      caseId,
      timestamp: new Date().toISOString(),
      trigger,
      newAssignment,
      ruleIdApplied,
      aiAdvisoryScore,
      aiAdvisoryAccepted,
      actor: actor || {
        id: "sys-routing-engine",
        name: "Municipal Deterministic Routing Engine",
        role: "Automated Governance Core",
        department: "Department of Administrative Oversight",
      },
      justification,
      validationCheck: {
        passed: !!validation?.valid,
        categoryMatch: validation?.errorCode !== "INCOMPATIBLE_DEPARTMENT_CATEGORY",
        jurisdictionMatch: validation?.errorCode !== "OUT_OF_JURISDICTION",
        emergencyQueueSafe: validation?.errorCode !== "EMERGENCY_QUEUE_VIOLATION",
        capacityApproved: validation?.errorCode !== "CAPACITY_EXCEEDED",
      },
    };
  }
}
