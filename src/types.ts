export interface Location {
  lat: number;
  lng: number;
}

export type IncidentSeverity = "Critical" | "High" | "Medium" | "Low";
export type IncidentStatus = "Reported" | "Under Review" | "Assigned" | "In Progress" | "Pending Verification" | "Resolved" | "Closed" | "Active" | "DroneDispatched" | "Responding";
export type IncidentType = "Fire" | "Traffic Accident" | "Crowd Surge" | "Security Threat" | "Medical Emergency" | "Weather Hazard";
export type ReportingSource = "CCTV" | "IoT Sensor" | "Citizen SOS" | "Drone Patrol" | "Social Signal";

// ==========================================
// EMERGENCY RESPONSE WORKFLOW TYPES
// ==========================================

export type EmergencyCaseStatus =
  | "DETECTED"
  | "TRIAGED"
  | "DISPATCHED"
  | "RESPONDING"
  | "ON_SCENE"
  | "CONTAINED"
  | "RESOLVED"
  | "POST_INCIDENT_REVIEW";

export type EmergencyType =
  | "FIRE"
  | "MAJOR_ACCIDENT"
  | "FLOODING"
  | "GAS_LEAK"
  | "BUILDING_COLLAPSE"
  | "MASSIVE_INFRASTRUCTURE_FAILURE"
  | "PUBLIC_SAFETY_THREAT";

export type EmergencyThreatLevel =
  | "CRITICAL_LIFE_SAFETY"
  | "HIGH_ENVIRONMENTAL"
  | "MASS_DISRUPTION";

export interface EmergencyDispatchedUnit {
  id: string;
  unitCallsign: string;
  agencyType: "POLICE_112" | "FIRE_101" | "AMBULANCE_108" | "NDRF_DISASTER" | "MUNICIPAL_RAPID";
  commander: string;
  contactNumber: string;
  assignedTimestamp: string;
  etaMinutes: number;
  status: "EN_ROUTE" | "ON_SCENE" | "STAGED" | "DEMOBILIZED";
}

export interface EmergencySitrep {
  id: string;
  timestamp: string;
  author: string;
  role: string;
  situationReport: string;
  containmentPercentage: number;
  casualtiesReported?: number;
  evacuationCount?: number;
}

export interface EmergencyDispatchManifest {
  adapterMode: "ADAPTER_SIMULATION_READY" | "LIVE_WEBHOOK";
  transmissionId: string;
  transmissionTimestamp: string;
  capProtocolVersion: "CAP-1.2";
  recipientAgencies: string[];
  capXmlPayload: string;
  acknowledgmentReceiptHash: string;
}

export interface EmergencyPostIncidentReview {
  reviewId: string;
  reviewedAt: string;
  reviewedBy: string;
  commanderSignOff: string;
  timeToTriageMinutes: number;
  timeToSceneMinutes: number;
  timeToContainmentMinutes: number;
  totalDurationMinutes: number;
  rootCauseAnalysis: string;
  lessonsLearned: string[];
  preventiveActionItems: string[];
  agencyPerformanceRating: Record<string, number>; // 1-5 rating
}

export interface EmergencyProfile {
  isEmergency: boolean;
  emergencyType: EmergencyType;
  emergencyStatus: EmergencyCaseStatus;
  threatLevel: EmergencyThreatLevel;
  hazardPerimeterMeters: number;
  evacuationRequired: boolean;
  estimatedAffectedPopulation: number;
  coordinationRadioChannel: string; // e.g. "TAC-CH-04 / 154.280 MHz"
  incidentCommander?: string;
  dispatchManifest?: EmergencyDispatchManifest;
  assignedUnits: EmergencyDispatchedUnit[];
  sitrepFeed: EmergencySitrep[];
  postIncidentReview?: EmergencyPostIncidentReview;
}

// ==========================================
// CIVIC CASE / INCIDENT ENGINE MODEL (NEW)
// ==========================================

