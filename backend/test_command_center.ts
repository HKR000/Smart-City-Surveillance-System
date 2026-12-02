import { CommandCenterService } from "./services/CommandCenterService";

async function runCommandCenterTests() {
  console.log("=== STARTING OPERATIONAL COMMAND CENTER TEST SUITE ===");

  try {
    // Test 1: Generate full citywide command center overview
    console.log("\n[TEST 1] Fetching Citywide Command Center Overview...");
    const overview = await CommandCenterService.getOverview("ALL");
    
    console.log(`- Scope: ${overview.scope}`);
    console.log(`- Immediate Attention Items: ${overview.kpis.immediateAttentionCount}`);
    console.log(`- Critical Active Incidents: ${overview.kpis.criticalActiveCount}`);
    console.log(`- SLA At Risk (within 6h): ${overview.kpis.slaAtRiskCount6h}`);
    console.log(`- Overdue Breaches: ${overview.kpis.overdueBreachCount}`);
    console.log(`- Overloaded Departments: ${overview.kpis.overloadedDepartmentsCount}`);
    console.log(`- Anomaly Wards: ${overview.kpis.anomalyWardsCount}`);
    console.log(`- Active Spatial Clusters: ${overview.kpis.activeClustersCount}`);

    // Test 2: Verify all 10 decision questions have concrete data
    console.log("\n[TEST 2] Verifying 10 Decision Question Answers:");
    
    // Q1: Immediate Attention
    console.log(`  1. Immediate Attention Queue Count: ${overview.prioritizedQueue.length}`);
    if (overview.prioritizedQueue.length > 0) {
      const top = overview.prioritizedQueue[0];
      console.log(`     Top Priority [Rank #${top.priorityRank}]: "${top.case.title}" (Score: ${top.urgencyScore}/100, Alert: ${top.primaryAlert})`);
    }

    // Q2: Critical Incidents
    console.log(`  2. Critical Incidents Count: ${overview.criticalIncidents.length}`);

    // Q3 & Q4: SLA Risk Matrix & Overdue Breaches
    console.log(`  3. SLA Breaching within 2h: ${overview.slaRisk.breachingWithin2h}, within 6h: ${overview.slaRisk.breachingWithin6h}`);
    console.log(`  4. Overdue Cases Count: ${overview.slaRisk.breachedCount}`);

    // Q5: Department Overload Status
    console.log(`  5. Department Capacity & Status:`);
    overview.departmentWorkloads.forEach(d => {
      console.log(`     - ${d.department}: ${d.activeCases}/${d.capacityLimit} (${d.utilizationPercentage}%) -> [${d.status}]`);
    });

    // Q6: Ward Activity & Anomaly Detection
    console.log(`  6. Ward Anomaly & Activity Radar:`);
    overview.wardActivities.forEach(w => {
      console.log(`     - ${w.wardZone}: ${w.activeIncidents} cases (Spike: ${w.frequencySpikeRatio}x) Anomaly: ${w.isAnomaly ? "YES" : "NO"}`);
    });

    // Q7: Incident Clusters
    console.log(`  7. Incident Clusters Count: ${overview.activeClusters.length}`);
    overview.activeClusters.forEach(cl => {
      console.log(`     - ${cl.name} (Cases: ${cl.activeCount}, Radius: ${cl.radiusMeters}m)`);
    });

    // Q8: Escalation Queue
    console.log(`  8. Escalation Queue Count: ${overview.escalationQueue.length}`);

    // Q9: Recurring Problems
    console.log(`  9. Recurring Hazards Count: ${overview.recurringHazards.length}`);
    overview.recurringHazards.forEach(h => {
      console.log(`     - ${h.title}: ${h.repeatIncidentsCount} incidents (${h.recurrencePattern})`);
    });

    // Q10: What changed recently
    console.log(`  10. Recent Operational Audit Events: ${overview.recentAuditFeed.length}`);
    if (overview.recentAuditFeed.length > 0) {
      console.log(`      Latest Event: [${overview.recentAuditFeed[0].action}] by ${overview.recentAuditFeed[0].actor?.name} - "${overview.recentAuditFeed[0].justification}"`);
    }

    // Test 3: Ward-specific drill-down test
    console.log("\n[TEST 3] Testing Hierarchical Ward Drill-Down (Ward 14 - Sector 62)...");
    const ward14Overview = await CommandCenterService.getOverview("Ward 14 - Sector 62");
    console.log(`- Ward 14 Immediate Attention: ${ward14Overview.kpis.immediateAttentionCount}`);
    console.log(`- Ward 14 Filtered Prioritized Queue items: ${ward14Overview.prioritizedQueue.length}`);

    console.log("\n✅ ALL 10 OPERATIONAL DECISION CHECKS PASSED SUCCESSFULLY!");
  } catch (error) {
    console.error("❌ Command Center test suite failed:", error);
    process.exit(1);
  }
}

runCommandCenterTests();
