import { CivicCaseService } from "./services/CivicCaseService";
import { CivicCaseRepository } from "./services/CivicCaseRepository";

async function runVerification() {
  console.log("=================================================");
  console.log("  CIVIC CASE OPERATING ENGINE VERIFICATION SUITE");
  console.log("=================================================");

  // 1. Check initial repository population
  const initialCases = await CivicCaseRepository.getAll();
  console.log(`\n[TEST 1] Repository Seed Check: Loaded ${initialCases.length} persistent cases.`);
  if (initialCases.length === 0) {
    throw new Error("Repository has 0 cases; seed failed.");
  }
  console.log("✓ Pass: Repository seeded with realistic Noida Sector 62 / NH-24 cases.");

  // 2. Create a new case
  console.log("\n[TEST 2] Creating a new structured Civic Case...");
  const newCase = await CivicCaseService.createCase({
    title: "High-Pressure Water Main Burst & Local Flooding",
    type: "Water",
    subcategory: "Water Pipeline Burst",
    description: "600mm distribution line ruptured near Sector 62 C-Block transformer station. Water inundating service lane.",
    location: { lat: 28.6288, lng: 77.3695 },
    ward: "Ward 14 (Sector 62)",
    zone: "Noida Zone 2",
    severity: "Critical",
    urgency: "Immediate",
    department: "Noida Jal Board",
    reportingSource: "Citizen SOS",
    reporter: {
      name: "Rohit Sharma",
      phone: "+91-98112-XXXXX",
      role: "Citizen",
    },
    provenance: "LIVE",
    confidence: 96,
  });

  console.log(`✓ Case Created: ${newCase.id} | Status: ${newCase.status} | Provenance: ${newCase.provenance}`);
  console.log(`  SLA Target: ${newCase.sla?.deadline} (Estimated ${newCase.sla?.targetResolutionHours} hours for ${newCase.severity} severity)`);
  console.log(`  Audit Trail Entries: ${newCase.auditHistory.length}`);

  if (newCase.status !== "REPORTED") {
    throw new Error(`Expected initial status REPORTED, got ${newCase.status}`);
  }
  if (newCase.auditHistory.length < 1) {
    throw new Error("Audit history must contain at least 1 entry for case creation");
  }

  // 3. Test illegal transition (jumping directly to CLOSED)
  console.log("\n[TEST 3] Testing State Machine Integrity: Attempting illegal transition (REPORTED -> CLOSED)...");
  try {
    await CivicCaseService.transitionCase({
      caseId: newCase.id,
      targetStatus: "CLOSED",
      userId: "operator_01",
      userRole: "Surveillance Operator",
      reason: "Attempting illegal premature closure without triage and resolution.",
    });
    throw new Error("FAIL_SHOULD_HAVE_THROWN");
  } catch (err: any) {
    if (err.message === "FAIL_SHOULD_HAVE_THROWN") {
      throw new Error("FAIL: Illegal transition succeeded when it should have been blocked!");
    }
    console.log(`✓ Pass: State machine successfully rejected illegal transition: "${err.message}"`);
  }

  // 4. Step-by-step lawful state transitions
  console.log("\n[TEST 4] Executing lawful 13-stage lifecycle transitions...");

  // REPORTED -> RECEIVED
  let updated = await CivicCaseService.transitionCase({
    caseId: newCase.id,
    targetStatus: "RECEIVED",
    userId: "operator_01",
    userRole: "Surveillance Operator",
    reason: "Central dispatch system acknowledged citizen telemetry and registered ticket.",
  });
  console.log(`  -> Transitioned to ${updated.status}`);

  // RECEIVED -> VALIDATING
  updated = await CivicCaseService.transitionCase({
    caseId: newCase.id,
    targetStatus: "VALIDATING",
    userId: "operator_01",
    userRole: "Surveillance Operator",
    reason: "Cross-referencing telemetry with CCTV-4 camera feed and sensor flow-meters.",
  });
  console.log(`  -> Transitioned to ${updated.status}`);

  // VALIDATING -> VALIDATED
  updated = await CivicCaseService.transitionCase({
    caseId: newCase.id,
    targetStatus: "VALIDATED",
    userId: "operator_01",
    userRole: "Surveillance Operator",
    reason: "CCTV confirms high-velocity water jet and roadway flooding. Sensor SENS-WATER-04 confirms pressure drop.",
  });
  console.log(`  -> Transitioned to ${updated.status}`);

  // VALIDATED -> TRIAGED
  updated = await CivicCaseService.transitionCase({
    caseId: newCase.id,
    targetStatus: "TRIAGED",
    userId: "operator_01",
    userRole: "Surveillance Operator",
    reason: "Categorized as critical municipal utility emergency. Notified Jal Board rapid response wing.",
  });
  console.log(`  -> Transitioned to ${updated.status}`);

  // TRIAGED -> ASSIGNED
  updated = await CivicCaseService.transitionCase({
    caseId: newCase.id,
    targetStatus: "ASSIGNED",
    userId: "admin_supervisor",
    userRole: "Admin",
    reason: "Assigned to Noida Jal Board Rapid Repair Unit #3 under Superintending Engineer Verma.",
    assignedAuthority: "Noida Jal Board - Division 4",
    assignedTeam: "Rapid Excavation & Pipeline Team C",
  });
  console.log(`  -> Transitioned to ${updated.status} (Authority: ${updated.assignedAuthority})`);

  // ASSIGNED -> ACKNOWLEDGED
  updated = await CivicCaseService.transitionCase({
    caseId: newCase.id,
    targetStatus: "ACKNOWLEDGED",
    userId: "field_eng_verma",
    userRole: "Field_Worker",
    reason: "Field crew accepted dispatch order on mobile terminal. Mobilizing JCB and isolation valves.",
  });
  console.log(`  -> Transitioned to ${updated.status}`);

  // ACKNOWLEDGED -> IN_PROGRESS
  updated = await CivicCaseService.transitionCase({
    caseId: newCase.id,
    targetStatus: "IN_PROGRESS",
    userId: "field_eng_verma",
    userRole: "Field_Worker",
    reason: "Field crew on site. Primary sector isolation valve closed. Dewatering pumps active.",
  });
  console.log(`  -> Transitioned to ${updated.status}`);

  // Add Comment & Citizen Communication
  console.log("\n[TEST 5] Adding communication and field notes...");
  const commented = await CivicCaseService.addComment(
    newCase.id,
    "Repaired fractured 600mm collar, replaced gaskets, restored hydrostatic pressure to 4.2 bar. Roadway cleared.",
    "field_eng_verma",
    "Field_Worker",
    false
  );
  console.log(`✓ Pass: Added comment. Total comments on case: ${commented?.comments?.length}`);

  // IN_PROGRESS -> RESOLVED
  updated = await CivicCaseService.transitionCase({
    caseId: newCase.id,
    targetStatus: "RESOLVED",
    userId: "field_eng_verma",
    userRole: "Field_Worker",
    reason: "Excavation backfilled, pipeline pressurized without leaks, asphalt temporary patch laid.",
    resolutionSummary: "600mm line clamped and tested. Water supply normalized for Sectors 62 & 63.",
  });
  console.log(`  -> Transitioned to ${updated.status}`);

  // 5. Citizen Verification Loop
  console.log("\n[TEST 6] Testing Citizen Resolution Verification Loop...");
  const verified = await CivicCaseService.verifyResolution(
    newCase.id,
    true,
    5,
    "Citizen verified water supply restored and road surface safe for two-wheelers.",
    "Rohit Sharma (Citizen)"
  );
  console.log(`✓ Pass: Citizen verified resolution. New Status: ${verified.status} | Feedback: "${verified.verification?.verificationNotes}"`);

  // 6. Final Administrative Closure
  console.log("\n[TEST 7] Administrative Audit Closure (VERIFIED -> CLOSED)...");
  const closed = await CivicCaseService.transitionCase({
    caseId: newCase.id,
    targetStatus: "CLOSED",
    userId: "superadmin_sharma",
    userRole: "Admin",
    reason: "Quality audit signed off by Executive Engineer. Case files and CCTV footage archived.",
  });
  console.log(`✓ Pass: Case officially CLOSED. Final Status: ${closed.status}`);

  // 7. Inspect complete Audit Ledger
  console.log("\n[TEST 8] Audit History Ledger Verification:");
  console.log(`Total immutable audit events recorded: ${closed.auditHistory.length}`);
  closed.auditHistory.forEach((evt, idx) => {
    console.log(`  [${idx + 1}] ${evt.timestamp.slice(11, 19)} | ${evt.action.padEnd(22)} | By: ${evt.actor?.name || "System"} (${evt.actor?.role}) | Justification: ${evt.justification}`);
  });

  if (closed.auditHistory.length < 10) {
    throw new Error("Audit history missing intermediate event logs!");
  }

  // 8. Summary statistics
  console.log("\n[TEST 9] Aggregated KPI Summary:");
  const summary = await CivicCaseService.getSummaryStats();
  console.log(JSON.stringify(summary, null, 2));

  console.log("\n=================================================");
  console.log("  ALL VERIFICATION TESTS PASSED SUCCESSFULLY!    ");
  console.log("=================================================\n");
}

runVerification().catch((err) => {
  console.error("\n❌ VERIFICATION TEST FAILED:", err);
  process.exit(1);
});
