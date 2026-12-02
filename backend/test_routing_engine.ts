import { RoutingRepository } from "./services/RoutingRepository";
import { RoutingValidator } from "./services/RoutingValidator";
import { RoutingEngine } from "./services/RoutingEngine";
import { CivicCaseRepository } from "./services/CivicCaseRepository";

async function runTests() {
  console.log("=================================================================");
  console.log("     RESPONSIBILITY AND ROUTING ENGINE VERIFICATION SUITE       ");
  console.log("=================================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`✅ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${testName} - ${detail || "Assertion failed"}`);
      failed++;
    }
  }

  // 1. TEST HIERARCHY INITIALIZATION
  console.log("--- 1. Testing Administrative Hierarchy Integrity (City -> Zone -> Ward -> Dept -> Team -> Worker) ---");
  const hierarchy = RoutingRepository.getFullHierarchy();
  assert(hierarchy.city.id === "noida", "City root resolved to Noida", hierarchy.city.name);
  assert(hierarchy.zones.length >= 4, `Zones count >= 4 (Found: ${hierarchy.zones.length})`);
  assert(hierarchy.allDepartments.length >= 6, `Departments count >= 6 (Found: ${hierarchy.allDepartments.length})`);
  assert(hierarchy.allTeams.length >= 8, `Teams count >= 8 (Found: ${hierarchy.allTeams.length})`);
  assert(hierarchy.allWorkers.length >= 8, `Workers count >= 8 (Found: ${hierarchy.allWorkers.length})`);

  // 2. TEST IMPOSSIBLE ASSIGNMENT #1: CATEGORY <-> DEPARTMENT MISMATCH
  console.log("\n--- 2. Testing Impossible Assignment Barrier 1 (Streetlight -> Water Dept) ---");
  const streetlightToWater = RoutingValidator.validateAssignment({
    category: "Streetlights",
    departmentId: "jal-board",
    wardId: "ward-14",
  });
  assert(
    !streetlightToWater.valid,
    "Streetlight assigned to Noida Jal Board is deterministically REJECTED"
  );
  assert(
    streetlightToWater.errorCode === "INCOMPATIBLE_DEPARTMENT_CATEGORY",
    `Rejection error code is INCOMPATIBLE_DEPARTMENT_CATEGORY (Got: ${streetlightToWater.errorCode})`
  );
  console.log(`   Detailed Guard Message: "${streetlightToWater.errorMessage}"`);

  // 3. TEST IMPOSSIBLE ASSIGNMENT #2: OUT OF JURISDICTION
  console.log("\n--- 3. Testing Impossible Assignment Barrier 2 (Out of Jurisdiction) ---");
  const outOfJurisdiction = RoutingValidator.validateAssignment({
    category: "Roads & Pavements",
    departmentId: "pwd-roads",
    wardId: "ward-nh24",
    teamId: "team-pwd-patch", // team-pwd-patch only handles ward-14 and ward-12, not ward-nh24
  });
  assert(
    !outOfJurisdiction.valid,
    "Ward-14 local road squad assigned to NH-24 highway corridor is REJECTED"
  );
  assert(
    outOfJurisdiction.errorCode === "OUT_OF_JURISDICTION",
    `Rejection error code is OUT_OF_JURISDICTION (Got: ${outOfJurisdiction.errorCode})`
  );
  console.log(`   Detailed Guard Message: "${outOfJurisdiction.errorMessage}"`);

  // 4. TEST IMPOSSIBLE ASSIGNMENT #3: EMERGENCY QUEUE VIOLATION
  console.log("\n--- 4. Testing Impossible Assignment Barrier 3 (Emergency Queue Isolation) ---");
  const emergencyInLowQueue = RoutingValidator.validateAssignment({
    category: "Gas Leak",
    departmentId: "fire-disaster",
    wardId: "ward-14",
    isEmergency: true,
    priorityQueue: "SCHEDULED_MAINTENANCE", // Illegal attempt to dump emergency into low queue
  });
  assert(
    !emergencyInLowQueue.valid,
    "Emergency gas leak routed to SCHEDULED_MAINTENANCE queue is REJECTED"
  );
  assert(
    emergencyInLowQueue.errorCode === "EMERGENCY_QUEUE_VIOLATION",
    `Rejection error code is EMERGENCY_QUEUE_VIOLATION (Got: ${emergencyInLowQueue.errorCode})`
  );
  console.log(`   Detailed Guard Message: "${emergencyInLowQueue.errorMessage}"`);

  // 5. TEST DETERMINISTIC ROUTING RESOLUTION (WATER MAIN BURST)
  console.log("\n--- 5. Testing Deterministic Routing Engine (Water Main Burst) ---");
  const waterMainResolution = RoutingEngine.resolveRouting({
    title: "Major water trunk main rupture with street flooding",
    category: "Water Supply",
    subcategory: "Pipelines",
    description: "600mm DI trunk pipeline ruptured near Sector 62 central junction. Heavy water gushing onto roadway.",
    wardZone: "Ward 14 - Sector 62",
    severity: "Critical",
  });
  assert(waterMainResolution.success, "Water main burst successfully resolved through deterministic rules");
  assert(
    waterMainResolution.hierarchy.department.id === "jal-board",
    `Routed to Department: ${waterMainResolution.hierarchy.department.name}`
  );
  assert(
    waterMainResolution.hierarchy.team.id === "team-valve-alpha",
    `Routed to Specialized Squad: ${waterMainResolution.hierarchy.team.name}`
  );
  assert(
    waterMainResolution.hierarchy.worker?.id === "worker-sunil",
    `Assigned Specialist Operative: ${waterMainResolution.hierarchy.worker?.name}`
  );
  assert(
    waterMainResolution.ruleApplied?.id === "RULE-WATER-TRUNK-RUPTURE",
    `Applied Expected Rule: ${waterMainResolution.ruleApplied?.id}`
  );

  // 6. TEST DETERMINISTIC ROUTING RESOLUTION (STREETLIGHT ISSUE)
  console.log("\n--- 6. Testing Deterministic Routing Engine (Streetlight Dark Patch) ---");
  const streetlightResolution = RoutingEngine.resolveRouting({
    title: "Dark stretch due to unlit streetlights on spine road",
    category: "Streetlights",
    description: "Multiple pole lights not working near Fortis junction.",
    wardZone: "Ward 14 - Sector 62",
    severity: "Medium",
  });
  assert(streetlightResolution.success, "Streetlight issue successfully resolved");
  assert(
    streetlightResolution.hierarchy.department.id === "pvvnl-power",
    `Routed to Department: ${streetlightResolution.hierarchy.department.name} (NOT Water Dept)`
  );
  assert(
    streetlightResolution.hierarchy.team.id === "team-power-lighting",
    `Routed to Streetlight Team: ${streetlightResolution.hierarchy.team.name}`
  );

  // 7. TEST CONFIGURABILITY: ADD DYNAMIC RULE
  console.log("\n--- 7. Testing Configurable Rules (Create, Prioritize, and Remove) ---");
  const testRuleId = `RULE-TEST-AI-SURGE-${Date.now()}`;
  RoutingRepository.saveRule({
    id: testRuleId,
    name: "Special Drone Inspection Surge",
    description: "Temporary operational test rule",
    enabled: true,
    priority: 99,
    conditions: {
      categories: ["Drone Survey"],
    },
    actions: {
      targetDepartmentId: "traffic-police",
      targetTeamPolicy: "SPECIFIC_TEAM",
      specificTeamId: "team-traffic-qrt",
      priorityQueue: "CRITICAL_EMERGENCY",
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const ruleCheck = RoutingRepository.getRuleById(testRuleId);
  assert(ruleCheck !== undefined, "Dynamic rule was persisted into routing configuration");

  // Verify routing picks up the new rule
  const droneResolution = RoutingEngine.resolveRouting({
    title: "Aerial inspection required",
    category: "Drone Survey",
    description: "Drone surveillance sweep needed.",
    wardZone: "Ward 14 - Sector 62",
  });
  assert(droneResolution.ruleApplied?.id === testRuleId, `Engine picked up dynamic rule: ${droneResolution.ruleApplied?.id}`);

  // Clean up test rule
  RoutingRepository.deleteRule(testRuleId);
  assert(RoutingRepository.getRuleById(testRuleId) === undefined, "Dynamic test rule was cleanly removed");

  // 8. TEST RESPONSIBILITY AUDIT TRAIL LOGGING
  console.log("\n--- 8. Testing Immutable Responsibility Audit Trail on Reassignment ---");
  const existingCases = await CivicCaseRepository.getAll();
  const testCase = existingCases[0];

  if (testCase) {
    const reassignmentResult = await RoutingEngine.reassignCase(testCase.id, {
      newDepartmentId: "pwd-roads",
      newTeamId: "team-pwd-patch",
      supervisorOverride: true,
      justification: "Administrative reallocation due to road surface impact observed by supervisor.",
      actor: {
        id: "officer-01",
        name: "Chief Supervisor Sharma",
        role: "Zonal Administrator",
        department: "Municipal Oversight",
      },
    });

    assert(reassignmentResult.success, "Case reassignment executed successfully");
    assert(reassignmentResult.audit !== undefined, "Responsibility audit record was generated");
    assert(
      reassignmentResult.audit?.previousAssignment.department !== undefined,
      `Captured Previous Dept: "${reassignmentResult.audit?.previousAssignment.department}"`
    );
    assert(
      reassignmentResult.audit?.newAssignment.department === "Public Works Department (PWD Roads)",
      `Captured New Dept: "${reassignmentResult.audit?.newAssignment.department}"`
    );
    assert(
      reassignmentResult.case?.responsibilityHistory !== undefined &&
      reassignmentResult.case.responsibilityHistory.length > 0,
      `Case persisted responsibilityHistory entries: ${reassignmentResult.case?.responsibilityHistory?.length}`
    );
  }

  console.log("\n=================================================================");
  console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log("=================================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error("Test runner crashed:", err);
  process.exit(1);
});
