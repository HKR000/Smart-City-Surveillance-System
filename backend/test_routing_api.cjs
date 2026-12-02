async function testRoutingAPI() {
  console.log("=== STARTING RESPONSIBILITY & ROUTING ENGINE INTEGRATION TEST ===");
  const BASE_URL = "http://localhost:3000";

  // Helper fetch
  const get = async (path) => {
    const res = await fetch(`${BASE_URL}${path}`);
    return { status: res.status, data: await res.json() };
  };

  const post = async (path, body) => {
    const res = await fetch(`${BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    return { status: res.status, data: await res.json() };
  };

  let passed = 0;
  let failed = 0;

  const assert = (condition, name, details) => {
    if (condition) {
      console.log(`[PASS] ${name}`);
      passed++;
    } else {
      console.error(`[FAIL] ${name}:`, details);
      failed++;
    }
  };

  try {
    // 1. Hierarchy verification
    const hierRes = await get("/api/routing/hierarchy");
    assert(hierRes.status === 200, "Hierarchy endpoint reachable", hierRes.status);
    assert(hierRes.data.departments && hierRes.data.departments.length >= 6, "Departments loaded (6 municipal depts)", hierRes.data.departments?.length);
    assert(hierRes.data.teams && hierRes.data.teams.length >= 9, "Teams loaded (9 municipal teams)", hierRes.data.teams?.length);
    assert(hierRes.data.workers && hierRes.data.workers.length >= 9, "Workers loaded (9 field officers)", hierRes.data.workers?.length);

    // 2. Rules verification
    const rulesRes = await get("/api/routing/rules");
    assert(rulesRes.status === 200 && rulesRes.data.length >= 10, "Rules loaded (10 priority rules)", rulesRes.data?.length);

    // 3. Forbidden Pairings
    const pairingsRes = await get("/api/routing/forbidden-pairings");
    assert(pairingsRes.status === 200 && pairingsRes.data.length >= 8, "Forbidden pairings loaded (8 municipal barriers)", pairingsRes.data?.length);

    // 4. Deterministic Simulation: Streetlight in Ward 15
    const sim1 = await post("/api/routing/simulate", {
      category: "STREETLIGHT",
      wardId: "WARD-15",
      severity: "CRITICAL",
      source: "TEST_SUITE"
    });
    assert(sim1.status === 200, "Simulate endpoint reachable", sim1.status);
    assert(sim1.data.resolution?.departmentId === "DEPT-ELEC", "Streetlight routed to Electrical Dept", sim1.data.resolution?.departmentId);
    assert(sim1.data.resolution?.teamId === "TEAM-ELEC-NORTH", "Streetlight routed to North Electrical Team", sim1.data.resolution?.teamId);
    assert(sim1.data.resolution?.workerId === "WRK-ELEC-01", "Streetlight routed to Field Officer Rajesh Kumar", sim1.data.resolution?.workerId);

    // 5. Hard Barrier: Streetlight -> Water Department (Jal Board)
    const sim2 = await post("/api/routing/simulate", {
      category: "STREETLIGHT",
      wardId: "WARD-15",
      severity: "LOW",
      proposedDepartmentId: "DEPT-WATER",
      proposedTeamId: "TEAM-WATER-DRAIN"
    });
    assert(sim2.data.validation?.allowed === false, "Barrier blocks Streetlight -> Water Department", sim2.data.validation);
    assert(sim2.data.validation?.barrierViolated === "INCOMPATIBLE_DEPARTMENT_CATEGORY", "Correct barrier code INCOMPATIBLE_DEPARTMENT_CATEGORY", sim2.data.validation?.barrierViolated);

    // 6. Hard Barrier: Ward 15 Case -> Ward 14 Only Team
    const sim3 = await post("/api/routing/simulate", {
      category: "POTHOLE",
      wardId: "WARD-15",
      severity: "MEDIUM",
      proposedDepartmentId: "DEPT-CIVIL",
      proposedTeamId: "TEAM-ROADS-EXPRESS" // only serves WARD-14 and WARD-16
    });
    assert(sim3.data.validation?.allowed === false, "Barrier blocks Out-of-Jurisdiction Assignment", sim3.data.validation);
    assert(sim3.data.validation?.barrierViolated === "OUT_OF_JURISDICTION", "Correct barrier code OUT_OF_JURISDICTION", sim3.data.validation?.barrierViolated);

    // 7. Hard Barrier: Emergency Case -> Low Priority Maintenance Queue
    const sim4 = await post("/api/routing/simulate", {
      category: "FIRE",
      wardId: "WARD-15",
      severity: "CRITICAL",
      isEmergency: true,
      proposedDepartmentId: "DEPT-FIRE",
      proposedTeamId: "TEAM-FIRE-HAZMAT",
      queueType: "SCHEDULED_MAINTENANCE"
    });
    assert(sim4.data.validation?.allowed === false, "Barrier blocks Emergency in Scheduled Maintenance queue", sim4.data.validation);
    assert(sim4.data.validation?.barrierViolated === "EMERGENCY_QUEUE_VIOLATION", "Correct barrier code EMERGENCY_QUEUE_VIOLATION", sim4.data.validation?.barrierViolated);

    // 8. Create Case via CivicCaseService & verify deterministic routing engine auto-resolution
    const createRes = await post("/api/cases", {
      title: "Broken Streetlight Mast near Sector 62 Park",
      description: "Pole is leaning and luminaire is flickering intermittently.",
      category: "STREETLIGHT",
      severity: "High",
      urgency: "HIGH",
      wardZone: "Ward 15 / Zone 3",
      location: { lat: 28.628, lng: 77.3649, address: "Sector 62, Noida" },
      provenance: "FIELD_REPORT",
      reporter: { name: "Inspector Verma", role: "Field Officer" }
    });
    assert(createRes.status === 201, "Case created via CivicCaseService", createRes.status);
    const createdCase = createRes.data;
    assert(createdCase.assignedTeam === "TEAM-ELEC-NORTH", "Case assignedTeam set to TEAM-ELEC-NORTH by RoutingEngine", createdCase.assignedTeam);
    assert(createdCase.responsibilityHistory && createdCase.responsibilityHistory.length >= 1, "Initial Responsibility Audit Record attached", createdCase.responsibilityHistory?.length);
    assert(createdCase.currentRoutingResolution?.matchedRuleId === "RULE-STREETLIGHT-DEF", "Routing resolution recorded rule RULE-STREETLIGHT-DEF", createdCase.currentRoutingResolution?.matchedRuleId);

    // 9. Reassignment endpoint: attempt illegal reassignment on this case
    const illegalReassign = await post(`/api/routing/reassign/${createdCase.id}`, {
      toDepartmentId: "DEPT-WATER",
      toTeamId: "TEAM-WATER-DRAIN",
      actorName: "Test Supervisor",
      actorRole: "admin",
      reason: "Attempting to send streetlight to water department"
    });
    assert(illegalReassign.status === 422, "Reassign endpoint rejected illegal assignment with 422", illegalReassign.status);
    assert(illegalReassign.data.validation?.allowed === false, "Validation details explain barrier rejection", illegalReassign.data.validation?.reason);

    // 10. Reassignment endpoint: legal reassignment within electrical or to emergency
    const legalReassign = await post(`/api/routing/reassign/${createdCase.id}`, {
      toDepartmentId: "DEPT-ELEC",
      toTeamId: "TEAM-ELEC-NORTH",
      toWorkerId: "WRK-ELEC-01",
      actorName: "Chief Electrical Officer",
      actorRole: "Municipal Commissioner",
      reason: "Prioritizing sector 62 commercial corridor lighting"
    });
    assert(legalReassign.status === 200, "Legal reassignment succeeded", legalReassign.status);
    assert(legalReassign.data.case?.responsibilityHistory?.length >= 2, "Responsibility audit history grew to 2 entries", legalReassign.data.case?.responsibilityHistory?.length);

    // 11. Audit Ledger endpoint
    const auditRes = await get("/api/routing/audit");
    assert(auditRes.status === 200 && auditRes.data.length >= 1, "Audit ledger logs all reassignments", auditRes.data?.length);

    console.log(`\n========================================`);
    console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) process.exit(1);
    process.exit(0);
  } catch (err) {
    console.error("Test execution encountered an error:", err);
    process.exit(1);
  }
}

testRoutingAPI();
