import { 
  CivicCase, 
  CivicCaseStatus, 
  CivicAuditEvent, 
  CivicEvidence, 
  CivicComment, 
  IncidentSeverity,
  CivicUrgency,
  SlaMilestones
} from "../../src/types";
import { CivicCaseRepository } from "./CivicCaseRepository";
import { CivicIntelligenceService } from "./ai/CivicIntelligenceService";
import { RoutingEngine } from "./RoutingEngine";
import { SlaEngine } from "./SlaEngine";

// Legal State Transition Graph for 14-stage Civic Lifecycle
const VALID_TRANSITIONS: Record<CivicCaseStatus, CivicCaseStatus[]> = {
  REPORTED: ["RECEIVED", "AWAITING_INFORMATION", "ASSIGNED", "DISPATCHED"],
  RECEIVED: ["VALIDATING", "TRIAGED", "AWAITING_INFORMATION", "ASSIGNED", "DISPATCHED"],
  VALIDATING: ["VALIDATED", "AWAITING_INFORMATION", "CLOSED", "ASSIGNED", "DISPATCHED"],
  VALIDATED: ["TRIAGED", "ASSIGNED", "DISPATCHED"],
  TRIAGED: ["ASSIGNED", "DISPATCHED", "ESCALATED"],
  ASSIGNED: ["DISPATCHED", "ACKNOWLEDGED", "IN_PROGRESS", "ESCALATED", "AWAITING_INFORMATION"],
  DISPATCHED: ["ACKNOWLEDGED", "IN_PROGRESS", "RESOLVED", "ESCALATED"],
  ACKNOWLEDGED: ["IN_PROGRESS", "ESCALATED", "RESOLVED"],
  IN_PROGRESS: ["RESOLVED", "ESCALATED", "AWAITING_INFORMATION"],
  AWAITING_INFORMATION: ["VALIDATING", "IN_PROGRESS", "CLOSED"],
  ESCALATED: ["ASSIGNED", "DISPATCHED", "IN_PROGRESS", "RESOLVED"],
  RESOLVED: ["AWAITING_VERIFICATION", "VERIFIED", "IN_PROGRESS"],
  AWAITING_VERIFICATION: ["VERIFIED", "IN_PROGRESS"],
  VERIFIED: ["CLOSED"],
  CLOSED: ["IN_PROGRESS"], // Reopening requires administrative supervisor justification
};

// SLA resolution targets by severity in hours
const SLA_HOURS_BY_SEVERITY: Record<IncidentSeverity, number> = {
  Critical: 4,
  High: 12,
  Medium: 24,
  Low: 72,
};

export class CivicCaseService {
  static getValidTransitions(currentStatus: CivicCaseStatus): CivicCaseStatus[] {
    return VALID_TRANSITIONS[currentStatus] || [];
  }

  static async getAllCases(filters?: any): Promise<CivicCase[]> {
    const cases = await CivicCaseRepository.getAll(filters);
    
    // Check SLA breach dynamically and attach live SlaCalculation
    const now = new Date();
    const mapped = cases.map((c) => {
      if (!c.milestones) {
        c.milestones = {
          reported_at: c.createdAt || now.toISOString(),
          assigned_at: c.assignedTeam ? c.createdAt : undefined,
          resolved_at: c.resolution?.resolvedAt,
          verified_at: c.verification?.verifiedAt,
          closed_at: c.closure?.closedAt,
        };
      }
      c.slaCalculation = SlaEngine.calculateCaseSla(c, now);
      if (!c.sla) {
        c.sla = {
          deadline: c.slaCalculation.deadline,
          isBreached: c.slaCalculation.isBreached,
          targetResolutionHours: c.slaCalculation.targetResolutionHours || 24,
          escalationLevel: 0,
        } as any;
      } else {
        c.sla.deadline = c.sla.deadline || c.slaCalculation.deadline;
        c.sla.isBreached = c.slaCalculation.isBreached;
      }
      return c;
    });

    (mapped as any).pagination = (cases as any).pagination;
    return mapped;
  }

