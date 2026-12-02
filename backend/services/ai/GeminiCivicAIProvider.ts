import { GoogleGenAI } from "@google/genai";
import { CivicAIProvider } from "./CivicAIProvider";
import { LocalCivicAIProvider } from "./LocalCivicAIProvider";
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

export class GeminiCivicAIProvider implements CivicAIProvider {
  name = "gemini-civic-intelligence";
  private client: GoogleGenAI | null = null;
  private localFallback = new LocalCivicAIProvider();

  constructor() {
    const key = process.env.GEMINI_API_KEY;
    if (key) {
      this.client = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
  }

  async isAvailable(): Promise<boolean> {
    return !!process.env.GEMINI_API_KEY && !!this.client;
  }

  async triageCase(input: {
    title: string;
    description: string;
    location?: Location;
    imageUrl?: string;
  }): Promise<CivicAITriagePayload & { reasonEvidence: string; confidence: number }> {
    if (!this.client) {
      return this.localFallback.triageCase(input);
    }

    try {
      const prompt = `
        You are the automated Civic Intelligence Triage Engine for the Noida Sector-62 Municipal Operating Core.
        Analyze this reported citizen or sensor case:
        Title: "${input.title}"
        Description: "${input.description}"
        Coordinates: ${JSON.stringify(input.location || { lat: 28.6273, lng: 77.3725 })}

        Respond strictly in JSON matching this schema:
        {
          "type": "Infrastructure" | "PublicSafety" | "Environment" | "Sanitation" | "Traffic" | "Utility" | "Health",
          "category": string (e.g. "Water Supply", "Roads", "Power", "Public Safety"),
          "subcategory": string (e.g. "Water Pipeline Burst", "Pothole", "Transformer Spark"),
          "severity": "Critical" | "High" | "Medium" | "Low",
          "urgency": "Immediate" | "High" | "Standard" | "Low",
          "department": string (e.g. "Noida Jal Board", "Public Works Department (PWD)", "Noida Traffic Police", "Power Discom (PVVNL Noida)"),
          "assignedAuthority": string (e.g. "Executive Engineer Verma"),
          "assignedTeam": string (e.g. "Rapid Response Team #2"),
          "slaHours": number (e.g. 4 for critical, 12 for high, 24 for medium),
          "normalizedText": string (clean standard municipal translation, removing slang/Hindi colloquialisms),
          "detectedLanguage": string (e.g. "Hindi", "English", "Hinglish"),
          "confidence": number (between 0.70 and 0.99),
          "reasonEvidence": string (concise, 1-sentence user-appropriate justification. STRICTLY NO CHAIN OF THOUGHT OR INTERNAL DELIBERATION)
        }
      `;

      const contents: any[] = [];
      if (input.imageUrl && input.imageUrl.startsWith("data:image")) {
        contents.push({
          inlineData: {
            mimeType: "image/jpeg",
            data: input.imageUrl.replace(/^data:image\/\w+;base64,/, ""),
          },
        });
      }
      contents.push({ text: prompt });

      const res = await this.client.models.generateContent({
        model: "gemini-2.5-flash",
        contents,
        config: {
          responseMimeType: "application/json",
        },
      });

      const parsed = JSON.parse(res.text || "{}");
      if (parsed.department && parsed.severity) {
        return {
          type: parsed.type || "Infrastructure",
          category: parsed.category || "General Municipal",
          subcategory: parsed.subcategory || "Civic Defect",
          severity: parsed.severity || "Medium",
          urgency: parsed.urgency || "Standard",
          department: parsed.department,
          assignedAuthority: parsed.assignedAuthority || "Central Dispatch Officer",
          assignedTeam: parsed.assignedTeam || "Field Response Unit",
          slaHours: parsed.slaHours || 24,
          normalizedText: parsed.normalizedText || input.description,
          detectedLanguage: parsed.detectedLanguage || "English",
          confidence: Math.min(0.99, Math.max(0.7, parsed.confidence || 0.9)),
          reasonEvidence: parsed.reasonEvidence || "Classified via Gemini Multimodal model with spatial grounding.",
        };
      }
    } catch (err) {
      console.warn("Gemini triage failed, falling back to LocalCivicAIProvider:", err);
    }

    return this.localFallback.triageCase(input);
  }

  async detectDuplicates(
    targetCase: CivicCase,
    candidateCases: CivicCase[]
  ): Promise<DuplicateDetectionPayload & { reasonEvidence: string; confidence: number }> {
    // Spatial-temporal pre-filter to keep prompt concise
    return this.localFallback.detectDuplicates(targetCase, candidateCases);
  }

  async findSimilarCases(
    targetCase: CivicCase,
    candidateCases: CivicCase[]
  ): Promise<SimilarCaseMatch[]> {
    return this.localFallback.findSimilarCases(targetCase, candidateCases);
  }

  async summarizeCase(
    targetCase: CivicCase
  ): Promise<{ summary: string; currentBottleneck: string; confidence: number; reasonEvidence: string }> {
    if (!this.client) {
      return this.localFallback.summarizeCase(targetCase);
    }

    try {
      const prompt = `
        Summarize this municipal case for city administrators:
        Title: "${targetCase.title}"
        Category: "${targetCase.category} - ${targetCase.subcategory}"
        Status: "${targetCase.status}"
        Department: "${targetCase.department}"
        History: ${JSON.stringify(targetCase.auditHistory.map(a => `${a.action}: ${a.justification}`))}

        Respond in JSON:
        {
          "summary": string (concise 2-sentence executive summary),
          "currentBottleneck": string (what is holding back completion right now),
          "confidence": number,
          "reasonEvidence": string (concise explanation, NO chain of thought)
        }
      `;

      const res = await this.client.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ text: prompt }],
        config: { responseMimeType: "application/json" },
      });

      const parsed = JSON.parse(res.text || "{}");
      if (parsed.summary) {
        return {
          summary: parsed.summary,
          currentBottleneck: parsed.currentBottleneck || "Awaiting field sign-off.",
          confidence: parsed.confidence || 0.92,
          reasonEvidence: parsed.reasonEvidence || "Derived from case lifecycle events and authority assignments.",
        };
      }
    } catch (e) {
      console.warn("Gemini summarization failed, falling back:", e);
    }

    return this.localFallback.summarizeCase(targetCase);
  }

  async analyzeEvidence(
    imageUrl: string,
    description?: string
  ): Promise<{ detectedObjects: string[]; hazardAssessment: string; severity: IncidentSeverity; confidence: number; reasonEvidence: string }> {
    if (!this.client || !imageUrl.startsWith("data:image")) {
      return this.localFallback.analyzeEvidence(imageUrl, description);
    }

    try {
      const prompt = `
        Analyze this municipal civic incident photograph.
        Description provided by citizen: "${description || "None"}"
        
        Respond in strict JSON:
        {
          "detectedObjects": string[],
          "hazardAssessment": string,
          "severity": "Critical" | "High" | "Medium" | "Low",
          "confidence": number,
          "reasonEvidence": string
        }
      `;

      const res = await this.client.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: imageUrl.replace(/^data:image\/\w+;base64,/, ""),
            },
          },
          { text: prompt },
        ],
        config: { responseMimeType: "application/json" },
      });

      const parsed = JSON.parse(res.text || "{}");
      if (parsed.hazardAssessment) {
        return {
          detectedObjects: parsed.detectedObjects || ["Structural Surface Defect"],
          hazardAssessment: parsed.hazardAssessment,
          severity: parsed.severity || "Medium",
          confidence: parsed.confidence || 0.88,
          reasonEvidence: parsed.reasonEvidence || "Computer vision detection from photographic evidence.",
        };
      }
    } catch (err) {
      console.warn("Gemini vision analysis failed, falling back:", err);
    }

    return this.localFallback.analyzeEvidence(imageUrl, description);
  }

  async detectClusters(cases: CivicCase[]): Promise<IncidentCluster[]> {
    return this.localFallback.detectClusters(cases);
  }

  async detectEmergingProblems(cases: CivicCase[]): Promise<EmergingProblemAlert[]> {
    return this.localFallback.detectEmergingProblems(cases);
  }

  async detectRecurringInfrastructure(cases: CivicCase[]): Promise<RecurringInfrastructureHazard[]> {
    return this.localFallback.detectRecurringInfrastructure(cases);
  }

  async generatePredictiveMaintenance(
    cases: CivicCase[],
    weather: any,
    sensors: any[]
  ): Promise<PredictiveMaintenanceSignal[]> {
    return this.localFallback.generatePredictiveMaintenance(cases, weather, sensors);
  }

  async generateAuthorityBriefing(
    cases: CivicCase[],
    role: "Municipal Commissioner" | "Ward Councilor" | "Emergency Chief" | "Public Works Director",
    period: string
  ): Promise<AuthorityBriefing> {
    if (!this.client) {
      return this.localFallback.generateAuthorityBriefing(cases, role, period);
    }

    try {
      const activeCount = cases.filter(c => c.status !== "RESOLVED" && c.status !== "CLOSED").length;
      const prompt = `
        You are Chief Municipal Operations Analyst for Noida Sector-62.
        Generate an official executive situation briefing for: ${role}
        Period: ${period}
        Active Cases Count: ${activeCount}
        Total Cases in Record: ${cases.length}
        Key Cases: ${JSON.stringify(cases.slice(0, 5).map(c => ({ id: c.id, title: c.title, dept: c.department, status: c.status })))}

        Respond in JSON:
        {
          "executiveSummary": string,
          "criticalHighlights": string[],
          "emergingRisks": string[],
          "recommendedDecisions": string[]
        }
      `;

      const res = await this.client.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ text: prompt }],
        config: { responseMimeType: "application/json" },
      });

      const parsed = JSON.parse(res.text || "{}");
      if (parsed.executiveSummary) {
        const fallbackBriefing = await this.localFallback.generateAuthorityBriefing(cases, role, period);
        return {
          id: `BRIEF-${Date.now()}`,
          generatedAt: new Date().toISOString(),
          targetRole: role,
          reportingPeriod: period,
          executiveSummary: parsed.executiveSummary,
          criticalHighlights: parsed.criticalHighlights || fallbackBriefing.criticalHighlights,
          departmentPerformance: fallbackBriefing.departmentPerformance,
          emergingRisks: parsed.emergingRisks || fallbackBriefing.emergingRisks,
          recommendedDecisions: parsed.recommendedDecisions || fallbackBriefing.recommendedDecisions,
        };
      }
    } catch (e) {
      console.warn("Gemini briefing generation failed, falling back:", e);
    }

    return this.localFallback.generateAuthorityBriefing(cases, role, period);
  }

  async draftCitizenResponse(
    targetCase: CivicCase,
    channel: "SMS" | "PORTAL" | "EMAIL"
  ): Promise<CitizenResponseDraft> {
    return this.localFallback.draftCitizenResponse(targetCase, channel);
  }
}