export type CivicProvenance = 
  | "LIVE" 
  | "VERIFIED" 
  | "ESTIMATED" 
  | "AI-GENERATED" 
  | "SIMULATED" 
  | "STALE" 
  | "UNAVAILABLE";

export type CivicCaseStatus =
  | "REPORTED"
  | "RECEIVED"
  | "VALIDATING"
  | "VALIDATED"
  | "TRIAGED"
  | "ASSIGNED"
  | "DISPATCHED"
  | "ACKNOWLEDGED"
  | "IN_PROGRESS"
  | "AWAITING_INFORMATION"
  | "ESCALATED"
  | "RESOLVED"
  | "AWAITING_VERIFICATION"
  | "VERIFIED"
  | "CLOSED";

export type CivicDomainType =
  | "Infrastructure"
  | "PublicSafety"
  | "Environment"
  | "Sanitation"
  | "Traffic"
  | "Utility"
  | "Health";

export type CivicUrgency = "Immediate" | "High" | "Standard" | "Low";

export interface CivicReporter {
  id?: string;
  name: string;
  phone?: string;
  email?: string;
  role: "Citizen" | "Operator" | "IoT_Sensor" | "Field_Worker" | "AI_Camera";
  anonymous?: boolean;
}

export interface CivicEvidence {
  id: string;
  type: "photo" | "video" | "document" | "sensor_data";
  url: string;
  caption?: string;
  timestamp: string;
  uploader: string;
}

export interface CivicComment {
  id: string;
  timestamp: string;
  author: string;
  role: string;
  isInternal: boolean; // internal staff note vs citizen visible communication
  text: string;
}

export interface CivicAuditEvent {
  id: string;
  caseId: string;
  timestamp: string; // ISO-8601
  actor: {
    id: string;
    name: string;
    role: string;
    department?: string;
  };
  action: string;
  previousStatus?: CivicCaseStatus | string;
  newStatus?: CivicCaseStatus | string;
  justification: string;
  status: "SUCCESS" | "REJECTED";
  metadata?: Record<string, any>;
}

export interface CivicCase {
  id: string; // e.g. "CASE-2026-0104"
  title: string;
  type: CivicDomainType;
  category: string; // e.g. "Roads", "Water Supply", "Waste", "Power", "Public Safety"
  subcategory: string; // e.g. "Pothole", "Water Leakage", "Broken Streetlight", "Sewage Overflow", "Accident"
  description: string;
  reporter: CivicReporter;
  location: Location & { address?: string; landmark?: string };
  wardZone: string; // e.g. "Ward 14 - Sector 62", "NH-24 Corridor"
  severity: IncidentSeverity;
  urgency: CivicUrgency;
  confidence: number; // 0 - 100
  provenance: CivicProvenance;
  status: CivicCaseStatus;
  
  // Organization & Dispatch
  department: string; // e.g. "Noida Jal Board", "Traffic Police", "PWD", "PVVNL"
  assignedAuthority?: string; // Officer in charge
  assignedTeam?: string; // Field unit e.g. "Rapid Response Team 2"
  
  // SLA & Escalation
  sla: {
    targetResolutionHours: number;
    deadline: string; // ISO
    isBreached: boolean;
  };
  milestones?: SlaMilestones;
  slaCalculation?: SlaCalculation;
  escalation?: {
    level: number;
    escalatedAt?: string;
    reason?: string;
    escalatedTo?: string;
  };
  
  // Attachments & Communications
  evidence: CivicEvidence[];
  comments: CivicComment[];
  internalNotes: Array<{ id: string; timestamp: string; officerId: string; note: string }>;
  citizenCommunication: Array<{ id: string; timestamp: string; channel: "SMS" | "PORTAL" | "EMAIL"; message: string; sentBy: string }>;
  
  // Relations
  relatedCases?: string[];
  duplicateOf?: string | null;
  
  // AI Decision Support
  aiRecommendations?: {
    suggestedDepartment?: string;
    suggestedSeverity?: IncidentSeverity;
    confidenceScore?: number;
    sopReference?: string;
    reasoning?: string;
    suggestedAction?: string;
  };
  humanDecisions: Array<{
    timestamp: string;
    actor: string;
    decision: string;
    justification: string;
  }>;
  
