import { 
  CivicCase, 
  EmergencyCaseStatus, 
  EmergencyType, 
  EmergencyThreatLevel, 
  EmergencyProfile, 
  EmergencySitrep, 
  EmergencyPostIncidentReview,
  CivicAuditEvent 
} from "../../src/types";
import { CivicCaseRepository } from "./CivicCaseRepository";
import { EmergencyDispatchAdapter, AdapterDispatchOptions } from "./EmergencyDispatchAdapter";

// Valid Emergency State Transitions
const EMERGENCY_TRANSITION_GRAPH: Record<EmergencyCaseStatus, EmergencyCaseStatus[]> = {
  DETECTED: ["TRIAGED"],
  TRIAGED: ["DISPATCHED"],
  DISPATCHED: ["RESPONDING"],
  RESPONDING: ["ON_SCENE"],
  ON_SCENE: ["CONTAINED"],
  CONTAINED: ["RESOLVED"],
  RESOLVED: ["POST_INCIDENT_REVIEW"],
  POST_INCIDENT_REVIEW: [], // Final archived state
};

export class EmergencyResponseService {
  /**
   * Return all active emergency cases
   */
  static async getEmergencyCases(): Promise<CivicCase[]> {
    const allCases = await CivicCaseRepository.getAll();
    return allCases.filter((c) => c.emergencyProfile?.isEmergency);
  }

  /**
   * Create and immediately classify a high-urgency Emergency Case
   */
  static async createEmergency(input: {
    title: string;
    emergencyType: EmergencyType;
    threatLevel: EmergencyThreatLevel;
    description: string;
    location: { lat: number; lng: number; address?: string };
    wardZone?: string;
    hazardPerimeterMeters?: number;
    evacuationRequired?: boolean;
    estimatedAffectedPopulation?: number;
    reporterName?: string;
    reporterRole?: "Citizen" | "Operator" | "IoT_Sensor" | "Field_Worker" | "AI_Camera";
  }): Promise<CivicCase> {
    const perimeter = input.hazardPerimeterMeters || (input.threatLevel === "CRITICAL_LIFE_SAFETY" ? 500 : 300);
    const now = new Date().toISOString();

    const emergencyProfile: EmergencyProfile = {
      isEmergency: true,
      emergencyType: input.emergencyType,
      emergencyStatus: "DETECTED",
      threatLevel: input.threatLevel,
      hazardPerimeterMeters: perimeter,
      evacuationRequired: input.evacuationRequired ?? (input.threatLevel === "CRITICAL_LIFE_SAFETY"),
      estimatedAffectedPopulation: input.estimatedAffectedPopulation || 250,
      coordinationRadioChannel: "TAC-CH-04 / 154.280 MHz (Sector 62 Net)",
      assignedUnits: [],
      sitrepFeed: [
        {
          id: `SIT-${Date.now()}`,
          timestamp: now,
          author: input.reporterName || "System Sensor Pipeline",
          role: input.reporterRole || "AI_Camera",
          situationReport: `CRITICAL ALERT: ${input.emergencyType.replace(/_/g, " ")} detected at coordinates [${input.location.lat}, ${input.location.lng}]. Immediate emergency response protocol initiated.`,
          containmentPercentage: 0,
        },
      ],
    };

    const initialAudit: CivicAuditEvent = {
      id: `AUD-EMG-${Date.now()}`,
      caseId: "",
      timestamp: now,
      actor: {
        id: "sys-emergency-engine",
        name: input.reporterName || "Metropolis AI Surveillance Hub",
        role: input.reporterRole || "System",
      },
      action: "EMERGENCY_DETECTED",
      newStatus: "DETECTED",
      justification: `High-priority life safety emergency triggered for ${input.emergencyType}`,
      status: "SUCCESS",
      metadata: { threatLevel: input.threatLevel, hazardPerimeter: perimeter },
    };

    const newCase = await CivicCaseRepository.create({
      title: input.title,
      type: "PublicSafety",
      category: "Emergency",
      subcategory: input.emergencyType,
      description: input.description,
      reporter: {
        name: input.reporterName || "Autonomous Sensor Detection",
        role: input.reporterRole || "IoT_Sensor",
      },
      location: input.location,
      wardZone: input.wardZone || "Ward 14 (Sector 62 Central)",
      severity: "Critical",
      urgency: "Immediate",
      confidence: 98,
      provenance: "LIVE",
      department: this.getPrimaryDepartment(input.emergencyType),
      auditHistory: [initialAudit],
    });

    // Attach emergency profile
    newCase.emergencyProfile = emergencyProfile;
    initialAudit.caseId = newCase.id;

    await CivicCaseRepository.update(newCase);
    return newCase;
  }

