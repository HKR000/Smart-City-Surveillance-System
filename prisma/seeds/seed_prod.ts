import { db, runTransaction } from "../../backend/database/db";

/**
 * Production Database Seeder
 * Seeds core reference data: Roles, Departments, Ward Zones, Categories, and Base SLA Policies.
 * Does NOT create mock cases, test users, or fictional incident data.
 */
export async function seedProduction() {
  console.log("Starting Production Reference Database Seeding...");

  runTransaction((database) => {
    // 1. Roles
    const insertRole = database.prepare(`
      INSERT OR REPLACE INTO roles (id, name, description, permissions)
      VALUES (?, ?, ?, ?)
    `);

    const roles = [
      { id: "role-admin", name: "Admin", description: "City Administrator with full oversight and configuration access", permissions: JSON.stringify(["*"]) },
      { id: "role-supervisor", name: "Supervisor", description: "Departmental Supervisor with triage and escalation authority", permissions: JSON.stringify(["cases:read", "cases:write", "cases:triage", "cases:escalate", "sla:read"]) },
      { id: "role-dispatcher", name: "Dispatcher", description: "Emergency and field operations dispatch controller", permissions: JSON.stringify(["cases:read", "cases:dispatch", "cases:reassign"]) },
      { id: "role-field-worker", name: "Field_Worker", description: "Municipal maintenance gang and field responder", permissions: JSON.stringify(["cases:read", "cases:update_status", "cases:upload_evidence", "cases:inspect"]) },
      { id: "role-operator", name: "Surveillance_Operator", description: "Integrated Command and Control Centre CCTV / IoT operator", permissions: JSON.stringify(["cases:read", "cases:create", "cctv:control", "drones:control"]) },
      { id: "role-citizen", name: "Citizen", description: "Registered resident reporting civic complaints and tracking resolutions", permissions: JSON.stringify(["cases:create_citizen", "cases:read_own"]) },
    ];

    for (const r of roles) {
      insertRole.run(r.id, r.name, r.description, r.permissions);
    }

    // 2. Departments
    const insertDept = database.prepare(`
      INSERT OR REPLACE INTO departments (id, code, name, contactEmail, contactPhone, isActive)
      VALUES (?, ?, ?, ?, ?, 1)
    `);

    const departments = [
      { id: "dept-jal-board", code: "NOIDA_JAL_BOARD", name: "Noida Jal Board", contactEmail: "jalboard@noidaauthority.in", contactPhone: "+91 120 242 5001" },
      { id: "dept-pwd", code: "PWD", name: "Public Works Department (PWD)", contactEmail: "pwd.roads@noidaauthority.in", contactPhone: "+91 120 242 5002" },
      { id: "dept-pvvnl", code: "PVVNL", name: "Power Discom (PVVNL Noida)", contactEmail: "power.control@pvvnl.org", contactPhone: "+91 120 242 5003" },
      { id: "dept-traffic", code: "TRAFFIC_POLICE", name: "Traffic Police & Emergency", contactEmail: "traffic.desk@noidapolice.up.gov.in", contactPhone: "+91 120 242 5004" },
      { id: "dept-fire", code: "FIRE_SERVICES", name: "Fire & Disaster Response Services", contactEmail: "fire.control@upfire.gov.in", contactPhone: "101" },
      { id: "dept-sanitation", code: "SANITATION", name: "Municipal Health & Sanitation Wing", contactEmail: "swachh.noida@noidaauthority.in", contactPhone: "+91 120 242 5005" },
    ];

    for (const d of departments) {
      insertDept.run(d.id, d.code, d.name, d.contactEmail, d.contactPhone);
    }

    // 3. Ward Zones
    const insertWard = database.prepare(`
      INSERT OR REPLACE INTO ward_zones (id, code, name, jurisdiction, centerLat, centerLng)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const wards = [
      { id: "ward-14", code: "WARD_14", name: "Ward 14 - Sector 62 Central", jurisdiction: "Noida Authority Zone 2", centerLat: 28.6273, centerLng: 77.3725 },
      { id: "ward-15", code: "WARD_15", name: "Ward 15 - Industrial & Institutional Belt", jurisdiction: "Noida Authority Zone 2", centerLat: 28.6215, centerLng: 77.3685 },
      { id: "ward-16", code: "WARD_16", name: "Ward 16 - Electronic City Corridor", jurisdiction: "Noida Authority Zone 2", centerLat: 28.6285, centerLng: 77.3815 },
      { id: "ward-nh24", code: "NH24_CORRIDOR", name: "NH-24 / National Highway 9 Expressway Link", jurisdiction: "NHAI & Noida Joint Jurisdiction", centerLat: 28.6335, centerLng: 77.3600 },
    ];

    for (const w of wards) {
      insertWard.run(w.id, w.code, w.name, w.jurisdiction, w.centerLat, w.centerLng);
    }

    // 4. Case Categories
    const insertCategory = database.prepare(`
      INSERT OR REPLACE INTO case_categories (id, code, name, departmentId, defaultSlaHours, isActive)
      VALUES (?, ?, ?, ?, ?, 1)
    `);

    const categories = [
      { id: "cat-water", code: "WATER_SUPPLY", name: "Water Supply & Distribution", departmentId: "dept-jal-board", defaultSlaHours: 12 },
      { id: "cat-road", code: "ROAD_INFRA", name: "Road Infrastructure & Potholes", departmentId: "dept-pwd", defaultSlaHours: 24 },
      { id: "cat-power", code: "ELECTRICAL", name: "Power Grid & Streetlighting", departmentId: "dept-pvvnl", defaultSlaHours: 8 },
      { id: "cat-emergency", code: "FIRE_SAFETY", name: "Life Safety & Emergency Response", departmentId: "dept-fire", defaultSlaHours: 4 },
      { id: "cat-sanitation", code: "SANITATION", name: "Solid Waste & Drain Desilting", departmentId: "dept-sanitation", defaultSlaHours: 24 },
      { id: "cat-traffic", code: "TRAFFIC_HAZARD", name: "Traffic Congestion & Obstructions", departmentId: "dept-traffic", defaultSlaHours: 4 },
    ];

    for (const c of categories) {
      insertCategory.run(c.id, c.code, c.name, c.departmentId, c.defaultSlaHours);
    }

    // 5. Standard SLA Policies
    const insertSla = database.prepare(`
      INSERT OR REPLACE INTO sla_policies (id, code, name, departmentId, categoryId, severity, targetResolutionHours, warningThresholdPct, atRiskThresholdPct, escalationTiersJson, isActive)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);

    const policies = [
      {
        id: "sla-water-crit",
        code: "SLA_WATER_CRIT",
        name: "Critical Water Main Rupture SLA",
        departmentId: "dept-jal-board",
        categoryId: "cat-water",
        severity: "Critical",
        targetResolutionHours: 4,
        warningThresholdPct: 60,
        atRiskThresholdPct: 80,
        escalationTiersJson: JSON.stringify([
          { tier: 1, triggerOffsetMinutes: 0, escalateToRole: "Assistant Engineer (O&M)", actionRequired: "Priority dispatch of excavation squad" },
          { tier: 2, triggerOffsetMinutes: 60, escalateToRole: "Executive Engineer (Jal)", actionRequired: "Emergency bypass activation" },
          { tier: 3, triggerOffsetMinutes: 120, escalateToRole: "Chief Executive Officer, Noida", actionRequired: "Inter-departmental disaster escalation" },
        ]),
      },
      {
        id: "sla-water-high",
        code: "SLA_WATER_HIGH",
        name: "Standard Water Pipeline Leakage SLA",
        departmentId: "dept-jal-board",
        categoryId: "cat-water",
        severity: "High",
        targetResolutionHours: 12,
        warningThresholdPct: 70,
        atRiskThresholdPct: 85,
        escalationTiersJson: JSON.stringify([
          { tier: 1, triggerOffsetMinutes: 0, escalateToRole: "Junior Engineer", actionRequired: "Valve pressure check" },
          { tier: 2, triggerOffsetMinutes: 120, escalateToRole: "Assistant Engineer", actionRequired: "Overdue alert notice" },
        ]),
      },
      {
        id: "sla-road-high",
        code: "SLA_ROAD_HIGH",
        name: "Major Pothole & Road Caving SLA",
        departmentId: "dept-pwd",
        categoryId: "cat-road",
        severity: "High",
        targetResolutionHours: 24,
        warningThresholdPct: 70,
        atRiskThresholdPct: 85,
        escalationTiersJson: JSON.stringify([
          { tier: 1, triggerOffsetMinutes: 0, escalateToRole: "PWD Assistant Engineer", actionRequired: "Barricading and cold-mix patching" },
          { tier: 2, triggerOffsetMinutes: 240, escalateToRole: "Executive Engineer (Civil)", actionRequired: "Contractor penalty initiation" },
        ]),
      },
      {
        id: "sla-power-crit",
        code: "SLA_POWER_CRIT",
        name: "Substation Trip & 11kV Fault SLA",
        departmentId: "dept-pvvnl",
        categoryId: "cat-power",
        severity: "Critical",
        targetResolutionHours: 4,
        warningThresholdPct: 60,
        atRiskThresholdPct: 80,
        escalationTiersJson: JSON.stringify([
          { tier: 1, triggerOffsetMinutes: 0, escalateToRole: "Substation Incharge", actionRequired: "Fault locator unit deployment" },
          { tier: 2, triggerOffsetMinutes: 60, escalateToRole: "Superintending Engineer", actionRequired: "Load rerouting across alternate feeders" },
        ]),
      },
      {
        id: "sla-emergency-crit",
        code: "SLA_EMERGENCY_CRIT",
        name: "Life Safety Emergency SLA",
        departmentId: "dept-fire",
        categoryId: "cat-emergency",
        severity: "Critical",
        targetResolutionHours: 2,
        warningThresholdPct: 50,
        atRiskThresholdPct: 75,
        escalationTiersJson: JSON.stringify([
          { tier: 1, triggerOffsetMinutes: 0, escalateToRole: "Chief Fire Officer", actionRequired: "Multi-station tender mobilization" },
          { tier: 2, triggerOffsetMinutes: 30, escalateToRole: "District Magistrate", actionRequired: "Civil defense mobilization" },
        ]),
      },
    ];

    for (const p of policies) {
      insertSla.run(p.id, p.code, p.name, p.departmentId, p.categoryId, p.severity, p.targetResolutionHours, p.warningThresholdPct, p.atRiskThresholdPct, p.escalationTiersJson);
    }
  });

  console.log("✓ Production Reference Data seeded successfully.");
}

// Auto-run when executed directly
if (import.meta.url.endsWith(process.argv[1]?.replace(/\\/g, "/") || "")) {
  seedProduction().catch(console.error);
}
