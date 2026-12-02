import {
  CivicCase,
  SlaCalculation,
  SlaBreachRisk,
  SlaBreachState,
  SlaPolicy,
  SlaCitySummary
} from "../../src/types";
import { SlaRepository } from "./SlaRepository";
import { CivicCaseRepository } from "./CivicCaseRepository";

export class SlaEngine {
  /**
   * Deterministically calculates live SLA status for any case.
   * Pure computational function - does not mutate the database directly.
   */
  public static calculateCaseSla(civicCase: CivicCase, currentTime = new Date()): SlaCalculation {
    const reportedAtStr = civicCase.milestones?.reported_at || civicCase.createdAt || new Date().toISOString();
    const reportedAt = new Date(reportedAtStr).getTime();
    const now = currentTime.getTime();

    // Determine matching SLA policy
    const policy: SlaPolicy = SlaRepository.resolvePolicy({
      departmentId: civicCase.department,
      category: civicCase.category || (civicCase as any).type,
      severity: civicCase.severity,
      wardZone: civicCase.wardZone
    });

    const targetHours = civicCase.sla?.targetResolutionHours || policy.targetResolutionHours || 24;
    const targetDurationMs = targetHours * 3600 * 1000;
    const deadlineMs = reportedAt + targetDurationMs;
    const deadlineIso = new Date(deadlineMs).toISOString();

    const isResolvedOrClosed =
      civicCase.status === "RESOLVED" ||
      civicCase.status === "VERIFIED" ||
      civicCase.status === "CLOSED";

    let elapsedMs: number;
    if (isResolvedOrClosed) {
      const resolvedAtStr =
        civicCase.milestones?.resolved_at ||
        civicCase.resolution?.resolvedAt ||
        civicCase.updatedAt;
      const resolvedAt = new Date(resolvedAtStr).getTime();
      elapsedMs = Math.max(0, resolvedAt - reportedAt);
    } else {
      elapsedMs = Math.max(0, now - reportedAt);
    }

    const elapsedMinutes = Math.round(elapsedMs / 60000);
    const percentageConsumed = +(Math.min(999, (elapsedMs / targetDurationMs) * 100)).toFixed(1);

    const remainingMs = deadlineMs - now;
    const remainingMinutes = isResolvedOrClosed
      ? 0
      : Math.max(0, Math.round(remainingMs / 60000));

    // Calculate Breach Risk
    let breachRisk: SlaBreachRisk = "LOW";
    if (percentageConsumed >= 90) {
      breachRisk = "IMMINENT";
    } else if (percentageConsumed >= 75) {
      breachRisk = "HIGH";
    } else if (percentageConsumed >= 60) {
      breachRisk = "MEDIUM";
    }

    // Calculate Breach State
    let breachState: SlaBreachState = "HEALTHY";
    const isEscalated =
      civicCase.status === "ESCALATED" ||
      (civicCase.escalation && (civicCase.escalation.level || 0) > 0);

    const isBreached = percentageConsumed >= 100 || now > deadlineMs;

    if (isEscalated) {
      breachState = "ESCALATED";
    } else if (isBreached) {
      breachState = "BREACHED";
    } else if (percentageConsumed >= (policy.atRiskThresholdPct || 85)) {
      breachState = "AT_RISK";
    } else if (percentageConsumed >= (policy.warningThresholdPct || 70)) {
      breachState = "WARNING";
    }

    // Identify applicable escalation tier if breached
    let applicableTier: any = undefined;
    if (isBreached && policy.escalationTiers && policy.escalationTiers.length > 0) {
      const overdueMinutes = Math.max(0, Math.round((now - deadlineMs) / 60000));
      for (const tier of policy.escalationTiers) {
        if (overdueMinutes >= tier.triggerOffsetMinutes) {
          applicableTier = tier;
        }
      }
      if (!applicableTier) applicableTier = policy.escalationTiers[0];
    }

    return {
      timeElapsedMinutes: elapsedMinutes,
      timeRemainingMinutes: remainingMinutes,
      targetResolutionHours: targetHours,
      deadline: deadlineIso,
      percentageConsumed,
      breachRisk,
      breachState,
      isApproachingBreach: breachState === "WARNING" || breachState === "AT_RISK",
      isBreached,
      isEscalated: !!isEscalated,
      escalationLevel: civicCase.escalation?.level || (applicableTier ? applicableTier.tier : 0),
      escalatedTo: civicCase.escalation?.escalatedTo || (applicableTier ? applicableTier.escalateToRole : undefined),
      escalatedAt: civicCase.escalation?.escalatedAt,
      policyAppliedId: policy.id,
      lastEvaluatedAt: new Date().toISOString()
    };
  }