  /**
   * Stage 2: TRIAGED - Fast incident triage, tactical perimeter & SOP recommendation
   */
  static async triageEmergency(
    caseId: string,
    triageData: {
      threatLevel: EmergencyThreatLevel;
      hazardPerimeterMeters: number;
      evacuationRequired: boolean;
      incidentCommander: string;
      tacticalNotes: string;
      actorName: string;
      actorRole: string;
    }
  ): Promise<{ success: boolean; case?: CivicCase; error?: string }> {
    const caseItem = await CivicCaseRepository.getById(caseId);
    if (!caseItem || !caseItem.emergencyProfile) {
      return { success: false, error: "Emergency case not found" };
    }

    if (caseItem.emergencyProfile.emergencyStatus !== "DETECTED") {
      return {
        success: false,
        error: `Cannot triage emergency currently in state: ${caseItem.emergencyProfile.emergencyStatus}`,
      };
    }

    const now = new Date().toISOString();
    caseItem.emergencyProfile.emergencyStatus = "TRIAGED";
    caseItem.emergencyProfile.threatLevel = triageData.threatLevel;
    caseItem.emergencyProfile.hazardPerimeterMeters = triageData.hazardPerimeterMeters;
    caseItem.emergencyProfile.evacuationRequired = triageData.evacuationRequired;
    caseItem.emergencyProfile.incidentCommander = triageData.incidentCommander;

    // Append SITREP
    caseItem.emergencyProfile.sitrepFeed.push({
      id: `SIT-${Date.now()}`,
      timestamp: now,
      author: triageData.actorName,
      role: triageData.actorRole,
      situationReport: `TRIAGE COMPLETE: Threat level confirmed as ${triageData.threatLevel}. Perimeter set to ${triageData.hazardPerimeterMeters}m. Incident Commander: ${triageData.incidentCommander}. Notes: ${triageData.tacticalNotes}`,
      containmentPercentage: 0,
    });

    // Audit Event
    caseItem.auditHistory.push({
      id: `AUD-EMG-${Date.now()}`,
      caseId: caseItem.id,
      timestamp: now,
      actor: { id: "operator", name: triageData.actorName, role: triageData.actorRole },
      action: "EMERGENCY_TRIAGED",
      previousStatus: "DETECTED",
      newStatus: "TRIAGED",
      justification: triageData.tacticalNotes,
      status: "SUCCESS",
      metadata: triageData,
    });

    await CivicCaseRepository.update(caseItem);
    return { success: true, case: caseItem };
  }

  /**
   * Stage 3: DISPATCHED - Trigger EmergencyDispatchAdapter (CAP v1.2) & Assign Squads
   */
  static async dispatchEmergency(
    caseId: string,
    dispatchOptions: AdapterDispatchOptions & { actorName: string; actorRole: string }
  ): Promise<{ success: boolean; case?: CivicCase; error?: string }> {
    const caseItem = await CivicCaseRepository.getById(caseId);
    if (!caseItem || !caseItem.emergencyProfile) {
      return { success: false, error: "Emergency case not found" };
    }

    if (caseItem.emergencyProfile.emergencyStatus !== "TRIAGED") {
      return {
        success: false,
        error: `Emergency must be in TRIAGED state before dispatch. Current state: ${caseItem.emergencyProfile.emergencyStatus}`,
      };
    }

    // Call EmergencyDispatchAdapter to build CAP v1.2 alert payload and record dispatch receipt
    const { manifest, dispatchedUnits } = await EmergencyDispatchAdapter.dispatch(caseItem, dispatchOptions);
    const now = new Date().toISOString();

    caseItem.emergencyProfile.emergencyStatus = "DISPATCHED";
    caseItem.emergencyProfile.dispatchManifest = manifest;
    caseItem.emergencyProfile.assignedUnits = dispatchedUnits;

    // Update Civic Case assigned team for backward compatibility
    caseItem.assignedTeam = dispatchedUnits.map((u) => u.unitCallsign).join(", ");
    caseItem.status = "ASSIGNED";

    // SITREP
    caseItem.emergencyProfile.sitrepFeed.push({
      id: `SIT-${Date.now()}`,
      timestamp: now,
      author: dispatchOptions.actorName,
      role: dispatchOptions.actorRole,
      situationReport: `AUTHORITY DISPATCH TRIGGERED via ${manifest.adapterMode} (${manifest.capProtocolVersion}). Dispatched agencies: [${manifest.recipientAgencies.join(", ")}]. Receipt Token: ${manifest.acknowledgmentReceiptHash}`,
      containmentPercentage: 5,
    });

    // Audit Event
    caseItem.auditHistory.push({
      id: `AUD-EMG-${Date.now()}`,
      caseId: caseItem.id,
      timestamp: now,
      actor: { id: "dispatcher", name: dispatchOptions.actorName, role: dispatchOptions.actorRole },
      action: "EMERGENCY_DISPATCHED",
      previousStatus: "TRIAGED",
      newStatus: "DISPATCHED",
      justification: `Dispatched ${dispatchedUnits.length} emergency units via ${manifest.adapterMode}`,
      status: "SUCCESS",
      metadata: { manifest },
    });

    await CivicCaseRepository.update(caseItem);
    return { success: true, case: caseItem };
  }