  // Resolution & Closure
  resolution?: {
    summary?: string;
    resolvedAt?: string;
    resolvedBy?: string;
    workOrderDetails?: string;
    proofEvidenceIds?: string[];
  };
  verification?: {
    verifiedBy?: string;
    verifiedAt?: string;
    citizenConfirmed?: boolean;
    feedbackRating?: number; // 1-5
    verificationNotes?: string;
    proofPhotoUrl?: string;
  };
  closure?: {
    closedAt?: string;
    closedBy?: string;
    closingRemarks?: string;
  };
  
  auditHistory: CivicAuditEvent[];
  createdAt: string;
  updatedAt: string;
  
  // Civic Intelligence System fields
  structuredAiRecommendations?: CivicAIRecommendation[];
  normalizedDescription?: string;

  // Responsibility & Routing Engine fields
  responsibilityHistory?: ResponsibilityAuditRecord[];
  currentRoutingResolution?: RoutingResolution;

  reportingSource?: ReportingSource;
  sopStep?: string;
  yoloBoundingBoxes?: string;
  imageUrl?: string;

  // Emergency Response Workflow Integration
  emergencyProfile?: EmergencyProfile;
}

// ==========================================
// CIVIC INTELLIGENCE SYSTEM TYPES (NEW)
// ==========================================

export type AIRecommendationStatus = "PENDING_REVIEW" | "ACCEPTED" | "MODIFIED" | "REJECTED";

export interface CivicAIRecommendation<T = any> {
  id: string;
  caseId?: string;
  capability: 
    | "incident_classification"
    | "subcategory_detection"
    | "severity_assessment"
    | "urgency_assessment"
    | "duplicate_detection"
    | "similar_case_detection"
    | "department_recommendation"
    | "assignment_recommendation"
    | "sla_recommendation"
    | "case_summarization"
    | "multilingual_normalization"
    | "image_evidence_analysis"
    | "incident_clustering"
    | "emerging_problem_detection"
    | "recurring_infrastructure_detection"
    | "predictive_maintenance"
    | "authority_briefing"
    | "citizen_response_drafting";
  recommendation: T;
  confidence: number; // 0.0 to 1.0
  reasonEvidence: string; // concise, user-facing explanation (strictly no internal chain-of-thought)
  generatedAt: string;
  modelProvider: string; // e.g. "gemini-2.5-flash" | "local-civic-heuristics"
  requiresHumanReview: boolean; // default true
  status: AIRecommendationStatus;
  decision?: {
    action: "ACCEPT" | "MODIFY" | "REJECT";
    decidedBy: string;
    role: string;
    decidedAt: string;
    notes?: string;
    modifiedValue?: T;
  };
}

export interface CivicAITriagePayload {
  type: CivicDomainType;
  category: string;
  subcategory: string;
  severity: IncidentSeverity;
  urgency: CivicUrgency;
  department: string;
  assignedAuthority: string;
  assignedTeam: string;
  slaHours: number;
  normalizedText?: string;
  detectedLanguage?: string;
}

export interface DuplicateDetectionPayload {
  isDuplicate: boolean;
  duplicateOfCaseId?: string;
  similarityScore: number; // 0.0 - 1.0
  spatialDistanceMeters?: number;
  temporalDeltaHours?: number;
  matchingFactors: string[];
}

export interface SimilarCaseMatch {
  caseId: string;
  title: string;
  similarityScore: number;
  department: string;
  status: CivicCaseStatus;
  resolutionTimeHours?: number;
  effectiveResolutionAction?: string;
}

export interface IncidentCluster {
  id: string;
  name: string;
  centerLocation: Location;
  radiusMeters: number;
  caseIds: string[];
  primaryCategory: string;
  severity: IncidentSeverity;
  activeCount: number;
  earliestTimestamp: string;
  latestTimestamp: string;
  rootCauseHypothesis: string;
  confidence: number;
}

