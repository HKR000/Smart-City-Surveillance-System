import { CivicAIProvider } from "./CivicAIProvider";
import { GeminiCivicAIProvider } from "./GeminiCivicAIProvider";
import { LocalCivicAIProvider } from "./LocalCivicAIProvider";
import { CivicCaseRepository } from "../CivicCaseRepository";
import {
  CivicCase,
  CivicAIRecommendation,
  CivicAITriagePayload,
  DuplicateDetectionPayload,
  SimilarCaseMatch,
  IncidentCluster,
  EmergingProblemAlert,
  RecurringInfrastructureHazard,
  PredictiveMaintenanceSignal,
  AuthorityBriefing,
  CitizenResponseDraft,
  CivicAuditEvent
} from "../../../src/types";

export class CivicIntelligenceService {
  private static provider: CivicAIProvider = new GeminiCivicAIProvider();
  private static localProvider = new LocalCivicAIProvider();

  static setProvider(newProvider: CivicAIProvider) {
    this.provider = newProvider;
  }

  static getActiveProviderName(): string {
    return this.provider.name;
  }

  /**
   * Run full automatic triage recommendations for a newly reported or existing case
   */
  static async triageCase(caseId: string): Promise<CivicAIRecommendation<CivicAITriagePayload>> {
    const c = await CivicCaseRepository.getById(caseId);
    if (!c) throw new Error(`Case ${caseId} not found`);

    const triageResult = await this.provider.triageCase({
      title: c.title,
      description: c.description,
      location: c.location,
      imageUrl: c.evidence?.[0]?.url || c.imageUrl,
    });

    const rec: CivicAIRecommendation<CivicAITriagePayload> = {
      id: `REC-TRIAGE-${Date.now()}`,
      caseId: c.id,
      capability: "incident_classification",
      recommendation: triageResult,
      confidence: triageResult.confidence,
      reasonEvidence: triageResult.reasonEvidence,
      generatedAt: new Date().toISOString(),
      modelProvider: this.provider.name,
      requiresHumanReview: true,
      status: "PENDING_REVIEW",
    };

    // Append to case recommendations
    if (!c.structuredAiRecommendations) c.structuredAiRecommendations = [];
    c.structuredAiRecommendations = [
      rec,
      ...c.structuredAiRecommendations.filter(r => r.capability !== "incident_classification"),
    ];

    await CivicCaseRepository.update(c.id, {
      structuredAiRecommendations: c.structuredAiRecommendations,
      normalizedDescription: triageResult.normalizedText || c.description,
    });

    return rec;
  }

  /**
   * Detect duplicates against all other cases in the repository
   */
  static async detectDuplicates(caseId: string): Promise<CivicAIRecommendation<DuplicateDetectionPayload>> {
    const targetCase = await CivicCaseRepository.getById(caseId);
    if (!targetCase) throw new Error(`Case ${caseId} not found`);

    const allCases = await CivicCaseRepository.getAll();
    const result = await this.provider.detectDuplicates(targetCase, allCases);

    const rec: CivicAIRecommendation<DuplicateDetectionPayload> = {
      id: `REC-DUP-${Date.now()}`,
      caseId: targetCase.id,
      capability: "duplicate_detection",
      recommendation: result,
      confidence: result.confidence,
      reasonEvidence: result.reasonEvidence,
      generatedAt: new Date().toISOString(),
      modelProvider: this.provider.name,
      requiresHumanReview: true,
      status: "PENDING_REVIEW",
    };

    if (!targetCase.structuredAiRecommendations) targetCase.structuredAiRecommendations = [];
    targetCase.structuredAiRecommendations = [
      rec,
      ...targetCase.structuredAiRecommendations.filter(r => r.capability !== "duplicate_detection"),
    ];

    if (result.isDuplicate && result.duplicateOfCaseId) {
      targetCase.duplicateOf = result.duplicateOfCaseId;
    }

    await CivicCaseRepository.update(targetCase.id, {
      structuredAiRecommendations: targetCase.structuredAiRecommendations,
      duplicateOf: targetCase.duplicateOf,
    });

    return rec;
  }

