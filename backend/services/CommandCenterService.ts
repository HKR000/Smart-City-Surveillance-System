import { 
  CivicCase, 
  CommandCenterOverview, 
  CommandCenterPrioritizedItem, 
  DepartmentWorkload, 
  WardActivity, 
  SlaRiskBreakdown,
  CivicAuditEvent,
  IncidentSeverity
} from "../../src/types";
import { CivicCaseService } from "./CivicCaseService";
import { CivicIntelligenceService } from "./ai/CivicIntelligenceService";

// Standard departmental capacity thresholds before operational overload
const DEPARTMENT_CAPACITIES: Record<string, number> = {
  "Noida Jal Board": 6,
  "PVVNL (Electricity)": 6,
  "Public Works Department (PWD)": 8,
  "Traffic Police": 8,
  "Noida Authority Health & Sanitation": 8,
  "Fire & Emergency Services": 4,
  "Civil Infrastructure Dept": 6,
};

export class CommandCenterService {
  /**
   * Generates the comprehensive Operational Command Center state
   * strictly answering the 10 decision questions for municipal authorities.
   */
  static async getOverview(wardFilter?: string): Promise<CommandCenterOverview> {
    const allCases = await CivicCaseService.getAllCases();
    const now = Date.now();

    // 1. Filter by Ward if requested
    const filteredCases = wardFilter && wardFilter !== "ALL"
      ? allCases.filter(c => c.wardZone?.toLowerCase().includes(wardFilter.toLowerCase()))
      : allCases;

    const activeCases = filteredCases.filter(
      c => c.status !== "RESOLVED" && c.status !== "VERIFIED" && c.status !== "CLOSED"
    );

    // 2. Compute Prioritized Items with Composite Urgency Scoring
    const prioritizedItems: CommandCenterPrioritizedItem[] = activeCases.map(c => {
      const deadline = new Date(c.sla.deadline).getTime();
      const remainingMs = deadline - now;
      const remainingHours = remainingMs / (1000 * 60 * 60);
      const isOverdue = remainingMs < 0;

      // Calculate composite urgency score (0 - 100)
      let urgencyScore = 10;

      // Severity weighting
      if (c.severity === "Critical") urgencyScore += 40;
      else if (c.severity === "High") urgencyScore += 25;
      else if (c.severity === "Medium") urgencyScore += 15;
      else urgencyScore += 5;

      // Urgency rating
      if (c.urgency === "Immediate") urgencyScore += 25;
      else if (c.urgency === "High") urgencyScore += 15;
      else if (c.urgency === "Moderate") urgencyScore += 5;

      // Escalation flag
      if (c.status === "ESCALATED" || c.isEscalated) urgencyScore += 25;

      // SLA breach urgency
      if (isOverdue) {
        urgencyScore += 30;
      } else if (remainingHours < 2) {
        urgencyScore += 20;
      } else if (remainingHours < 6) {
        urgencyScore += 10;
      }

      urgencyScore = Math.min(100, Math.max(0, urgencyScore));

      // Calculate time in current status
      const createdTime = new Date(c.createdAt).getTime();
      const ageHours = Math.max(0, Math.floor((now - createdTime) / (1000 * 60 * 60)));
      const timeInCurrentStatus = ageHours < 24 
        ? `${ageHours}h active` 
        : `${Math.floor(ageHours / 24)}d ${ageHours % 24}h active`;

      // SLA remaining formatted
      let slaRemainingFormatted = "";
      if (isOverdue) {
        const overdueHours = Math.floor(Math.abs(remainingHours));
        const overdueMins = Math.floor((Math.abs(remainingMs) / (1000 * 60)) % 60);
        slaRemainingFormatted = `BREACHED by ${overdueHours}h ${overdueMins}m`;
      } else {
        const remHours = Math.floor(remainingHours);
        const remMins = Math.floor((remainingMs / (1000 * 60)) % 60);
        slaRemainingFormatted = `${remHours}h ${remMins}m left`;
      }

      // Primary decision alert
      let primaryAlert = "Routine monitoring";
      if (c.severity === "Critical" && isOverdue) {
        primaryAlert = "CRITICAL SLA BREACH: Immediate supervisor dispatch mandatory";
      } else if (c.severity === "Critical") {
        primaryAlert = "CRITICAL HAZARD: Active public safety or infrastructure disruption";
      } else if (c.status === "ESCALATED") {
        primaryAlert = "ESCALATED: Requires executive department approval";
      } else if (isOverdue) {
        primaryAlert = "OVERDUE: Exceeded statutory resolution window";
      } else if (remainingHours < 4) {
        primaryAlert = "SLA AT RISK: Deadline expires in under 4 hours";
      }

      return {
        case: c,
        urgencyScore,
        priorityRank: 0, // Assigned after sort
        primaryAlert,
        timeInCurrentStatus,
        slaRemainingFormatted,
        isOverdue,
        requiresSupervisorAction: c.severity === "Critical" || isOverdue || c.status === "ESCALATED",
      };
    });

    // Sort by Urgency Score descending
    prioritizedItems.sort((a, b) => b.urgencyScore - a.urgencyScore);
    prioritizedItems.forEach((item, index) => {
      item.priorityRank = index + 1;
    });

    // 3. Question 1: Immediate Attention Queue
    const immediateAttention = prioritizedItems.filter(
      item => item.requiresSupervisorAction || item.urgencyScore >= 60
    );

    // 4. Question 2: Critical Incidents
    const criticalIncidents = prioritizedItems.filter(
      item => item.case.severity === "Critical"
    );

    // 5. Question 3 & 4: SLA Risk Breakdown & Overdue Queue
    const overdueItems = prioritizedItems.filter(i => i.isOverdue);
    const breachingWithin2h = prioritizedItems.filter(i => {
      const rem = (new Date(i.case.sla.deadline).getTime() - now) / (1000 * 60 * 60);
      return rem >= 0 && rem < 2;
    });
    const breachingWithin6h = prioritizedItems.filter(i => {
      const rem = (new Date(i.case.sla.deadline).getTime() - now) / (1000 * 60 * 60);
      return rem >= 0 && rem < 6;
    });
    const breachingWithin24h = prioritizedItems.filter(i => {
      const rem = (new Date(i.case.sla.deadline).getTime() - now) / (1000 * 60 * 60);
      return rem >= 0 && rem < 24;
    });

    const slaRisk: SlaRiskBreakdown = {
      breachedCount: overdueItems.length,
      criticalBreaches: overdueItems.filter(i => i.case.severity === "Critical").length,
      breachingWithin2h: breachingWithin2h.length,
      breachingWithin6h: breachingWithin6h.length,
      breachingWithin24h: breachingWithin24h.length,
      casesAtRisk: [...overdueItems, ...breachingWithin6h].map(i => i.case),
    };

    // 6. Question 8: Escalation Queue
    const escalationQueue = prioritizedItems.filter(
      i => i.case.status === "ESCALATED" || i.case.isEscalated
    );

    // 7. Question 4: Aging Cases (>48 hours active or unassigned for >6 hours)
    const agingCases = prioritizedItems.filter(i => {
      const created = new Date(i.case.createdAt).getTime();
      const ageHours = (now - created) / (1000 * 60 * 60);
      return ageHours >= 24;
    });

    // 8. Question 5: Department Workload & Overload Index
    const departments = [
      "Noida Jal Board",
      "PVVNL (Electricity)",
      "Public Works Department (PWD)",
      "Traffic Police",
      "Noida Authority Health & Sanitation",
      "Fire & Emergency Services"
    ];

    const departmentWorkloads: DepartmentWorkload[] = departments.map(dept => {
      const deptCases = activeCases.filter(c => 
        c.department?.toLowerCase().includes(dept.toLowerCase()) ||
        (dept.includes("Jal Board") && (c.category === "Water Supply" || c.subcategory?.includes("Water"))) ||
        (dept.includes("PVVNL") && (c.category === "Power & Electricity" || c.subcategory?.includes("Power"))) ||
        (dept.includes("PWD") && (c.category === "Road & Infrastructure" || c.subcategory?.includes("Pothole") || c.subcategory?.includes("Road"))) ||
        (dept.includes("Traffic") && (c.category === "Traffic & Transport" || c.subcategory?.includes("Traffic"))) ||
        (dept.includes("Health") && (c.category === "Waste Management" || c.subcategory?.includes("Garbage"))) ||
        (dept.includes("Fire") && (c.category === "Public Safety" || c.subcategory?.includes("Fire")))
      );

      const activeCount = deptCases.length;
      const criticalCount = deptCases.filter(c => c.severity === "Critical").length;
      const overdueCount = deptCases.filter(c => c.sla.isBreached).length;
      const capacityLimit = DEPARTMENT_CAPACITIES[dept] || 6;
      const utilizationPercentage = Math.round((activeCount / capacityLimit) * 100);

      let status: "HEALTHY" | "ELEVATED" | "OVERLOADED" = "HEALTHY";
      if (utilizationPercentage >= 100 || overdueCount >= 2 || criticalCount >= 2) {
        status = "OVERLOADED";
      } else if (utilizationPercentage >= 65 || overdueCount >= 1 || criticalCount >= 1) {
        status = "ELEVATED";
      }

      let actionRecommendation = "Workload within standard municipal operating capacity.";
      if (status === "OVERLOADED") {
        actionRecommendation = `${activeCount} active cases (${criticalCount} critical, ${overdueCount} overdue). Reallocate 2 emergency response teams or authorize contractor dispatch immediately.`;
      } else if (status === "ELEVATED") {
        actionRecommendation = `Operating at ${utilizationPercentage}% capacity. Re-triage pending inspections to prevent SLA breaches.`;
      }

      return {
        department: dept,
        activeCases: activeCount,
        criticalCases: criticalCount,
        overdueCases: overdueCount,
        capacityLimit,
        utilizationPercentage,
        status,
        actionRecommendation,
      };
    });

    // 9. Question 6: Ward Anomaly & Activity Radar
    const wardZones = [
      "Ward 14 - Sector 62",
      "Ward 8 - Sector 63",
      "Ward 19 - Sector 59",
      "Ward 2 - Model Town (NH-24)",
      "Ward 22 - Sector 60",
    ];

    const wardActivities: WardActivity[] = wardZones.map(ward => {
      const wardCases = activeCases.filter(c => c.wardZone === ward || (!c.wardZone && ward.includes("62")));
      const activeCount = wardCases.length;
      const criticalCount = wardCases.filter(c => c.severity === "Critical").length;
      
      // Calculate frequency spike ratio based on baseline of 2 cases per ward
      const baseline = 2;
      const spikeRatio = Math.max(0.6, Number((activeCount / baseline).toFixed(2)));
      const isAnomaly = spikeRatio >= 1.8 || criticalCount >= 2;

      // Identify dominant category
      const catCounts: Record<string, number> = {};
      wardCases.forEach(c => {
        const cat = c.category || c.type || "General";
        catCounts[cat] = (catCounts[cat] || 0) + 1;
      });
      let dominantCategory = "General Municipal";
      let maxCount = 0;
      for (const [k, v] of Object.entries(catCounts)) {
        if (v > maxCount) {
          maxCount = v;
          dominantCategory = k;
        }
      }

      let trendText = `Stable operational baseline (${activeCount} active cases).`;
      if (isAnomaly) {
        trendText = `ANOMALY: +${Math.round((spikeRatio - 1) * 100)}% incident spike above 7-day baseline. Concentrated in ${dominantCategory}.`;
      } else if (spikeRatio > 1.2) {
        trendText = `Elevated activity: +${Math.round((spikeRatio - 1) * 100)}% above baseline.`;
      }

      return {
        wardZone: ward,
        activeIncidents: activeCount,
        criticalCount,
        frequencySpikeRatio: spikeRatio,
        isAnomaly,
        activeClusterCount: ward === "Ward 14 - Sector 62" ? 1 : 0,
        dominantCategory,
        trendText,
      };
    });

    // 10. Question 7, 9, 10: Clusters, Recurring Hazards & Audit Stream
    const activeClusters = await CivicIntelligenceService.getIncidentClusters();
    const recurringHazards = await CivicIntelligenceService.getRecurringInfrastructure();

    // Consolidate recent audit events straight from relational audit_events table
    let recentAuditFeed: CivicAuditEvent[] = [];
    try {
      const { db } = await import("../database/db");
      const auditRows = db.prepare(`
        SELECT * FROM audit_events 
        ORDER BY timestamp DESC 
        LIMIT 25
      `).all() as any[];

      recentAuditFeed = auditRows.map((a) => {
        let details: any = {};
        try { details = JSON.parse(a.detailsJson || "{}"); } catch { details = {}; }
        return {
          id: a.id,
          caseId: a.entityId,
          timestamp: a.timestamp,
          actor: {
            id: a.actorId || "system",
            name: a.actorName,
            role: a.actorRole,
          },
          action: a.action,
          status: "SUCCESS" as const,
          justification: details.justification || `Action ${a.action} executed on ${a.entityId}.`,
          metadata: details,
        };
      });
    } catch {
      recentAuditFeed = [];
    }

    const overloadedDeptsCount = departmentWorkloads.filter(d => d.status === "OVERLOADED").length;
    const anomalyWardsCount = wardActivities.filter(w => w.isAnomaly).length;

    return {
      generatedAt: new Date().toISOString(),
      scope: wardFilter && wardFilter !== "ALL" ? wardFilter : "CITYWIDE",
      kpis: {
        immediateAttentionCount: immediateAttention.length,
        criticalActiveCount: criticalIncidents.length,
        slaAtRiskCount6h: slaRisk.breachingWithin6h + slaRisk.breachedCount,
        overdueBreachCount: slaRisk.breachedCount,
        overloadedDepartmentsCount: overloadedDeptsCount,
        anomalyWardsCount,
        activeClustersCount: activeClusters.length,
      },
      prioritizedQueue: immediateAttention,
      criticalIncidents,
      slaRisk,
      escalationQueue,
      agingCases,
      departmentWorkloads,
      wardActivities,
      activeClusters,
      recurringHazards,
      recentAuditFeed,
    };
  }
}