export interface EmergingProblemAlert {
  id: string;
  title: string;
  category: string;
  wardZone: string;
  frequencySpikeRatio: number; // e.g. 3.5x normal volume
  caseCount: number;
  timeWindowHours: number;
  detectedAt: string;
  conciseSummary: string;
  recommendedIntervention: string;
  affectedInfrastructure: string;
  confidence: number;
  requiresReview: boolean;
}

export interface RecurringInfrastructureHazard {
  id: string;
  assetName: string;
  location: Location;
  wardZone: string;
  incidentCountPast90Days: number;
  category: string;
  lastIncidentDate: string;
  totalRepairCostEstimated?: number;
  recommendedCapitalUpgrade: string;
  chronicFailureReason: string;
  confidence: number;
}

export interface PredictiveMaintenanceSignal {
  id: string;
  assetType: "DRAINAGE_STORM_WATER" | "ROAD_PAVEMENT" | "ELECTRICAL_SUBSTATION" | "WATER_SUPPLY_PUMP" | "TRAFFIC_JUNCTION";
  location: Location;
  wardZone: string;
  urgency: CivicUrgency;
  riskFactor: number; // 0 - 100
  triggerTelemetry: string;
  recommendedAction: string;
  leadTimeDays: number;
  projectedFailureIfUnattended: string;
  confidence: number;
}

export interface AuthorityBriefing {
  id: string;
  generatedAt: string;
  targetRole: "Municipal Commissioner" | "Ward Councilor" | "Emergency Chief" | "Public Works Director";
  reportingPeriod: string;
  executiveSummary: string;
  criticalHighlights: string[];
  departmentPerformance: Array<{
    department: string;
    activeCases: number;
    breachedSlaCases: number;
    avgResolutionHours: number;
  }>;
  emergingRisks: string[];
  recommendedDecisions: string[];
}

export interface CitizenResponseDraft {
  id: string;
  caseId: string;
  targetChannel: "SMS" | "PORTAL" | "EMAIL";
  tone: "Empathetic & Reassuring" | "Urgent & Direct" | "Formal Resolution Confirmation";
  bilingualHindi?: string;
  bilingualEnglish: string;
  expectedEtaHours?: number;
  assignedTeamPhone?: string;
}

export interface Incident {
  id: string;
  type: IncidentType | string;
  severity: IncidentSeverity;
  location: Location;
  status: IncidentStatus | CivicCaseStatus;
  description: string;
  timestamp: string;
  reportingSource: ReportingSource;
  confidence: number;
  yoloBoundingBoxes?: string;
  imageUrl?: string;
  sopStep?: string;
  assignedDepartment?: string;
  assignedOfficer?: string;
  provenance?: CivicProvenance;
  wardZone?: string;
  caseId?: string; // pointer to full CivicCase
  logs?: IncidentLog[];
}

export interface IncidentLog {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details?: string;
}

export interface RoadSegment {
  id: string;
  name: string;
  coordinates: Location[];
  speedLimit: number;
  currentSpeed: number;
  congestion: number; // 0 to 100
  incidentId?: string;
}

export interface Drone {
  id: string;
  name: string;
  location: Location;
  battery: number;
  status: "Standby" | "Dispatched" | "Surveying" | "Returning";
  targetIncidentId?: string;
  liveFeedUrl?: string;
  mode?: "Automatic" | "Manual";
  connectionStatus?: "Connected" | "Disconnected" | "Connecting";
  cameraPresetId?: string;
  lastScanResult?: {
    breachDetected: boolean;
    type?: string;
    severity?: string;
    description?: string;
    yoloBoundingBoxes?: string;
    timestamp?: string;
  };
}

export type SensorType = "AirQuality" | "WaterLevel" | "Seismic" | "Acoustic" | "TrafficFlow";

export interface IoTSensor {
  id: string;
  name: string;
  type: SensorType;
  location: Location;
  value: number;
  unit: string;
  status: "Normal" | "Warning" | "Critical";
  timestamp: string;
}