  /**
   * Find historical similar cases
   */
  static async getSimilarCases(caseId: string): Promise<CivicAIRecommendation<SimilarCaseMatch[]>> {
    const targetCase = await CivicCaseRepository.getById(caseId);
    if (!targetCase) throw new Error(`Case ${caseId} not found`);

    const allCases = await CivicCaseRepository.getAll();
    const matches = await this.provider.findSimilarCases(targetCase, allCases);

    const rec: CivicAIRecommendation<SimilarCaseMatch[]> = {
      id: `REC-SIMILAR-${Date.now()}`,
      caseId: targetCase.id,
      capability: "similar_case_detection",
      recommendation: matches,
      confidence: 0.90,
      reasonEvidence: matches.length > 0
        ? `Identified ${matches.length} historically correlated cases in ${targetCase.department} with similar resolution patterns.`
        : "No previous cases matched the operational threshold.",
      generatedAt: new Date().toISOString(),
      modelProvider: this.provider.name,
      requiresHumanReview: false,
      status: "ACCEPTED", // Informational reference
    };

    if (!targetCase.structuredAiRecommendations) targetCase.structuredAiRecommendations = [];
    targetCase.structuredAiRecommendations = [
      rec,
      ...targetCase.structuredAiRecommendations.filter(r => r.capability !== "similar_case_detection"),
    ];

    await CivicCaseRepository.update(targetCase.id, {
      structuredAiRecommendations: targetCase.structuredAiRecommendations,
      relatedCases: matches.map(m => m.caseId),
    });

    return rec;
  }

  /**
   * Summarize current status & bottlenecks for administration
   */
  static async summarizeCase(caseId: string): Promise<CivicAIRecommendation<{ summary: string; currentBottleneck: string }>> {
    const targetCase = await CivicCaseRepository.getById(caseId);
    if (!targetCase) throw new Error(`Case ${caseId} not found`);

    const summaryResult = await this.provider.summarizeCase(targetCase);

    const rec: CivicAIRecommendation<{ summary: string; currentBottleneck: string }> = {
      id: `REC-SUMM-${Date.now()}`,
      caseId: targetCase.id,
      capability: "case_summarization",
      recommendation: {
        summary: summaryResult.summary,
        currentBottleneck: summaryResult.currentBottleneck,
      },
      confidence: summaryResult.confidence,
      reasonEvidence: summaryResult.reasonEvidence,
      generatedAt: new Date().toISOString(),
      modelProvider: this.provider.name,
      requiresHumanReview: false,
      status: "ACCEPTED",
    };

    if (!targetCase.structuredAiRecommendations) targetCase.structuredAiRecommendations = [];
    targetCase.structuredAiRecommendations = [
      rec,
      ...targetCase.structuredAiRecommendations.filter(r => r.capability !== "case_summarization"),
    ];

    await CivicCaseRepository.update(targetCase.id, {
      structuredAiRecommendations: targetCase.structuredAiRecommendations,
    });

    return rec;
  }

  /**
   * Draft official, transparent communication for citizen
   */
  static async draftCitizenResponse(
    caseId: string,
    channel: "SMS" | "PORTAL" | "EMAIL" = "PORTAL"
  ): Promise<CivicAIRecommendation<CitizenResponseDraft>> {
    const targetCase = await CivicCaseRepository.getById(caseId);
    if (!targetCase) throw new Error(`Case ${caseId} not found`);

    const draft = await this.provider.draftCitizenResponse(targetCase, channel);

    const rec: CivicAIRecommendation<CitizenResponseDraft> = {
      id: `REC-DRAFT-${Date.now()}`,
      caseId: targetCase.id,
      capability: "citizen_response_drafting",
      recommendation: draft,
      confidence: 0.93,
      reasonEvidence: "Drafted based on verified assigned authority, SLA window, and current lifecycle stage.",
      generatedAt: new Date().toISOString(),
      modelProvider: this.provider.name,
      requiresHumanReview: true,
      status: "PENDING_REVIEW",
    };

    if (!targetCase.structuredAiRecommendations) targetCase.structuredAiRecommendations = [];
    targetCase.structuredAiRecommendations = [
      rec,
      ...targetCase.structuredAiRecommendations.filter(r => r.capability !== "citizen_response_drafting"),
    ];

    await CivicCaseRepository.update(targetCase.id, {
      structuredAiRecommendations: targetCase.structuredAiRecommendations,
    });

    return rec;
  }