  /**
   * Stages 4-7: Progress through RESPONDING -> ON_SCENE -> CONTAINED -> RESOLVED
   */
  static async transitionEmergency(
    caseId: string,
    targetStatus: EmergencyCaseStatus,
    data: {
      actorName: string;
      actorRole: string;
      notes: string;
      containmentPercentage?: number;
      casualtiesReported?: number;
      evacuationCount?: number;
    }
  ): Promise<{ success: boolean; case?: CivicCase; error?: string }> {
    const caseItem = await CivicCaseRepository.getById(caseId);
    if (!caseItem || !caseItem.emergencyProfile) {
      return { success: false, error: "Emergency case not found" };
    }

    const currentStatus = caseItem.emergencyProfile.emergencyStatus;
    const allowed = EMERGENCY_TRANSITION_GRAPH[currentStatus] || [];

    if (!allowed.includes(targetStatus)) {
      return {
        success: false,
        error: `Illegal emergency transition from ${currentStatus} to ${targetStatus}. Allowed: [${allowed.join(", ")}]`,
      };
    }

    // Specific validation checks
    if (targetStatus === "CONTAINED" && (!data.notes || data.notes.trim().length < 8)) {
      return { success: false, error: "Containment requires tactical perimeter notes and containment percentage." };
    }

    if (targetStatus === "RESOLVED" && (data.containmentPercentage !== undefined && data.containmentPercentage < 100)) {
      return { success: false, error: "Cannot mark emergency RESOLVED until 100% containment and all-clear verification." };
    }

    const now = new Date().toISOString();
    caseItem.emergencyProfile.emergencyStatus = targetStatus;

    // Update responder unit statuses based on lifecycle
    if (targetStatus === "ON_SCENE") {
      caseItem.emergencyProfile.assignedUnits.forEach((u) => {
        u.status = "ON_SCENE";
      });
      caseItem.status = "IN_PROGRESS";
    } else if (targetStatus === "CONTAINED") {
      caseItem.status = "IN_PROGRESS";
    } else if (targetStatus === "RESOLVED") {
      caseItem.status = "RESOLVED";
      caseItem.resolution = {
        summary: data.notes,
        resolvedAt: now,
        resolvedBy: data.actorName,
      };
    }

    // Append SITREP
    const containment = data.containmentPercentage ?? (targetStatus === "RESOLVED" ? 100 : targetStatus === "CONTAINED" ? 85 : 20);
    caseItem.emergencyProfile.sitrepFeed.push({
      id: `SIT-${Date.now()}`,
      timestamp: now,
      author: data.actorName,
      role: data.actorRole,
      situationReport: `STAGE TRANSITION [${targetStatus}]: ${data.notes}`,
      containmentPercentage: containment,
      casualtiesReported: data.casualtiesReported,
      evacuationCount: data.evacuationCount,
    });

    // Audit Event
    caseItem.auditHistory.push({
      id: `AUD-EMG-${Date.now()}`,
      caseId: caseItem.id,
      timestamp: now,
      actor: { id: "commander", name: data.actorName, role: data.actorRole },
      action: `EMERGENCY_${targetStatus}`,
      previousStatus: currentStatus,
      newStatus: targetStatus,
      justification: data.notes,
      status: "SUCCESS",
      metadata: data,
    });

    await CivicCaseRepository.update(caseItem);
    return { success: true, case: caseItem };
  }

  /**
   * Append situational report (SITREP) update without changing status
   */
  static async addSitrep(
    caseId: string,
    sitrep: {
      author: string;
      role: string;
      situationReport: string;
      containmentPercentage: number;
      casualtiesReported?: number;
      evacuationCount?: number;
    }
  ): Promise<{ success: boolean; case?: CivicCase; error?: string }> {
    const caseItem = await CivicCaseRepository.getById(caseId);
    if (!caseItem || !caseItem.emergencyProfile) {
      return { success: false, error: "Emergency case not found" };
    }

    const newSitrep: EmergencySitrep = {
      id: `SIT-${Date.now()}`,
      timestamp: new Date().toISOString(),
      ...sitrep,
    };

    caseItem.emergencyProfile.sitrepFeed.push(newSitrep);
    await CivicCaseRepository.update(caseItem);
    return { success: true, case: caseItem };
  }