export interface SignalIntersection {
  id: string;
  name: string;
  location: Location;
  state: "RED" | "GREEN" | "YELLOW";
  laneQueues: { north: number; south: number; east: number; west: number };
  rlOptimized: boolean;
  rewardScore?: number;
}

export interface EmergencyStation {
  id: string;
  name: string;
  type: "Hospital" | "Fire Station" | "Police Station";
  location: Location;
  availableVehicles: number;
  totalVehicles: number;
  status: "Operational" | "Busy";
}

export interface CCTVCamera {
  id: string;
  name: string;
  location: Location;
  imageUrl: string;
  status: "Online" | "Offline" | "Degraded";
  vehiclesCount: number;
  pedestriansCount: number;
  flowRate: number; // vehicles/min
  congestionLevel: "Low" | "Medium" | "High" | "Severe";
  associatedSignalId?: string;
  yoloActive: boolean;
}

export interface ForecastData {
  time: string;
  trafficCongestion: number;
  floodRisk: number;
  energyDemand: number;
}

export interface CityState {
  roads: RoadSegment[];
  incidents: Incident[];
  drones: Drone[];
  sensors: IoTSensor[];
  intersections: SignalIntersection[];
  stations: EmergencyStation[];
  cctvCameras?: CCTVCamera[];
  weather: {
    temp: number;
    humidity: number;
    windSpeed: number;
    windDirection: string;
    condition: string;
  };
}

// Operational Command Center Types
export interface DepartmentWorkload {
  department: string;
  activeCases: number;
  criticalCases: number;
  overdueCases: number;
  capacityLimit: number;
  utilizationPercentage: number;
  status: "HEALTHY" | "ELEVATED" | "OVERLOADED";
  actionRecommendation: string;
}

export interface WardActivity {
  wardZone: string;
  activeIncidents: number;
  criticalCount: number;
  frequencySpikeRatio: number; // e.g. 1.35 = +35%
  isAnomaly: boolean;
  activeClusterCount: number;
  dominantCategory: string;
  trendText: string;
}

export interface SlaRiskBreakdown {
  breachedCount: number;
  criticalBreaches: number;
  breachingWithin2h: number;
  breachingWithin6h: number;
  breachingWithin24h: number;
  casesAtRisk: CivicCase[];
}

export interface CommandCenterPrioritizedItem {
  case: CivicCase;
  urgencyScore: number; // 0 - 100 calculated
  priorityRank: number;
  primaryAlert: string;
  timeInCurrentStatus: string;
  slaRemainingFormatted: string;
  isOverdue: boolean;
  requiresSupervisorAction: boolean;
}

export interface CommandCenterOverview {
  generatedAt: string;
  scope: string; // "CITYWIDE" or wardZone
  kpis: {
    immediateAttentionCount: number;
    criticalActiveCount: number;
    slaAtRiskCount6h: number;
    overdueBreachCount: number;
    overloadedDepartmentsCount: number;
    anomalyWardsCount: number;
    activeClustersCount: number;
  };
  prioritizedQueue: CommandCenterPrioritizedItem[];
  criticalIncidents: CommandCenterPrioritizedItem[];
  slaRisk: SlaRiskBreakdown;
  escalationQueue: CommandCenterPrioritizedItem[];
  agingCases: CommandCenterPrioritizedItem[];
  departmentWorkloads: DepartmentWorkload[];
  wardActivities: WardActivity[];
  activeClusters: IncidentCluster[];
  recurringHazards: RecurringInfrastructureHazard[];
  recentAuditFeed: CivicAuditEvent[];
}

// ==========================================
// RESPONSIBILITY AND ROUTING ENGINE TYPES
// Model: City -> Zone -> Ward -> Department -> Team -> Worker
// ==========================================

export interface CivicCity {
  id: string; // e.g. "noida"
  name: string;
  state: string;
  country: string;
  centerLocation: Location;
}

export interface CivicZone {
  id: string; // e.g. "zone-a"
  cityId: string;
  name: string; // e.g. "Zone A (Central IT & Institutional)"
  description?: string;
  wardIds: string[];
}