  static async getCaseById(id: string): Promise<CivicCase | null> {
    const caseItem = await CivicCaseRepository.getById(id);
    if (!caseItem) return null;

    const now = new Date();
    if (!caseItem.milestones) {
      caseItem.milestones = {
        reported_at: caseItem.createdAt || now.toISOString(),
        assigned_at: caseItem.assignedTeam ? caseItem.createdAt : undefined,
        resolved_at: caseItem.resolution?.resolvedAt,
        verified_at: caseItem.verification?.verifiedAt,
        closed_at: caseItem.closure?.closedAt,
      };
    }
    caseItem.slaCalculation = SlaEngine.calculateCaseSla(caseItem, now);
    if (!caseItem.sla) {
      caseItem.sla = {
        deadline: caseItem.slaCalculation.deadline,
        isBreached: caseItem.slaCalculation.isBreached,
        targetResolutionHours: caseItem.slaCalculation.targetResolutionHours || 24,
        escalationLevel: 0,
      } as any;
    } else {
      caseItem.sla.deadline = caseItem.sla.deadline || caseItem.slaCalculation.deadline;
      caseItem.sla.isBreached = caseItem.slaCalculation.isBreached;
    }

    return caseItem;
  }

  static async createCase(input: {
    title: string;
    type?: string;
    category?: string;
    subcategory?: string;
    description: string;
    reporter: {
      name: string;
      phone?: string;
      email?: string;
      role?: string;
      anonymous?: boolean;
    };
    location: {
      lat: number;
      lng: number;
      address?: string;
      landmark?: string;
    };
    wardZone?: string;
    severity?: IncidentSeverity;
    urgency?: CivicUrgency;
    department?: string;
    imageUrl?: string;
    sopStep?: string;
    reportingSource?: any;
    actor?: { id: string; name: string; role: string; department?: string };
  }): Promise<CivicCase> {
    const now = new Date();
    const year = now.getFullYear();
    const caseId = `CASE-${year}-${String(Date.now() % 100000).padStart(5, "0")}-${Math.floor(10 + Math.random() * 90)}`;

    const severity: IncidentSeverity = input.severity || "Medium";
    const urgency: CivicUrgency = input.urgency || (severity === "Critical" ? "Immediate" : severity === "High" ? "High" : "Standard");
    const slaHours = SLA_HOURS_BY_SEVERITY[severity] || 24;
    const deadline = new Date(now.getTime() + slaHours * 3600 * 1000).toISOString();

    const actor = input.actor || {
      id: input.reporter.name ? `cit-${Date.now()}` : "anonymous-cit",
      name: input.reporter.name || "Anonymous Citizen",
      role: input.reporter.role || "Citizen",
    };

    const evidence: CivicEvidence[] = [];
    if (input.imageUrl) {
      evidence.push({
        id: `ev-${Date.now()}`,
        type: "photo",
        url: input.imageUrl,
        caption: "Citizen initial incident intake photograph",
        timestamp: now.toISOString(),
        uploader: actor.name,
      });
    }

    const auditEvent: CivicAuditEvent = {
      id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      caseId,
      timestamp: now.toISOString(),
      actor: {
        id: actor.id,
        name: actor.name,
        role: actor.role,
        department: actor.department,
      },
      action: "CASE_CREATED",
      previousStatus: undefined,
      newStatus: "REPORTED",
      justification: "Case logged into Municipal Operating Core with geolocation and classification telemetry.",
      status: "SUCCESS",
    };

    // Resolve routing via Responsibility & Routing Engine
    const routingResolution = RoutingEngine.resolveRouting({
      caseId,
      title: input.title,
      category: input.category || "General Municipal",
      subcategory: input.subcategory,
      description: input.description,
      wardZone: input.wardZone || "Ward 14 - Sector 62",
      location: input.location,
      severity,
      actor: { id: actor.id, name: actor.name, role: actor.role, department: actor.department },
    });

    const department = input.department || routingResolution.hierarchy.department.name;
    const assignedTeam = undefined; // Assigned upon Admin approval in AI Auto-Routing
    const assignedAuthority = undefined; // Assigned to exact Team Head ID upon Admin dispatch

    const newCase: CivicCase = {
      id: caseId,
      title: input.title,
      type: (input.type as any) || "Infrastructure",
      category: input.category || "General Municipal",
      subcategory: input.subcategory || input.type || "CitizenIssue",
      description: input.description,
      reporter: {
        name: input.reporter.name || "Resident",
        phone: input.reporter.phone,
        email: input.reporter.email,
        role: (input.reporter.role as any) || "Citizen",
        anonymous: !!input.reporter.anonymous,
      },
      location: {
        lat: input.location.lat,
        lng: input.location.lng,
        address: input.location.address || "Sector 62, Noida, Uttar Pradesh",
        landmark: input.location.landmark,
      },
      wardZone: input.wardZone || "Ward 14 - Sector 62",
      severity,
      urgency,
      confidence: 85,
      provenance: "LIVE",
      status: "REPORTED",
      department,
      assignedTeam,
      assignedAuthority,
      responsibilityHistory: [routingResolution.auditRecord],
      currentRoutingResolution: routingResolution,
      sla: {
        targetResolutionHours: slaHours,
        deadline,
        isBreached: false,
      },
      milestones: {
        reported_at: now.toISOString(),
        assigned_at: assignedTeam ? now.toISOString() : undefined,
      },
      evidence,
      comments: [],
      internalNotes: [],
      citizenCommunication: [
        {
          id: `cc-${Date.now()}`,
          timestamp: now.toISOString(),
          channel: "PORTAL",
          message: `Your issue has been logged with official registration reference #${caseId}. Municipal target SLA response within ${slaHours} hours.`,
          sentBy: "SYSTEM",
        },
      ],
      aiRecommendations: {
        suggestedDepartment: department,
        suggestedSeverity: severity,
        confidenceScore: 88,
        sopReference: input.sopStep || `SOP-MUNICIPAL-STD-1: Triage and assign within ${Math.min(slaHours, 4)}h.`,
        reasoning: `Categorized automatically based on reporting parameters and spatial correlation.`,
      },
      humanDecisions: [],
      auditHistory: [auditEvent],
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      reportingSource: input.reportingSource || "Citizen SOS",
      sopStep: input.sopStep,
      imageUrl: input.imageUrl,
    };

    const createdCase = await CivicCaseRepository.create(newCase);

    // Proactively compute structured AI recommendations for authority review
    CivicIntelligenceService.triageCase(createdCase.id).catch(err => {
      console.warn(`Could not run automated initial triage for ${createdCase.id}:`, err.message);
    });
    CivicIntelligenceService.detectDuplicates(createdCase.id).catch(err => {
      console.warn(`Could not run duplicate check for ${createdCase.id}:`, err.message);
    });

    return createdCase;
  }