  /**
   * HUMAN-IN-THE-LOOP DECISION ENGINE
   * Authorities can ACCEPT, MODIFY, or REJECT any recommendation.
   * Modifies official records ONLY upon explicit authority confirmation, with an immutable audit event.
   */
  static async submitDecision(
    caseId: string,
    recommendationId: string,
    action: "ACCEPT" | "MODIFY" | "REJECT",
    actor: { id: string; name: string; role: string },
    notes?: string,
    modifiedValue?: any
  ): Promise<CivicCase> {
    const currentCase = await CivicCaseRepository.getById(caseId);
    if (!currentCase) throw new Error(`Case #${caseId} not found`);

    if (!currentCase.structuredAiRecommendations) {
      throw new Error("No AI recommendations found on this case");
    }

    const recIndex = currentCase.structuredAiRecommendations.findIndex(r => r.id === recommendationId);
    if (recIndex === -1) {
      throw new Error(`Recommendation #${recommendationId} not found on case #${caseId}`);
    }

    const targetRec = currentCase.structuredAiRecommendations[recIndex];
    const now = new Date().toISOString();

    targetRec.status = action === "ACCEPT" ? "ACCEPTED" : action === "MODIFY" ? "MODIFIED" : "REJECTED";
    targetRec.decision = {
      action,
      decidedBy: actor.name,
      role: actor.role,
      decidedAt: now,
      notes: notes || `Authority marked recommendation as ${action}`,
      modifiedValue: action === "MODIFY" ? modifiedValue : undefined,
    };

    const updates: Partial<CivicCase> = {
      structuredAiRecommendations: currentCase.structuredAiRecommendations,
    };

    // Apply changes to official records if ACCEPTED or MODIFIED
    if (action === "ACCEPT" || action === "MODIFY") {
      const payload = action === "MODIFY" ? modifiedValue : targetRec.recommendation;

      if (targetRec.capability === "incident_classification") {
        const triageData = payload as CivicAITriagePayload;
        if (triageData.department) updates.department = triageData.department;
        if (triageData.severity) updates.severity = triageData.severity;
        if (triageData.urgency) updates.urgency = triageData.urgency;
        if (triageData.subcategory) updates.subcategory = triageData.subcategory;
        if (triageData.category) updates.category = triageData.category;
        if (triageData.assignedAuthority) updates.assignedAuthority = triageData.assignedAuthority;
        if (triageData.assignedTeam) updates.assignedTeam = triageData.assignedTeam;
        if (triageData.slaHours) {
          updates.sla = {
            targetResolutionHours: triageData.slaHours,
            deadline: new Date(Date.now() + triageData.slaHours * 3600 * 1000).toISOString(),
            isBreached: false,
          };
        }
      } else if (targetRec.capability === "citizen_response_drafting") {
        const draft = payload as CitizenResponseDraft;
        if (!currentCase.citizenCommunication) currentCase.citizenCommunication = [];
        currentCase.citizenCommunication.push({
          id: `cc-${Date.now()}`,
          timestamp: now,
          channel: draft.targetChannel,
          message: draft.bilingualEnglish,
          sentBy: actor.name,
        });
        updates.citizenCommunication = currentCase.citizenCommunication;
      }
    }

    // Record Immutable Audit Event
    const auditEvent: CivicAuditEvent = {
      id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      caseId,
      timestamp: now,
      actor: { id: actor.id, name: actor.name, role: actor.role },
      action: `AI_RECOMMENDATION_${action}`,
      justification: notes || `Officer evaluated AI recommendation '${targetRec.capability}' and selected ${action}.`,
      status: "SUCCESS",
      metadata: {
        recommendationId: targetRec.id,
        capability: targetRec.capability,
        action,
        decisionNotes: notes,
      },
    };

    if (!currentCase.auditHistory) currentCase.auditHistory = [];
    currentCase.auditHistory.push(auditEvent);
    updates.auditHistory = currentCase.auditHistory;

    const updated = await CivicCaseRepository.update(caseId, updates);
    return updated!;
  }

  // ==========================================
  // MACRO CIVIC PATTERN INTELLIGENCE
  // ==========================================

  static async getIncidentClusters(): Promise<IncidentCluster[]> {
    const cases = await CivicCaseRepository.getAll();
    return this.provider.detectClusters(cases);
  }

  static async getEmergingProblems(): Promise<EmergingProblemAlert[]> {
    const cases = await CivicCaseRepository.getAll();
    return this.provider.detectEmergingProblems(cases);
  }

  static async getRecurringInfrastructure(): Promise<RecurringInfrastructureHazard[]> {
    const cases = await CivicCaseRepository.getAll();
    return this.provider.detectRecurringInfrastructure(cases);
  }

  static async getPredictiveMaintenance(weather?: any, sensors?: any[]): Promise<PredictiveMaintenanceSignal[]> {
    const cases = await CivicCaseRepository.getAll();
    return this.provider.generatePredictiveMaintenance(cases, weather || {}, sensors || []);
  }

  static async generateBriefing(
    role: "Municipal Commissioner" | "Ward Councilor" | "Emergency Chief" | "Public Works Director" = "Municipal Commissioner",
    period: string = "Past 24 Hours"
  ): Promise<AuthorityBriefing> {
    const cases = await CivicCaseRepository.getAll();
    return this.provider.generateAuthorityBriefing(cases, role, period);
  }
}
