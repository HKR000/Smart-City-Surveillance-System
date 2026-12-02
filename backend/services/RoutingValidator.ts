import {
  CivicDepartment,
  CivicTeam,
  CivicWorker,
  CivicWard,
  IncidentSeverity,
  RoutingValidationResult,
} from "../../src/types";
import { RoutingRepository } from "./RoutingRepository";

export interface AssignmentCandidate {
  category: string;
  subcategory?: string;
  departmentId: string;
  wardId?: string;
  teamId?: string;
  workerId?: string;
  severity?: IncidentSeverity;
  isEmergency?: boolean;
  priorityQueue?: string;
  supervisorOverride?: boolean;
  overrideJustification?: string;
}

export class RoutingValidator {
  /**
   * Master validation method enforcing all 5 impossible assignment barriers.
   */
  public static validateAssignment(candidate: AssignmentCandidate): RoutingValidationResult {
    // 1. Resolve Department
    const department = RoutingRepository.getDepartmentById(candidate.departmentId);
    if (!department) {
      return {
        valid: false,
        errorCode: "UNKNOWN_ENTITY",
        errorMessage: `Department "${candidate.departmentId}" is not recognized in the municipal administrative registry.`,
        details: { proposedDepartment: candidate.departmentId },
      };
    }

    // 2. Barrier 1: Category <-> Department Compatibility Barrier
    const categoryCompat = this.validateCategoryDepartmentCompatibility(candidate.category, department);
    if (!categoryCompat.valid && !candidate.supervisorOverride) {
      return categoryCompat;
    }

    // 3. Barrier 2: Jurisdiction Boundary Barrier
    if (candidate.wardId) {
      const ward = RoutingRepository.getWardById(candidate.wardId) || RoutingRepository.getWardByTag(candidate.wardId);
      if (ward) {
        const jurisdictionCheck = this.validateJurisdiction(ward, department, candidate.teamId);
        if (!jurisdictionCheck.valid && !candidate.supervisorOverride) {
          return jurisdictionCheck;
        }
      }
    }

    // 4. Barrier 3: Emergency Priority Queue Protection
    const isCritical = candidate.severity === "Critical" || !!candidate.isEmergency;
    if (isCritical) {
      const emergencyCheck = this.validateEmergencyQueueProtection(candidate, department);
      if (!emergencyCheck.valid && !candidate.supervisorOverride) {
        return emergencyCheck;
      }
    }

    // 5. Barrier 4: Hierarchical Consistency Barrier
    if (candidate.teamId) {
      const hierarchyCheck = this.validateHierarchyIntegrity(department.id, candidate.teamId, candidate.workerId);
      if (!hierarchyCheck.valid) {
        return hierarchyCheck;
      }
    }

    // 6. Barrier 5: Capacity / Workload Threshold Barrier
    if (candidate.teamId) {
      const capacityCheck = this.validateCapacity(candidate.teamId, candidate.workerId);
      if (!capacityCheck.valid && !candidate.supervisorOverride) {
        return capacityCheck;
      }
    }

    return {
      valid: true,
      details: {
        proposedDepartment: department.name,
        authorizedCategories: department.authorizedCategories,
        caseCategory: candidate.category,
        caseWard: candidate.wardId,
        departmentJurisdictions: department.jurisdictionalWards,
        isEmergency: candidate.isEmergency,
        assignedQueue: candidate.priorityQueue || "STANDARD_OPERATIONAL",
      },
    };
  }

  /**
   * Barrier 1: Category ↔ Department Compatibility
   * Prevents impossible routing e.g. Streetlight -> Jal Board, Water -> Traffic Police.
   */
  public static validateCategoryDepartmentCompatibility(
    category: string,
    department: CivicDepartment
  ): RoutingValidationResult {
    const normCat = category.toLowerCase().trim();
    const forbiddenList = RoutingRepository.getForbiddenPairings();

    // Check explicit forbidden list
    for (const forbidden of forbiddenList) {
      const forbiddenCat = forbidden.category.toLowerCase().trim();
      if (normCat.includes(forbiddenCat) || forbiddenCat.includes(normCat)) {
        if (forbidden.forbiddenDepartmentIds.includes(department.id)) {
          return {
            valid: false,
            errorCode: "INCOMPATIBLE_DEPARTMENT_CATEGORY",
            errorMessage: `IMPOSSIBLE ASSIGNMENT PREVENTED: Cannot assign "${category}" to "${department.name}". ${forbidden.reason}`,
            details: {
              proposedDepartment: department.name,
              authorizedCategories: department.authorizedCategories,
              caseCategory: category,
            },
          };
        }
      }
    }

    // Check if category is within department's authorized mandate
    const hasAuthorizedMatch = department.authorizedCategories.some((authCat) => {
      const normAuth = authCat.toLowerCase().trim();
      return normCat.includes(normAuth) || normAuth.includes(normCat);
    });

    if (!hasAuthorizedMatch) {
      return {
        valid: false,
        errorCode: "INCOMPATIBLE_DEPARTMENT_CATEGORY",
        errorMessage: `Jurisdiction Mismatch: "${department.name}" does not hold administrative authority over "${category}". Authorized domains: ${department.authorizedCategories.join(", ")}.`,
        details: {
          proposedDepartment: department.name,
          authorizedCategories: department.authorizedCategories,
          caseCategory: category,
        },
      };
    }

    return { valid: true };
  }