  static async transitionStatus(
    caseId: string,
    newStatus: CivicCaseStatus,
    actor: { id: string; name: string; role: string; department?: string },
    justification: string,
    additionalData?: {
      department?: string;
      assignedAuthority?: string;
      assignedTeam?: string;
      resolutionSummary?: string;
      workOrderDetails?: string;
      proofPhotoUrl?: string;
      feedbackRating?: number;
      closingRemarks?: string;
      escalationReason?: string;
      escalatedTo?: string;
    }
  ): Promise<{ success: boolean; case?: CivicCase; error?: string }> {
    if (!justification || justification.trim().length < 5) {
      return {
        success: false,
        error: "A valid operational justification (minimum 5 characters) is mandatory for every state transition.",
      };
    }

    const currentCase = await CivicCaseRepository.getById(caseId);
    if (!currentCase) {
      return { success: false, error: `Case ${caseId} not found.` };
    }

    const validNextStates = VALID_TRANSITIONS[currentCase.status] || [];
    if (!validNextStates.includes(newStatus)) {
      return {
        success: false,
        error: `Illegal state transition from ${currentCase.status} to ${newStatus}. Valid transitions are: ${validNextStates.join(", ")}`,
      };
    }

    // Role-based authorization rules (Strict separation: Admin dispatches, Field Ops accept & resolve)
    const normalizedRole = actor.role.toLowerCase();
    const isAdmin = normalizedRole === "admin" || normalizedRole === "supervisor";
    const isOperator = normalizedRole === "surveillance operator" || normalizedRole === "surveillance" || normalizedRole === "operator" || isAdmin;
    const isFieldWorker = normalizedRole === "field_worker" || normalizedRole === "field worker" || normalizedRole === "responder";
    const isCitizen = normalizedRole === "citizen" || isAdmin;

    if (newStatus === "DISPATCHED") {
      if (!isAdmin && !isOperator) {
        return { success: false, error: "Only administrative directors or dispatch authorities can dispatch field units." };
      }
      if (additionalData?.assignedAuthority && additionalData.assignedAuthority.toLowerCase() === "admin") {
        return { success: false, error: "Invalid assignment: Cases can only be assigned to Field Ops Team Heads, not Admin." };
      }
    } else if (newStatus === "ACKNOWLEDGED" || (newStatus === "IN_PROGRESS" && (currentCase.status === "ACKNOWLEDGED" || currentCase.status === "DISPATCHED" || currentCase.status === "ASSIGNED"))) {
      if (!isFieldWorker) {
        return { success: false, error: "Only the assigned Field Ops Team Head can accept and start work on this case. Admin cannot accept on its own." };
      }
    } else if (newStatus === "RESOLVED") {
      if (!isFieldWorker) {
        return { success: false, error: "Only the assigned Field Ops Team Head can mark a case as RESOLVED." };
      }
      const hasProof = !!additionalData?.proofPhotoUrl || (currentCase.evidence && currentCase.evidence.length > 0);
      if (!hasProof && (!additionalData?.resolutionSummary || additionalData.resolutionSummary.trim().length < 10)) {
        return { 
          success: false, 
          error: "Resolution Gate Blocked: A field worker must provide photographic evidence of completed work and a detailed resolution summary." 
        };
      }
    } else if (newStatus === "VERIFIED") {
      if (!isCitizen && !isAdmin) {
        return { success: false, error: "Only the reporting citizen or a supervisor can verify that the resolution was satisfactory." };
      }
    } else if (newStatus === "CLOSED") {
      if (!isAdmin && !isOperator) {
        return { success: false, error: "Only administrative authorities or dispatchers can officially close and archive a case." };
      }
    }

    const now = new Date().toISOString();
    const updates: Partial<CivicCase> = {
      status: newStatus,
      updatedAt: now,
    };

    // Apply conditional payload fields
    if (additionalData?.department) updates.department = additionalData.department;
    if (additionalData?.assignedAuthority) updates.assignedAuthority = additionalData.assignedAuthority;
    if (additionalData?.assignedTeam) updates.assignedTeam = additionalData.assignedTeam;

    if (newStatus === "ESCALATED") {
      updates.escalation = {
        level: (currentCase.escalation?.level || 0) + 1,
        escalatedAt: now,
        reason: additionalData?.escalationReason || justification,
        escalatedTo: additionalData?.escalatedTo || "District Magistrate / Department Head",
      };
    }

    if (newStatus === "RESOLVED") {
      updates.resolution = {
        summary: additionalData?.resolutionSummary || justification,
        resolvedAt: now,
        resolvedBy: actor.name,
        workOrderDetails: additionalData?.workOrderDetails || currentCase.resolution?.workOrderDetails,
      };
      if (additionalData?.proofPhotoUrl) {
        if (!currentCase.evidence) currentCase.evidence = [];
        currentCase.evidence.push({
          id: `proof-${Date.now()}`,
          type: "photo",
          url: additionalData.proofPhotoUrl,
          caption: "On-site field worker resolution verification proof",
          timestamp: now,
          uploader: actor.name,
        });
        updates.evidence = currentCase.evidence;
      }
    }

    if (newStatus === "VERIFIED") {
      updates.verification = {
        verifiedBy: actor.name,
        verifiedAt: now,
        citizenConfirmed: true,
        feedbackRating: additionalData?.feedbackRating || 5,
        verificationNotes: justification,
        proofPhotoUrl: additionalData?.proofPhotoUrl,
      };
    }

    if (newStatus === "CLOSED") {
      updates.closure = {
        closedAt: now,
        closedBy: actor.name,
        closingRemarks: additionalData?.closingRemarks || justification,
      };
    }

    // Track exact operational lifecycle milestone timestamps
    if (!currentCase.milestones) {
      currentCase.milestones = {
        reported_at: currentCase.createdAt || now,
      };
    }
    const milestones: SlaMilestones = { ...currentCase.milestones };

    if (newStatus === "DISPATCHED" && !milestones.dispatched_at) milestones.dispatched_at = now;
    if (newStatus === "ACKNOWLEDGED" && !milestones.acknowledged_at) milestones.acknowledged_at = now;
    if (newStatus === "ASSIGNED" && !milestones.assigned_at) milestones.assigned_at = now;
    if (newStatus === "IN_PROGRESS" && !milestones.started_at) {
      milestones.started_at = now;
      if (!milestones.arrived_at) milestones.arrived_at = now;
    }
    if (newStatus === "RESOLVED" && !milestones.resolved_at) milestones.resolved_at = now;
    if (newStatus === "VERIFIED" && !milestones.verified_at) milestones.verified_at = now;
    if (newStatus === "CLOSED" && !milestones.closed_at) milestones.closed_at = now;

    updates.milestones = milestones;

    // Recalculate deterministic SLA metrics
    const previewCase = { ...currentCase, ...updates } as CivicCase;
    const slaCalc = SlaEngine.calculateCaseSla(previewCase, new Date(now));
    updates.slaCalculation = slaCalc;
    if (currentCase.sla) {
      currentCase.sla.isBreached = slaCalc.isBreached;
    }

    const auditEvent: CivicAuditEvent = {
      id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      caseId,
      timestamp: now,
      actor: {
        id: actor.id,
        name: actor.name,
        role: actor.role,
        department: actor.department,
      },
      action: "STATUS_TRANSITION",
      previousStatus: currentCase.status,
      newStatus,
      justification,
      status: "SUCCESS",
      metadata: additionalData,
    };

    if (!currentCase.auditHistory) currentCase.auditHistory = [];
    currentCase.auditHistory.push(auditEvent);
    updates.auditHistory = currentCase.auditHistory;

    const updated = await CivicCaseRepository.update(caseId, updates);
    return { success: true, case: updated || undefined };
  }