  /**
   * Evaluates active cases, automatically detecting approaching breaches and executing escalations.
   */
  public static async evaluateActiveCase(caseId: string, pushEvent?: (event: string, data: any) => void): Promise<{
    case: CivicCase;
    calculation: SlaCalculation;
    actionsTriggered: string[];
  }> {
    const currentCase = await CivicCaseRepository.getById(caseId);
    if (!currentCase) throw new Error(`Case ${caseId} not found`);

    const calculation = this.calculateCaseSla(currentCase);
    const actionsTriggered: string[] = [];
    let needsUpdate = false;

    // Check if SLA breach state changed
    const previousBreached = currentCase.sla?.isBreached || false;
    if (calculation.isBreached && !previousBreached) {
      currentCase.sla.isBreached = true;
      needsUpdate = true;
      actionsTriggered.push("SLA_BREACH_DETECTED");

      // Auto-escalate based on policy rules
      const policy = SlaRepository.getPolicyById(calculation.policyAppliedId) || SlaRepository.resolvePolicy({
        departmentId: currentCase.department,
        category: currentCase.category,
        severity: currentCase.severity
      });

      const tier1 = policy.escalationTiers?.[0];
      const targetRole = tier1?.escalateToRole || "Municipal Joint Commissioner";

      currentCase.escalation = {
        level: 1,
        escalatedAt: new Date().toISOString(),
        reason: `Automated SLA Engine Escalation: Case exceeded ${calculation.targetResolutionHours}h municipal SLA without resolution proof.`,
        escalatedTo: targetRole
      };

      currentCase.comments.push({
        id: `cm-sla-${Date.now()}`,
        timestamp: new Date().toISOString(),
        author: "SLA Escalation Engine",
        role: "System Sentinel",
        isInternal: true,
        text: `🚨 [SLA BREACH ALERT] Resolution deadline (${calculation.deadline}) exceeded. Case automatically escalated to Level 1: ${targetRole}.`
      });

      currentCase.citizenCommunication.push({
        id: `cc-sla-${Date.now()}`,
        timestamp: new Date().toISOString(),
        channel: "PORTAL",
        message: `Your grievance has exceeded the primary resolution window and has been automatically escalated to ${targetRole} for expedited action.`,
        sentBy: "SLA Escalation Engine"
      });

      currentCase.auditHistory.push({
        id: `aud-sla-${Date.now()}`,
        caseId: currentCase.id,
        timestamp: new Date().toISOString(),
        actor: { id: "sys-sla", name: "SLA Escalation Engine", role: "Autonomous Governance" },
        action: "SLA_BREACH_ESCALATION",
        previousStatus: currentCase.status,
        newStatus: currentCase.status,
        justification: `Case reached ${calculation.percentageConsumed}% of target duration (${calculation.timeElapsedMinutes} minutes elapsed). Promoted to Level 1 Escalation.`,
        status: "SUCCESS"
      });

      if (pushEvent) {
        pushEvent("SLA_BREACH_TRIGGERED", {
          caseId: currentCase.id,
          title: currentCase.title,
          department: currentCase.department,
          escalatedTo: targetRole
        });
      }
    }

    // Check approaching breach warning notification
    if (calculation.isApproachingBreach && !currentCase.comments.some(c => c.text.includes("[SLA APPROACHING BREACH]"))) {
      currentCase.comments.push({
        id: `cm-warn-${Date.now()}`,
        timestamp: new Date().toISOString(),
        author: "SLA Sentinel",
        role: "System Monitor",
        isInternal: true,
        text: `⚠️ [SLA APPROACHING BREACH] Case has consumed ${calculation.percentageConsumed}% of allowed SLA. ${calculation.timeRemainingMinutes} minutes remaining before mandatory escalation.`
      });
      needsUpdate = true;
      actionsTriggered.push("APPROACHING_BREACH_NOTIFIED");

      if (pushEvent) {
        pushEvent("SLA_WARNING_TRIGGERED", {
          caseId: currentCase.id,
          percentageConsumed: calculation.percentageConsumed,
          timeRemainingMinutes: calculation.timeRemainingMinutes
        });
      }
    }

    // Attach latest calculation to case memory
    currentCase.slaCalculation = calculation;

    if (needsUpdate) {
      await CivicCaseRepository.update(currentCase);
    }

    return { case: currentCase, calculation, actionsTriggered };
  }