  /**
   * Barrier 2: Jurisdiction Boundary
   * Ensures the department and team have legal operating jurisdiction in the specified ward.
   */
  public static validateJurisdiction(
    ward: CivicWard,
    department: CivicDepartment,
    teamId?: string
  ): RoutingValidationResult {
    if (!department.jurisdictionalWards.includes(ward.id)) {
      return {
        valid: false,
        errorCode: "OUT_OF_JURISDICTION",
        errorMessage: `Out of Jurisdiction: "${department.name}" does not operate within "${ward.name}". Operational wards: ${department.jurisdictionalWards.join(", ")}.`,
        details: {
          proposedDepartment: department.name,
          caseWard: ward.name,
          departmentJurisdictions: department.jurisdictionalWards,
        },
      };
    }

    if (teamId) {
      const team = RoutingRepository.getTeamById(teamId);
      if (team && !team.assignedWardIds.includes(ward.id)) {
        return {
          valid: false,
          errorCode: "OUT_OF_JURISDICTION",
          errorMessage: `Team Jurisdiction Conflict: Field team "${team.name}" is assigned to wards [${team.assignedWardIds.join(", ")}], but target incident is in "${ward.name}".`,
          details: {
            proposedDepartment: department.name,
            caseWard: ward.name,
          },
        };
      }
    }

    return { valid: true };
  }

  /**
   * Barrier 3: Emergency Priority Queue Protection
   * Ensures an emergency is not routed into a low-priority or standard queue.
   */
  public static validateEmergencyQueueProtection(
    candidate: AssignmentCandidate,
    department: CivicDepartment
  ): RoutingValidationResult {
    const queue = candidate.priorityQueue || "STANDARD_OPERATIONAL";

    if (queue === "SCHEDULED_MAINTENANCE" || queue === "STANDARD_OPERATIONAL") {
      // Check if it's a life safety hazard
      const cat = candidate.category.toLowerCase();
      const isLifeSafety = cat.includes("fire") || cat.includes("gas") || cat.includes("collapse") || cat.includes("hazard") || !!candidate.isEmergency;
      
      if (isLifeSafety) {
        return {
          valid: false,
          errorCode: "EMERGENCY_QUEUE_VIOLATION",
          errorMessage: `EMERGENCY ISOLATION VIOLATION: Critical incident "${candidate.category}" cannot be routed into the "${queue}" low-priority queue. It must be routed to 24/7 Rapid Response with CRITICAL_EMERGENCY priority.`,
          details: {
            isEmergency: true,
            assignedQueue: queue,
            caseCategory: candidate.category,
          },
        };
      }
    }

    return { valid: true };
  }

  /**
   * Barrier 4: Hierarchical Consistency
   * Enforces: Worker -> Team -> Department hierarchy.
   */
  public static validateHierarchyIntegrity(
    departmentId: string,
    teamId: string,
    workerId?: string
  ): RoutingValidationResult {
    const team = RoutingRepository.getTeamById(teamId);
    if (!team) {
      return {
        valid: false,
        errorCode: "HIERARCHY_MISMATCH",
        errorMessage: `Field team "${teamId}" does not exist in the administrative directory.`,
      };
    }

    if (team.departmentId !== departmentId) {
      return {
        valid: false,
        errorCode: "HIERARCHY_MISMATCH",
        errorMessage: `Hierarchy Conflict: Team "${team.name}" belongs to department "${team.departmentId}", not "${departmentId}".`,
      };
    }

    if (workerId) {
      const worker = RoutingRepository.getWorkerById(workerId);
      if (!worker) {
        return {
          valid: false,
          errorCode: "HIERARCHY_MISMATCH",
          errorMessage: `Worker "${workerId}" not found in personnel directory.`,
        };
      }

      if (worker.teamId !== teamId) {
        return {
          valid: false,
          errorCode: "HIERARCHY_MISMATCH",
          errorMessage: `Personnel Mismatch: Worker "${worker.name}" is assigned to team "${worker.teamId}", not "${team.name}".`,
        };
      }
    }

    return { valid: true };
  }

  /**
   * Barrier 5: Capacity & Workload Thresholds
   * Checks if team or worker is overloaded.
   */
  public static validateCapacity(
    teamId: string,
    workerId?: string
  ): RoutingValidationResult {
    const team = RoutingRepository.getTeamById(teamId);
    if (team && team.activeCasesCount >= team.maxWorkload) {
      return {
        valid: false,
        errorCode: "CAPACITY_EXCEEDED",
        errorMessage: `Capacity Threshold Exceeded: Team "${team.name}" is at maximum active capacity (${team.activeCasesCount}/${team.maxWorkload} active cases).`,
      };
    }

    if (workerId) {
      const worker = RoutingRepository.getWorkerById(workerId);
      if (worker && worker.currentAssignedCases >= worker.maxConcurrentCases) {
        return {
          valid: false,
          errorCode: "CAPACITY_EXCEEDED",
          errorMessage: `Personnel Workload Limit: Worker "${worker.name}" is handling ${worker.currentAssignedCases}/${worker.maxConcurrentCases} cases.`,
        };
      }
    }

    return { valid: true };
  }
}