  static async transitionCase(opts: {
    caseId: string;
    targetStatus: CivicCaseStatus;
    userId: string;
    userRole: string;
    userName?: string;
    reason: string;
    assignedAuthority?: string;
    assignedTeam?: string;
    resolutionSummary?: string;
    workOrderDetails?: string;
    feedbackRating?: number;
  }): Promise<CivicCase> {
    const result = await this.transitionStatus(
      opts.caseId,
      opts.targetStatus,
      { id: opts.userId, name: opts.userName || opts.userId, role: opts.userRole },
      opts.reason,
      {
        assignedAuthority: opts.assignedAuthority,
        assignedTeam: opts.assignedTeam,
        resolutionSummary: opts.resolutionSummary,
        workOrderDetails: opts.workOrderDetails,
        feedbackRating: opts.feedbackRating,
      }
    );
    if (!result.success) {
      throw new Error(result.error);
    }
    return result.case!;
  }

  static async verifyResolution(
    caseId: string,
    satisfied: boolean,
    rating: number = 5,
    feedback: string = "Citizen verification confirmed",
    verifiedBy: string = "Citizen Verifier"
  ): Promise<CivicCase> {
    const nextStatus: CivicCaseStatus = satisfied ? "VERIFIED" : "IN_PROGRESS";
    const result = await this.transitionStatus(
      caseId,
      nextStatus,
      { id: "citizen-verifier", name: verifiedBy, role: "Citizen" },
      feedback,
      { feedbackRating: rating }
    );
    if (!result.success) {
      throw new Error(result.error);
    }
    return result.case!;
  }