export interface CivicWard {
  id: string; // e.g. "ward-14"
  zoneId: string;
  name: string; // e.g. "Ward 14 (Sector 62 Core)"
  code: string; // e.g. "W14"
  population: number;
  centerLocation: Location;
  jurisdictionTag: string; // e.g. "Ward 14 - Sector 62"
}

export interface CivicDepartment {
  id: string; // e.g. "jal-board"
  name: string; // e.g. "Noida Jal Board"
  code: string; // e.g. "NJB"
  authorizedCategories: string[]; // e.g. ["Water Supply", "Sewage", "Drainage", "Pipelines"]
  jurisdictionalWards: string[]; // Ward IDs where department operates
  contactEmail: string;
  contactPhone: string;
  slaMultiplier: Record<IncidentSeverity, number>; // hours
  headOfDepartment: string;
}

export interface CivicTeam {
  id: string; // e.g. "team-valve-alpha"
  departmentId: string;
  name: string; // e.g. "Rapid Valve Isolation Crew Alpha"
  specializations: string[]; // e.g. ["Trunk Main 600mm", "Underground Valve Isolation"]
  assignedWardIds: string[]; // Operational territory
  maxWorkload: number; // e.g. 5 concurrent active cases
  activeCasesCount: number;
  status: "AVAILABLE" | "BUSY" | "OFF_DUTY";
  leadWorkerId?: string;
  contactRadio: string;
}

export interface CivicWorker {
  id: string; // e.g. "worker-sunil"
  teamId: string;
  departmentId: string;
  name: string; // e.g. "Sunil Verma"
  role: string; // e.g. "Senior Hydraulic Technician"
  skills: string[];
  availability: "ON_DUTY" | "BUSY" | "OFF_DUTY" | "ON_LEAVE";
  currentAssignedCases: number;
  maxConcurrentCases: number;
  phone?: string;
}

export interface RoutingRuleCondition {
  categories?: string[];
  subcategories?: string[];
  keywords?: string[];
  severities?: IncidentSeverity[];
  isEmergency?: boolean;
  wards?: string[];
  zones?: string[];
}

export interface RoutingRuleAction {
  targetDepartmentId: string;
  targetTeamPolicy: "AUTO_LEAST_WORKLOAD" | "AUTO_NEAREST" | "SPECIFIC_TEAM";
  specificTeamId?: string;
  specificWorkerId?: string;
  enforceSlaHours?: number;
  requiredSpecialization?: string[];
  priorityQueue: "CRITICAL_EMERGENCY" | "STANDARD_OPERATIONAL" | "SCHEDULED_MAINTENANCE";
}

export interface RoutingRule {
  id: string; // e.g. "RULE-WATER-LEAK-EMERGENCY"
  name: string;
  description: string;
  enabled: boolean;
  priority: number; // 1-100 (higher evaluated first)
  conditions: RoutingRuleCondition;
  actions: RoutingRuleAction;
  createdAt: string;
  updatedAt: string;
}

export interface ResponsibilityAuditRecord {
  id: string;
  caseId: string;
  timestamp: string;
  trigger: "INITIAL_INTAKE_ROUTING" | "AUTOMATIC_RULE_REROUTE" | "WORKLOAD_REBALANCE" | "SUPERVISOR_OVERRIDE" | "ESCALATION_TRANSFER";
  previousAssignment?: {
    city?: string;
    zone?: string;
    ward?: string;
    department?: string;
    team?: string;
    worker?: string;
  };
  newAssignment: {
    city: string;
    zone: string;
    ward: string;
    department: string;
    team: string;
    worker?: string;
  };
  ruleIdApplied?: string;
  aiAdvisoryScore?: number;
  aiAdvisoryAccepted: boolean;
  actor: {
    id: string;
    name: string;
    role: string;
    department?: string;
  };
  justification: string;
  validationCheck: {
    passed: boolean;
    categoryMatch: boolean;
    jurisdictionMatch: boolean;
    emergencyQueueSafe: boolean;
    capacityApproved: boolean;
  };
}