  /**
   * Manually or authority-triggered escalation of a civic case.
   */
  public static async manualEscalate(
    caseId: string,
    actor: { id: string; name: string; role: string },
    reason: string,
    escalateToRole?: string
  ): Promise<CivicCase> {
    const currentCase = await CivicCaseRepository.getById(caseId);
    if (!currentCase) throw new Error(`Case ${caseId} not found`);

    const nextLevel = (currentCase.escalation?.level || 0) + 1;
    const designatedRole =
      escalateToRole ||
      (nextLevel === 2 ? "Department Head / Chief Engineer" : "Municipal Commissioner / District Magistrate");

    currentCase.status = "ESCALATED";
    currentCase.escalation = {
      level: nextLevel,
      escalatedAt: new Date().toISOString(),
      reason,
      escalatedTo: designatedRole
    };

    currentCase.auditHistory.push({
      id: `aud-esc-${Date.now()}`,
      caseId: currentCase.id,
      timestamp: new Date().toISOString(),
      actor: { id: actor.id, name: actor.name, role: actor.role },
      action: "MANUAL_ESCALATION",
      previousStatus: currentCase.status,
      newStatus: "ESCALATED",
      justification: reason,
      status: "SUCCESS"
    });

    currentCase.comments.push({
      id: `cm-esc-${Date.now()}`,
      timestamp: new Date().toISOString(),
      author: actor.name,
      role: actor.role,
      isInternal: true,
      text: `🔺 [EXECUTIVE ESCALATION LEVEL ${nextLevel}] Transferred to ${designatedRole}. Reason: ${reason}`
    });

    currentCase.citizenCommunication.push({
      id: `cc-esc-${Date.now()}`,
      timestamp: new Date().toISOString(),
      channel: "PORTAL",
      message: `Your complaint has been formally escalated to Level ${nextLevel} (${designatedRole}) for urgent administrative intervention.`,
      sentBy: actor.name
    });

    currentCase.slaCalculation = this.calculateCaseSla(currentCase);
    await CivicCaseRepository.update(currentCase);
    return currentCase;
  }

  /**
   * Computes city-wide SLA health statistics and department compliance rankings.
   */
  public static getCitySummary(cases: CivicCase[]): SlaCitySummary {
    const activeCases = cases.filter(
      c => c.status !== "RESOLVED" && c.status !== "VERIFIED" && c.status !== "CLOSED"
    );

    let healthy = 0;
    let warning = 0;
    let atRisk = 0;
    let breached = 0;
    let escalated = 0;

    const deptMap: Record<string, { name: string; total: number; breached: number }> = {};

    for (const c of activeCases) {
      const calc = c.slaCalculation || this.calculateCaseSla(c);

      if (calc.breachState === "ESCALATED") escalated++;
      else if (calc.breachState === "BREACHED") breached++;
      else if (calc.breachState === "AT_RISK") atRisk++;
      else if (calc.breachState === "WARNING") warning++;
      else healthy++;

      const deptId = c.department || "DEPT-GENERAL";
      if (!deptMap[deptId]) {
        deptMap[deptId] = { name: deptId, total: 0, breached: 0 };
      }
      deptMap[deptId].total++;
      if (calc.isBreached || calc.breachState === "BREACHED" || calc.breachState === "ESCALATED") {
        deptMap[deptId].breached++;
      }
    }

    const departmentCompliance = Object.keys(deptMap).map(deptId => {
      const d = deptMap[deptId];
      const compliancePct = d.total > 0 ? +(((d.total - d.breached) / d.total) * 100).toFixed(1) : 100;
      return {
        departmentId: deptId,
        departmentName: d.name,
        activeCases: d.total,
        breachedCases: d.breached,
        compliancePct
      };
    });

    const totalActive = activeCases.length;
    const compliantCount = healthy + warning;
    const avgCompliance = totalActive > 0 ? +((compliantCount / totalActive) * 100).toFixed(1) : 100;

    return {
      totalActiveCases: totalActive,
      healthyCount: healthy,
      warningCount: warning,
      atRiskCount: atRisk,
      breachedCount: breached,
      escalatedCount: escalated,
      averageCompliancePct: avgCompliance,
      departmentCompliance
    };
  }
}