  static async addComment(
    caseId: string,
    authorOrText: { id: string; name: string; role: string } | string,
    textOrAuthorName: string,
    isInternalOrRole: boolean | string = false,
    optionalIsInternal: boolean = false
  ): Promise<CivicCase | null> {
    const current = await CivicCaseRepository.getById(caseId);
    if (!current) return null;

    let author: { id: string; name: string; role: string };
    let text: string;
    let isInternal: boolean;

    if (typeof authorOrText === "object") {
      author = authorOrText;
      text = textOrAuthorName;
      isInternal = typeof isInternalOrRole === "boolean" ? isInternalOrRole : false;
    } else {
      text = authorOrText;
      const authorName = textOrAuthorName;
      const role = typeof isInternalOrRole === "string" ? isInternalOrRole : "Citizen";
      author = { id: `user-${Date.now()}`, name: authorName, role };
      isInternal = optionalIsInternal;
    }

    const newComment: CivicComment = {
      id: `comm-${Date.now()}`,
      timestamp: new Date().toISOString(),
      author: author.name,
      role: author.role,
      isInternal,
      text,
    };

    if (!current.comments) current.comments = [];
    current.comments.push(newComment);

    const audit: CivicAuditEvent = {
      id: `audit-${Date.now()}`,
      caseId,
      timestamp: new Date().toISOString(),
      actor: { id: author.id, name: author.name, role: author.role },
      action: isInternal ? "INTERNAL_NOTE_ADDED" : "PUBLIC_COMMENT_ADDED",
      justification: "Communication appended to case record.",
      status: "SUCCESS",
    };

    if (!current.auditHistory) current.auditHistory = [];
    current.auditHistory.push(audit);

    return await CivicCaseRepository.update(caseId, {
      comments: current.comments,
      auditHistory: current.auditHistory,
    });
  }

