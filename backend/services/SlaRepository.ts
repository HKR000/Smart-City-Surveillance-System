import { db } from "../database/db";
import { SlaPolicy, IncidentSeverity } from "../../src/types";

export class SlaRepository {
  /**
   * Helper: Map database row to typed SlaPolicy
   */
  private static mapRow(row: any): SlaPolicy {
    let escalationTiers = [];
    try {
      escalationTiers = JSON.parse(row.escalationTiersJson || "[]");
    } catch {
      escalationTiers = [];
    }

    return {
      id: row.code || row.id,
      name: row.name,
      departmentId: row.departmentId,
      departmentName: row.departmentName,
      category: row.categoryName,
      severity: row.severity,
      targetResolutionHours: row.targetResolutionHours,
      warningThresholdPct: row.warningThresholdPct || 70,
      atRiskThresholdPct: row.atRiskThresholdPct || 85,
      escalationTiers,
      enabled: !!row.isActive,
    };
  }

  public static getAllPolicies(): SlaPolicy[] {
    try {
      const rows = db.prepare(`
        SELECT 
          p.*,
          d.name as departmentName,
          c.name as categoryName
        FROM sla_policies p
        LEFT JOIN departments d ON p.departmentId = d.id
        LEFT JOIN case_categories c ON p.categoryId = c.id
        ORDER BY p.severity DESC, p.targetResolutionHours ASC
      `).all();

      if (rows && rows.length > 0) {
        return rows.map((r) => this.mapRow(r));
      }
    } catch (err) {
      console.error("[SlaRepository] Error reading SLA policies from database:", err);
    }
    return [];
  }

  public static getPolicyById(id: string): SlaPolicy | undefined {
    try {
      const row = db.prepare(`
        SELECT 
          p.*,
          d.name as departmentName,
          c.name as categoryName
        FROM sla_policies p
        LEFT JOIN departments d ON p.departmentId = d.id
        LEFT JOIN case_categories c ON p.categoryId = c.id
        WHERE p.id = ? OR p.code = ?
        LIMIT 1
      `).get(id, id);

      return row ? this.mapRow(row) : undefined;
    } catch {
      return undefined;
    }
  }

  /**
   * Resolves the most specific matching SLA policy using weighted specificity scoring.
   */
  public static resolvePolicy(params: {
    departmentId?: string;
    category?: string;
    severity?: IncidentSeverity | string;
    wardZone?: string;
  }): SlaPolicy {
    const policies = this.getAllPolicies().filter((p) => p.enabled !== false);

    let bestPolicy: SlaPolicy | null = null;
    let highestScore = -1;

    const normalizedCat = (params.category || "").toLowerCase();
    const normalizedDept = (params.departmentId || "").toLowerCase();
    const normalizedSev = (params.severity || "").toLowerCase();

    for (const policy of policies) {
      let score = 0;

      // 1. Department match
      if (policy.departmentId && policy.departmentId !== "*") {
        const pDept = (policy.departmentId || "").toLowerCase();
        const pDeptName = (policy.departmentName || "").toLowerCase();
        if (pDept === normalizedDept || pDeptName === normalizedDept || normalizedDept.includes(pDept) || normalizedDept.includes(pDeptName)) {
          score += 100;
        }
      }

      // 2. Severity match
      if (policy.severity && policy.severity !== "*") {
        if (policy.severity.toLowerCase() === normalizedSev) {
          score += 50;
        }
      }

      // 3. Category match
      if (policy.category && policy.category !== "*") {
        if (normalizedCat.includes(policy.category.toLowerCase())) {
          score += 30;
        }
      }

      if (score > highestScore) {
        highestScore = score;
        bestPolicy = policy;
      }
    }

    if (bestPolicy && highestScore > 0) return bestPolicy;

    // Fallback default 24 hour SLA
    return {
      id: "POL-FALLBACK-DEFAULT",
      name: "Fallback Default Municipal SLA",
      description: "Standard municipal charter response baseline",
      enabled: true,
      targetResolutionHours: 24,
      warningThresholdPct: 70,
      atRiskThresholdPct: 85,
      escalationTiers: [
        {
          tier: 1,
          triggerOffsetMinutes: 120,
          escalateToRole: "Zonal Municipal Supervisor",
          escalateToDepartmentId: "NOIDA-MUNICIPAL",
          notificationChannels: ["IN_APP"],
          requiresSupervisorAcknowledgment: false,
        },
      ],
    };
  }

  public static savePolicy(policy: SlaPolicy): void {
    const tiersJson = JSON.stringify(policy.escalationTiers || []);
    const now = new Date().toISOString();
    const id = policy.id || `sla-${Date.now()}`;
    const code = policy.id || `SLA_${Date.now()}`;

    db.prepare(`
      INSERT OR REPLACE INTO sla_policies (
        id, code, name, departmentId, severity, targetResolutionHours, warningThresholdPct, atRiskThresholdPct, escalationTiersJson, isActive, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      code,
      policy.name || "Custom SLA Policy",
      policy.departmentId || "dept-jal-board",
      policy.severity || "Medium",
      policy.targetResolutionHours || 24,
      policy.warningThresholdPct || 70,
      policy.atRiskThresholdPct || 85,
      tiersJson,
      policy.enabled !== false ? 1 : 0,
      now
    );
  }

  public static togglePolicy(id: string): boolean {
    const policy = this.getPolicyById(id);
    if (!policy) return false;
    const newStatus = policy.enabled ? 0 : 1;
    db.prepare(`UPDATE sla_policies SET isActive = ? WHERE id = ? OR code = ?`).run(newStatus, id, id);
    return newStatus === 1;
  }

  public static deletePolicy(id: string): boolean {
    const res = db.prepare(`DELETE FROM sla_policies WHERE id = ? OR code = ?`).run(id, id);
    return res.changes > 0;
  }
}