export interface RoutingValidationResult {
  valid: boolean;
  errorCode?: "INCOMPATIBLE_DEPARTMENT_CATEGORY" | "OUT_OF_JURISDICTION" | "EMERGENCY_QUEUE_VIOLATION" | "HIERARCHY_MISMATCH" | "CAPACITY_EXCEEDED" | "UNKNOWN_ENTITY";
  errorMessage?: string;
  details?: {
    proposedDepartment?: string;
    authorizedCategories?: string[];
    caseCategory?: string;
    caseWard?: string;
    departmentJurisdictions?: string[];
    isEmergency?: boolean;
    assignedQueue?: string;
  };
}

export interface RoutingResolution {
  success: boolean;
  decisionType: "DETERMINISTIC_RULE" | "AI_ADVISORY_ACCEPTED" | "MANUAL_SUPERVISOR_OVERRIDE" | "FALLBACK_DEFAULT";
  ruleApplied?: RoutingRule;
  hierarchy: {
    city: CivicCity;
    zone: CivicZone;
    ward: CivicWard;
    department: CivicDepartment;
    team: CivicTeam;
    worker?: CivicWorker;
  };
  validation: RoutingValidationResult;
  auditRecord: ResponsibilityAuditRecord;
  reasons: string[];
}

// ==========================================
// SLA MANAGEMENT & ESCALATION ENGINE CONTRACTS
// ==========================================

export interface SlaMilestones {
  reported_at: string;        // ISO-8601
  acknowledged_at?: string;   // ISO-8601
  assigned_at?: string;       // ISO-8601
  started_at?: string;        // ISO-8601
  resolved_at?: string;       // ISO-8601
  verified_at?: string;       // ISO-8601
  closed_at?: string;         // ISO-8601
}

export type SlaBreachRisk = "LOW" | "MEDIUM" | "HIGH" | "IMMINENT";
export type SlaBreachState = "HEALTHY" | "WARNING" | "AT_RISK" | "BREACHED" | "ESCALATED";

export interface SlaEscalationTier {
  tier: number;                       // 1, 2, 3
  triggerOffsetMinutes: number;       // Minutes past deadline or before
  escalateToRole: string;             // e.g. "Section Engineer", "Department Head", "Municipal Commissioner"
  escalateToDepartmentId?: string;
  notificationChannels: Array<"IN_APP" | "SMS" | "EMAIL" | "RADIO_DISPATCH">;
  requiresSupervisorAcknowledgment: boolean;
}

export interface SlaPolicy {
  id: string;                         // e.g. "POL-FIRE-EMERGENCY", "POL-STREETLIGHT-DEF"
  name: string;
  description: string;
  enabled: boolean;
  departmentId?: string;              // Specific dept or "*" for all
  category?: string;                  // Specific category or "*" for all
  severity?: IncidentSeverity | "*";  // Specific severity or "*"
  jurisdiction?: string;              // Zone/Ward ID or "*" for all
  targetResolutionHours: number;
  warningThresholdPct: number;        // e.g. 70 (%)
  atRiskThresholdPct: number;         // e.g. 85 (%)
  escalationTiers: SlaEscalationTier[];
}

export interface SlaCalculation {
  timeElapsedMinutes: number;
  timeRemainingMinutes: number;
  targetResolutionHours: number;
  deadline: string;
  percentageConsumed: number;
  breachRisk: SlaBreachRisk;
  breachState: SlaBreachState;
  isApproachingBreach: boolean;
  isBreached: boolean;
  isEscalated: boolean;
  escalationLevel: number;
  escalatedTo?: string;
  escalatedAt?: string;
  policyAppliedId: string;
  lastEvaluatedAt: string;
}

export interface SlaCitySummary {
  totalActiveCases: number;
  healthyCount: number;
  warningCount: number;
  atRiskCount: number;
  breachedCount: number;
  escalatedCount: number;
  averageCompliancePct: number;
  departmentCompliance: Array<{
    departmentId: string;
    departmentName: string;
    activeCases: number;
    breachedCases: number;
    compliancePct: number;
  }>;
}