  /**
   * Stage 8: POST_INCIDENT_REVIEW - Automated after-action analysis & debrief
   */
  static async submitPostIncidentReview(
    caseId: string,
    reviewData: {
      reviewedBy: string;
      commanderSignOff: string;
      rootCauseAnalysis: string;
      lessonsLearned: string[];
      preventiveActionItems: string[];
      agencyPerformanceRating: Record<string, number>;
    }
  ): Promise<{ success: boolean; case?: CivicCase; error?: string }> {
    const caseItem = await CivicCaseRepository.getById(caseId);
    if (!caseItem || !caseItem.emergencyProfile) {
      return { success: false, error: "Emergency case not found" };
    }

    if (caseItem.emergencyProfile.emergencyStatus !== "RESOLVED") {
      return {
        success: false,
        error: `Emergency must be in RESOLVED state before conducting post-incident review. Current: ${caseItem.emergencyProfile.emergencyStatus}`,
      };
    }

    const now = new Date().toISOString();
    const createdTime = new Date(caseItem.createdAt).getTime();
    const resolvedTime = caseItem.resolution?.resolvedAt ? new Date(caseItem.resolution.resolvedAt).getTime() : Date.now();
    const totalDurationMinutes = Math.max(1, Math.round((resolvedTime - createdTime) / 60000));

    // Find milestone timestamps from audit history
    const triageEvent = caseItem.auditHistory.find((a) => a.action === "EMERGENCY_TRIAGED");
    const onSceneEvent = caseItem.auditHistory.find((a) => a.action === "EMERGENCY_ON_SCENE");
    const containedEvent = caseItem.auditHistory.find((a) => a.action === "EMERGENCY_CONTAINED");

    const timeToTriageMinutes = triageEvent
      ? Math.max(1, Math.round((new Date(triageEvent.timestamp).getTime() - createdTime) / 60000))
      : 3;

    const timeToSceneMinutes = onSceneEvent
      ? Math.max(1, Math.round((new Date(onSceneEvent.timestamp).getTime() - createdTime) / 60000))
      : 8;

    const timeToContainmentMinutes = containedEvent && onSceneEvent
      ? Math.max(1, Math.round((new Date(containedEvent.timestamp).getTime() - new Date(onSceneEvent.timestamp).getTime()) / 60000))
      : 25;

    const postIncidentReview: EmergencyPostIncidentReview = {
      reviewId: `PIR-${Date.now()}`,
      reviewedAt: now,
      reviewedBy: reviewData.reviewedBy,
      commanderSignOff: reviewData.commanderSignOff,
      timeToTriageMinutes,
      timeToSceneMinutes,
      timeToContainmentMinutes,
      totalDurationMinutes,
      rootCauseAnalysis: reviewData.rootCauseAnalysis,
      lessonsLearned: reviewData.lessonsLearned,
      preventiveActionItems: reviewData.preventiveActionItems,
      agencyPerformanceRating: reviewData.agencyPerformanceRating,
    };

    caseItem.emergencyProfile.emergencyStatus = "POST_INCIDENT_REVIEW";
    caseItem.emergencyProfile.postIncidentReview = postIncidentReview;
    caseItem.status = "CLOSED";

    // SITREP
    caseItem.emergencyProfile.sitrepFeed.push({
      id: `SIT-${Date.now()}`,
      timestamp: now,
      author: reviewData.reviewedBy,
      role: "Incident Commander",
      situationReport: `POST INCIDENT REVIEW ARCHIVED. Total Duration: ${totalDurationMinutes} mins. Root Cause: ${reviewData.rootCauseAnalysis.substring(0, 80)}... Sign-Off: ${reviewData.commanderSignOff}`,
      containmentPercentage: 100,
    });

    // Audit Event
    caseItem.auditHistory.push({
      id: `AUD-EMG-${Date.now()}`,
      caseId: caseItem.id,
      timestamp: now,
      actor: { id: "reviewer", name: reviewData.reviewedBy, role: "Commander" },
      action: "EMERGENCY_POST_INCIDENT_REVIEW",
      previousStatus: "RESOLVED",
      newStatus: "POST_INCIDENT_REVIEW",
      justification: "Comprehensive after-action debriefing signed off.",
      status: "SUCCESS",
      metadata: postIncidentReview,
    });

    await CivicCaseRepository.update(caseItem);
    return { success: true, case: caseItem };
  }

  private static getPrimaryDepartment(type: EmergencyType): string {
    switch (type) {
      case "FIRE":
        return "Fire Services Directorate";
      case "MAJOR_ACCIDENT":
        return "Traffic Police & EMS";
      case "FLOODING":
        return "Public Works Department (PWD)";
      case "GAS_LEAK":
        return "Disaster Management & Gas Authority";
      case "BUILDING_COLLAPSE":
      case "MASSIVE_INFRASTRUCTURE_FAILURE":
        return "Noida Authority Emergency Works";
      case "PUBLIC_SAFETY_THREAT":
        return "Police Directorate";
      default:
        return "District Disaster Management Authority (DDMA)";
    }
  }
}
