import {
  CivicCase,
  Location,
  IncidentSeverity,
  CivicAITriagePayload,
  DuplicateDetectionPayload,
  SimilarCaseMatch,
  IncidentCluster,
  EmergingProblemAlert,
  RecurringInfrastructureHazard,
  PredictiveMaintenanceSignal,
  AuthorityBriefing,
  CitizenResponseDraft
} from "../../../src/types";

export interface CivicAIProvider {
  name: string;
  isAvailable(): Promise<boolean>;

  triageCase(input: {
    title: string;
    description: string;
    location?: Location;
    imageUrl?: string;
  }): Promise<CivicAITriagePayload & { reasonEvidence: string; confidence: number }>;

  detectDuplicates(
    targetCase: CivicCase,
    candidateCases: CivicCase[]
  ): Promise<DuplicateDetectionPayload & { reasonEvidence: string; confidence: number }>;

  findSimilarCases(
    targetCase: CivicCase,
    candidateCases: CivicCase[]
  ): Promise<SimilarCaseMatch[]>;

  summarizeCase(
    targetCase: CivicCase
  ): Promise<{ summary: string; currentBottleneck: string; confidence: number; reasonEvidence: string }>;

  analyzeEvidence(
    imageUrl: string,
    description?: string
  ): Promise<{ detectedObjects: string[]; hazardAssessment: string; severity: IncidentSeverity; confidence: number; reasonEvidence: string }>;

  detectClusters(
    cases: CivicCase[]
  ): Promise<IncidentCluster[]>;

  detectEmergingProblems(
    cases: CivicCase[]
  ): Promise<EmergingProblemAlert[]>;

  detectRecurringInfrastructure(
    cases: CivicCase[]
  ): Promise<RecurringInfrastructureHazard[]>;

  generatePredictiveMaintenance(
    cases: CivicCase[],
    weather: any,
    sensors: any[]
  ): Promise<PredictiveMaintenanceSignal[]>;

  generateAuthorityBriefing(
    cases: CivicCase[],
    role: "Municipal Commissioner" | "Ward Councilor" | "Emergency Chief" | "Public Works Director",
    period: string
  ): Promise<AuthorityBriefing>;

  draftCitizenResponse(
    targetCase: CivicCase,
    channel: "SMS" | "PORTAL" | "EMAIL"
  ): Promise<CitizenResponseDraft>;
}