  static async getSummaryStats(): Promise<{
    totalCases: number;
    activeCount: number;
    resolvedCount: number;
    slaBreachedCount: number;
    bySeverity: Record<string, number>;
    byDepartment: Record<string, number>;
    byStatus: Record<string, number>;
  }> {
    const cases = await this.getAllCases();
    const stats = {
      totalCases: cases.length,
      activeCount: cases.filter((c) => c.status !== "RESOLVED" && c.status !== "VERIFIED" && c.status !== "CLOSED").length,
      resolvedCount: cases.filter((c) => c.status === "RESOLVED" || c.status === "VERIFIED" || c.status === "CLOSED").length,
      slaBreachedCount: cases.filter((c) => c.sla.isBreached).length,
      bySeverity: {} as Record<string, number>,
      byDepartment: {} as Record<string, number>,
      byStatus: {} as Record<string, number>,
    };

    for (const c of cases) {
      stats.bySeverity[c.severity] = (stats.bySeverity[c.severity] || 0) + 1;
      stats.byDepartment[c.department] = (stats.byDepartment[c.department] || 0) + 1;
      stats.byStatus[c.status] = (stats.byStatus[c.status] || 0) + 1;
    }

    return stats;
  }

  static async addEvidence(
    caseId: string,
    evidenceInput: {
      type?: "photo" | "video" | "document";
      url: string;
      caption?: string;
      phase?: "BEFORE" | "DURING" | "AFTER" | "INSPECTION";
    },
    actor: { id: string; name: string; role: string; department?: string }
  ): Promise<CivicCase | null> {
    const current = await CivicCaseRepository.getById(caseId);
    if (!current) return null;

    const now = new Date().toISOString();
    const phasePrefix = evidenceInput.phase ? `[${evidenceInput.phase}] ` : "";
    const newEvidence: CivicEvidence = {
      id: `ev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type: evidenceInput.type || "photo",
      url: evidenceInput.url,
      caption: `${phasePrefix}${evidenceInput.caption || "On-site field evidence capture"}`,
      timestamp: now,
      uploader: actor.name,
    };

    if (!current.evidence) current.evidence = [];
    current.evidence.push(newEvidence);

    const audit: CivicAuditEvent = {
      id: `audit-${Date.now()}`,
      caseId,
      timestamp: now,
      actor: { id: actor.id, name: actor.name, role: actor.role, department: actor.department },
      action: "EVIDENCE_ATTACHED",
      justification: `Field photographic evidence attached: ${newEvidence.caption}`,
      status: "SUCCESS",
      metadata: { evidenceId: newEvidence.id, phase: evidenceInput.phase, url: newEvidence.url },
    };

    if (!current.auditHistory) current.auditHistory = [];
    current.auditHistory.push(audit);

    return await CivicCaseRepository.update(caseId, {
      evidence: current.evidence,
      auditHistory: current.auditHistory,
      updatedAt: now,
    });
  }

  static async recordFieldInspection(
    caseId: string,
    inspectionData: {
      notes: string;
      arrivedAtLocation?: boolean;
      coordinates?: { lat: number; lng: number };
      safetyHazards?: string;
    },
    actor: { id: string; name: string; role: string; department?: string }
  ): Promise<CivicCase | null> {
    const current = await CivicCaseRepository.getById(caseId);
    if (!current) return null;

    const now = new Date().toISOString();
    const noteText = `[FIELD INSPECTION] ${inspectionData.notes}${inspectionData.safetyHazards ? ` | Safety Assessment: ${inspectionData.safetyHazards}` : ""}`;

    if (!current.internalNotes) current.internalNotes = [];
    current.internalNotes.push({
      id: `note-insp-${Date.now()}`,
      timestamp: now,
      officerId: actor.id,
      note: noteText,
    });

    const audit: CivicAuditEvent = {
      id: `audit-${Date.now()}`,
      caseId,
      timestamp: now,
      actor: { id: actor.id, name: actor.name, role: actor.role, department: actor.department },
      action: "FIELD_INSPECTION_RECORDED",
      justification: "Field crew completed physical on-site inspection and safety assessment.",
      status: "SUCCESS",
      metadata: inspectionData,
    };

    if (!current.auditHistory) current.auditHistory = [];
    current.auditHistory.push(audit);

    return await CivicCaseRepository.update(caseId, {
      internalNotes: current.internalNotes,
      auditHistory: current.auditHistory,
      updatedAt: now,
    });
  }

  static async requestReassignment(
    caseId: string,
    input: {
      reason: string;
      suggestedDepartment?: string;
      suggestedTeam?: string;
      inabilityCategory?: string;
    },
    actor: { id: string; name: string; role: string; department?: string }
  ): Promise<{ success: boolean; case?: CivicCase; error?: string }> {
    const current = await CivicCaseRepository.getById(caseId);
    if (!current) return { success: false, error: `Case ${caseId} not found.` };

    const now = new Date().toISOString();
    const isBlocker = !!input.inabilityCategory;
    const justificationText = `Field Crew Inability to Complete / Reassignment Request: [${input.inabilityCategory || "REASSIGNMENT"}] ${input.reason}`;

    // If case can be transitioned to ESCALATED, transition it
    const validTransitions = VALID_TRANSITIONS[current.status] || [];
    let targetStatus = current.status;
    if (validTransitions.includes("ESCALATED")) {
      targetStatus = "ESCALATED";
    }

    const updates: Partial<CivicCase> = {
      status: targetStatus,
      updatedAt: now,
    };

    if (input.suggestedDepartment) updates.department = input.suggestedDepartment;
    if (input.suggestedTeam) updates.assignedTeam = input.suggestedTeam;

    if (targetStatus === "ESCALATED") {
      updates.escalation = {
        level: (current.escalation?.level || 0) + 1,
        escalatedAt: now,
        reason: justificationText,
        escalatedTo: input.suggestedDepartment || "Command Center Supervisor",
      };
    }

    const audit: CivicAuditEvent = {
      id: `audit-${Date.now()}`,
      caseId,
      timestamp: now,
      actor: { id: actor.id, name: actor.name, role: actor.role, department: actor.department },
      action: "REASSIGNMENT_REQUESTED",
      previousStatus: current.status,
      newStatus: targetStatus,
      justification: justificationText,
      status: "SUCCESS",
      metadata: input,
    };

    if (!current.auditHistory) current.auditHistory = [];
    current.auditHistory.push(audit);
    updates.auditHistory = current.auditHistory;

    const updated = await CivicCaseRepository.update(caseId, updates);
    return { success: true, case: updated || undefined };
  }
}

