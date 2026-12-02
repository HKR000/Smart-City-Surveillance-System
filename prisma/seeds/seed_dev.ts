import bcrypt from "bcryptjs";
import { db, runTransaction } from "../../backend/database/db";
import { seedProduction } from "./seed_prod";

export async function seedDevelopment() {
  console.log("Starting Development Relational Database Seeding...");

  // 1. Seed base production reference models first
  await seedProduction();

  runTransaction((database) => {
    // 2. Development Users
    const passwordHash = bcrypt.hashSync("admin123", 10);
    const insertUser = database.prepare(`
      INSERT OR REPLACE INTO users (id, username, email, phone, passwordHash, roleId, departmentId, isActive)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `);

    const devUsers = [
      { id: "user-admin", username: "admin", email: "admin@metropolis.noida.gov.in", phone: "+91 98112 00001", roleId: "role-admin", departmentId: "dept-jal-board" },
      { id: "user-operator", username: "operator1", email: "surveillance.op1@noidapolice.up.gov.in", phone: "+91 98112 00002", roleId: "role-operator", departmentId: "dept-traffic" },
      { id: "user-supervisor", username: "supervisor1", email: "sanjay.varma@noidajalboard.in", phone: "+91 98112 00003", roleId: "role-supervisor", departmentId: "dept-jal-board" },
      { id: "user-field1", username: "field1", email: "field.alpha@pwd.noida.in", phone: "+91 98112 00004", roleId: "role-field-worker", departmentId: "dept-pwd" },
      { id: "user-field2", username: "field2", email: "electrical.gang2@pvvnl.org", phone: "+91 98112 00005", roleId: "role-field-worker", departmentId: "dept-pvvnl" },
      { id: "user-dispatcher", username: "dispatcher1", email: "eoc.dispatch@noidaauthority.in", phone: "+91 98112 00006", roleId: "role-dispatcher", departmentId: "dept-fire" },
      { id: "user-citizen", username: "citizen1", email: "ramesh.gupta@gmail.com", phone: "+91 98112 00007", roleId: "role-citizen", departmentId: null },
    ];

    for (const u of devUsers) {
      insertUser.run(u.id, u.username, u.email, u.phone, passwordHash, u.roleId, u.departmentId);
    }

    // 3. Citizens
    const insertCitizen = database.prepare(`
      INSERT OR REPLACE INTO citizens (id, name, phone, email, address, wardZoneId, isVerified)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `);

    const citizens = [
      { id: "cit-1", name: "Ramesh Gupta", phone: "+91 98112 34567", email: "ramesh.g@noidaresidents.org", address: "Flat 402, Block C, Sector 62", wardZoneId: "ward-14" },
      { id: "cit-2", name: "Sunita Sharma", phone: "+91 98113 45678", email: "sunita.sharma@noida.in", address: "Plot 12, Electronic City Phase 1", wardZoneId: "ward-16" },
      { id: "cit-3", name: "Vikram Malhotra", phone: "+91 98114 56789", email: "vikram.m@techcorp.in", address: "Tower B, Logix Cyber Park, Sec-62", wardZoneId: "ward-15" },
      { id: "cit-4", name: "Rajesh Kumar", phone: "+91 98115 67890", email: "rajesh.k@noidamail.com", address: "Near Model Town Underpass, NH-24", wardZoneId: "ward-nh24" },
    ];

    for (const c of citizens) {
      insertCitizen.run(c.id, c.name, c.phone, c.email, c.address, c.wardZoneId);
    }

    // 4. Prepared Statements for Cases & Sub-tables
    const insertCase = database.prepare(`
      INSERT OR REPLACE INTO cases (
        id, caseNumber, title, description, categoryId, subcategory, severity, urgency, status,
        priorityScore, departmentId, wardZoneId, citizenId, reporterName, reporterPhone, reporterRole,
        reportingSource, slaDeadline, isBreached, resolvedAt, verifiedAt, closedAt, imageUrl,
        confidenceScore, sopReference, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertLocation = database.prepare(`
      INSERT OR REPLACE INTO case_locations (id, caseId, lat, lng, address, landmark, wardZoneId)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const insertHistory = database.prepare(`
      INSERT OR REPLACE INTO case_status_history (id, caseId, fromStatus, toStatus, changedById, changedByName, changedByRole, reason, metadata, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertAssignment = database.prepare(`
      INSERT OR REPLACE INTO case_assignments (id, caseId, assignedTeam, assignedOfficerId, assignedOfficerName, assignedById, assignedAt, unassignedAt, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertEvidence = database.prepare(`
      INSERT OR REPLACE INTO case_evidence (id, caseId, mediaType, url, caption, hash, uploadedById, uploaderName, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertComment = database.prepare(`
      INSERT OR REPLACE INTO case_comments (id, caseId, authorId, authorName, authorRole, isInternal, text, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertNotification = database.prepare(`
      INSERT OR REPLACE INTO notifications (id, recipientId, recipientRole, title, message, type, caseId, isRead, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertAudit = database.prepare(`
      INSERT OR REPLACE INTO audit_events (id, entityType, entityId, action, actorId, actorName, actorRole, detailsJson, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Helper timestamp offsets
    const now = Date.now();
    const hours = (h: number) => new Date(now + h * 3600 * 1000).toISOString();
    const pastHours = (h: number) => new Date(now - h * 3600 * 1000).toISOString();

    // No mock cases seeded - clean start (0 cases). All cases must originate from authenticated citizens.
    const devCases: any[] = [];
    const legacyDevCases = [
      {
        id: "case-0101",
        caseNumber: "CASE-2026-0101",
        title: "Major Water Pipeline Rupture Flooding Sector 62 Spine Road",
        description: "400mm feeder pipe ruptured near C-Block junction. Potable water pooling up to 0.3m across two lanes, severely impacting traffic and supply to local commercial blocks.",
        categoryId: "cat-water",
        subcategory: "WaterLeakage",
        severity: "Critical",
        urgency: "Immediate",
        status: "IN_PROGRESS",
        priorityScore: 92,
        departmentId: "dept-jal-board",
        wardZoneId: "ward-14",
        citizenId: "cit-1",
        reporterName: "Ramesh Gupta",
        reporterPhone: "+91 98112 34567",
        reporterRole: "Citizen",
        reportingSource: "Citizen SOS",
        slaDeadline: hours(1.5),
        isBreached: 0,
        imageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&w=800&q=80",
        confidenceScore: 98,
        sopReference: "SOP-WATER-RUPTURE-01: Isolate upstream sluice valve within 30 min",
        createdAt: pastHours(2.5),
        updatedAt: pastHours(0.5),
        location: { lat: 28.6273, lng: 77.3725, address: "Sector 62 Spine Road, Opposite C-Block Market", landmark: "Near Electronic City Metro Station Exit 2" },
        assignedTeam: "Rapid Valve Isolation Crew Alpha",
        assignedOfficerId: "user-field1",
        assignedOfficerName: "Executive Engineer Sanjay Varma",
        evidence: [
          { mediaType: "photo", url: "https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&w=800&q=80", caption: "Geyser spray from fractured collar", hash: "sha256-a1b2c3" },
        ],
        comments: [
          { authorName: "Sanjay Varma", authorRole: "Supervisor", isInternal: 1, text: "Telemetry confirms pressure drop in Sector 62 Reservoir. Excavation team dispatched." },
          { authorName: "Ramesh Gupta", authorRole: "Citizen", isInternal: 0, text: "Water is entering the basement parking ramp. Please hurry!" },
        ],
      },
      {
        id: "case-0102",
        caseNumber: "CASE-2026-0102",
        title: "Deep Crater-Type Pothole on NH-24 Expressway Link",
        description: "Severe road surface collapse measuring 1.2m diameter and 18cm depth on high-speed lane of NH-24 connector towards Delhi. Two vehicles experienced rim damage.",
        categoryId: "cat-road",
        subcategory: "PotholeDamage",
        severity: "High",
        urgency: "High",
        status: "ASSIGNED",
        priorityScore: 78,
        departmentId: "dept-pwd",
        wardZoneId: "ward-nh24",
        citizenId: "cit-4",
        reporterName: "Highway Traffic Patrol Unit 4",
        reporterPhone: "+91 98115 67890",
        reporterRole: "Operator",
        reportingSource: "CCTV",
        slaDeadline: hours(18),
        isBreached: 0,
        imageUrl: "https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=800&q=80",
        confidenceScore: 94,
        sopReference: "SOP-ROAD-EMERGENCY: Deploy high-reflectivity cones within 15 mins",
        createdAt: pastHours(6),
        updatedAt: pastHours(2),
        location: { lat: 28.6325, lng: 77.3615, address: "NH-24 Westbound Link, 400m before Sector 62 Exit", landmark: "Under Model Town Flyover" },
        assignedTeam: "PWD Road Maintenance Wing Noida",
        assignedOfficerId: "user-field1",
        assignedOfficerName: "Assistant Engineer Rajesh Tyagi",
        evidence: [
          { mediaType: "photo", url: "https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=800&q=80", caption: "Asphalt crater with exposed gravel sub-base", hash: "sha256-d4e5f6" },
        ],
        comments: [
          { authorName: "Rajesh Tyagi", authorRole: "Field_Worker", isInternal: 1, text: "Safety cones placed. Cold-mix asphalt truck en route from Sector 12 depot." },
        ],
      },
      {
        id: "case-0103",
        caseNumber: "CASE-2026-0103",
        title: "11kV Substation Transformer Overheating with Localized Grid Trip",
        description: "Thermal anomaly detected in Sector 62 Primary Substation transformer 3. Operating temperature reached 98°C causing feeder breaker lockout. Industrial blocks C & D on backup supply.",
        categoryId: "cat-power",
        subcategory: "TransformerFault",
        severity: "Critical",
        urgency: "Immediate",
        status: "ESCALATED",
        priorityScore: 96,
        departmentId: "dept-pvvnl",
        wardZoneId: "ward-15",
        citizenId: "cit-3",
        reporterName: "SCADA Autonomous Telemetry",
        reporterPhone: null,
        reporterRole: "IoT_Sensor",
        reportingSource: "IoT Sensor",
        slaDeadline: pastHours(1),
        isBreached: 1,
        imageUrl: "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=800&q=80",
        confidenceScore: 99,
        sopReference: "SOP-DISCOM-11KV: Reroute load via Alternate Feeder 4",
        createdAt: pastHours(5),
        updatedAt: pastHours(0.2),
        location: { lat: 28.6215, lng: 77.3695, address: "Substation 4, C-Block Industrial Estate, Sector 62", landmark: "Opposite Kailash Hospital Substation" },
        assignedTeam: "Substation Maintenance Gang 2",
        assignedOfficerId: "user-field2",
        assignedOfficerName: "Chief Grid Engineer Amit Saxena",
        evidence: [
          { mediaType: "photo", url: "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=800&q=80", caption: "Infrared thermal imaging showing hotspot at bushing terminal", hash: "sha256-g7h8i9" },
        ],
        comments: [
          { authorName: "Amit Saxena", authorRole: "Supervisor", isInternal: 1, text: "SLA breached by 60 mins due to specialized radiator coil replacement. Secondary feeder taking load." },
        ],
      },
      {
        id: "case-0104",
        caseNumber: "CASE-2026-0104",
        title: "Hazardous Chemical/Gas Odor Near Sector 62 Industrial Cluster",
        description: "Pungent sulfur-mercaptan odor detected by residents and workers across 500m radius. IoT volatile organic compound (VOC) sensor readings spiked 300% above safety baseline.",
        categoryId: "cat-emergency",
        subcategory: "ChemicalOdor",
        severity: "Critical",
        urgency: "Immediate",
        status: "TRIAGED",
        priorityScore: 90,
        departmentId: "dept-fire",
        wardZoneId: "ward-15",
        citizenId: "cit-3",
        reporterName: "Vikram Malhotra",
        reporterPhone: "+91 98114 56789",
        reporterRole: "Citizen",
        reportingSource: "Citizen SOS",
        slaDeadline: hours(1),
        isBreached: 0,
        imageUrl: "https://images.unsplash.com/photo-1527482797697-8795b05a13fe?auto=format&fit=crop&w=800&q=80",
        confidenceScore: 91,
        sopReference: "SOP-HAZMAT-02: Deploy Hazmat Tender and establish 300m perimeter",
        createdAt: pastHours(1),
        updatedAt: pastHours(0.3),
        location: { lat: 28.6235, lng: 77.3820, address: "Plot B-14, Industrial Area Sector 62", landmark: "Near Fortis Ambulance Parking" },
        assignedTeam: "Fire Tender 1 & Highway Recovery Crane",
        assignedOfficerId: "user-dispatcher",
        assignedOfficerName: "Station Officer K.P. Singh",
        evidence: [],
        comments: [
          { authorName: "operator1", authorRole: "Surveillance_Operator", isInternal: 1, text: "Wind direction North-West at 8 km/h. Advised evacuation of ground floor workshops." },
        ],
      },
      {
        id: "case-0105",
        caseNumber: "CASE-2026-0105",
        title: "Sewage Manhole Overflow Inundating Pedestrian Pathway",
        description: "Choked municipal trunk sewer overflowing gray-water over 120m stretch of sidewalk outside Electronic City Metro. Severe pedestrian nuisance and health hazard.",
        categoryId: "cat-sanitation",
        subcategory: "SewageOverflow",
        severity: "Medium",
        urgency: "Normal",
        status: "VALIDATED",
        priorityScore: 65,
        departmentId: "dept-sanitation",
        wardZoneId: "ward-16",
        citizenId: "cit-2",
        reporterName: "Sunita Sharma",
        reporterPhone: "+91 98113 45678",
        reporterRole: "Citizen",
        reportingSource: "Citizen SOS",
        slaDeadline: hours(12),
        isBreached: 0,
        imageUrl: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=800&q=80",
        confidenceScore: 88,
        sopReference: "SOP-DRAIN-CLEAN: Jetting suction machine deployment within 4 hours",
        createdAt: pastHours(4),
        updatedAt: pastHours(1.5),
        location: { lat: 28.6274, lng: 77.3813, address: "Sector 62 Metro Boulevard, Service Road", landmark: "Opposite Gate 3 Metro Concourse" },
        assignedTeam: "Jetting and Suction Machine Unit 4",
        assignedOfficerId: null,
        assignedOfficerName: null,
        evidence: [
          { mediaType: "photo", url: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=800&q=80", caption: "Sewer sludge spilling onto tactile paving", hash: "sha256-j1k2l3" },
        ],
        comments: [],
      },
      {
        id: "case-0106",
        caseNumber: "CASE-2026-0106",
        title: "Traffic Signal Controller Failure at INT-1 Intersection",
        description: "Traffic lights flashing unsynchronized amber-red on North-South spine axis. Congestion index increased to 68% with queue length exceeding 450 meters.",
        categoryId: "cat-traffic",
        subcategory: "SignalFailure",
        severity: "High",
        urgency: "Immediate",
        status: "REPORTED",
        priorityScore: 85,
        departmentId: "dept-traffic",
        wardZoneId: "ward-14",
        citizenId: null,
        reporterName: "YOLOv11 Traffic Vision AI",
        reporterPhone: null,
        reporterRole: "Operator",
        reportingSource: "CCTV",
        slaDeadline: hours(3),
        isBreached: 0,
        imageUrl: "https://images.unsplash.com/photo-1542314831-c6a4d27376c7?auto=format&fit=crop&w=800&q=80",
        confidenceScore: 95,
        sopReference: "SOP-TRAFFIC-CTRL-01: Manual override & traffic marshal dispatch",
        createdAt: pastHours(1),
        updatedAt: pastHours(1),
        location: { lat: 28.6285, lng: 77.3712, address: "Intersection INT-1 (Sector 62 Spine Road & Metro Ave)", landmark: "Main Junction Crossing" },
        assignedTeam: "Highway Emergency Recovery Squad",
        assignedOfficerId: null,
        assignedOfficerName: null,
        evidence: [],
        comments: [],
      },
      {
        id: "case-0107",
        caseNumber: "CASE-2026-0107",
        title: "Overturned Mini Goods Carrier Blocking Two Lanes on NH-24 Link",
        description: "Commercial mini-truck overturned spilling vegetable produce across median lane. Driver assisted out with minor cuts. Highway traffic restricted to single shoulder lane.",
        categoryId: "cat-traffic",
        subcategory: "VehicleCrash",
        severity: "Critical",
        urgency: "Immediate",
        status: "ACKNOWLEDGED",
        priorityScore: 94,
        departmentId: "dept-traffic",
        wardZoneId: "ward-nh24",
        citizenId: null,
        reporterName: "Metropolis Drone Patrol Alpha",
        reporterPhone: null,
        reporterRole: "Operator",
        reportingSource: "Drone Patrol",
        slaDeadline: hours(1.5),
        isBreached: 0,
        imageUrl: "https://images.unsplash.com/photo-1508974239320-0a029497e820?auto=format&fit=crop&w=800&q=80",
        confidenceScore: 97,
        sopReference: "SOP-HIGHWAY-CLEARANCE: Crane recovery and lane clearance within 45 min",
        createdAt: pastHours(0.8),
        updatedAt: pastHours(0.2),
        location: { lat: 28.6355, lng: 77.3480, address: "NH-24 KM Marker 14.2 Eastbound", landmark: "Near Sector 62 Exit Ramp" },
        assignedTeam: "Fire Tender 1 & Highway Recovery Crane",
        assignedOfficerId: "user-field1",
        assignedOfficerName: "Traffic Sub-Inspector Mahender Pal",
        evidence: [
          { mediaType: "photo", url: "https://images.unsplash.com/photo-1508974239320-0a029497e820?auto=format&fit=crop&w=800&q=80", caption: "Aerial drone footage showing overturned vehicle and queue", hash: "sha256-m4n5o6" },
        ],
        comments: [
          { authorName: "Mahender Pal", authorRole: "Field_Worker", isInternal: 1, text: "Hydraulic crane hooked. Wreckage will be cleared in 20 minutes." },
        ],
      },
      {
        id: "case-0108",
        caseNumber: "CASE-2026-0108",
        title: "High-Mast Sodium Lamp Luminaire Replacement",
        description: "Entire 30m high-mast light assembly dark for three consecutive nights causing blind spot for night commuters near Fortis junction.",
        categoryId: "cat-power",
        subcategory: "StreetlightFault",
        severity: "Low",
        urgency: "Low",
        status: "RESOLVED",
        priorityScore: 35,
        departmentId: "dept-pvvnl",
        wardZoneId: "ward-14",
        citizenId: "cit-1",
        reporterName: "Resident Welfare Association",
        reporterPhone: "+91 98112 34567",
        reporterRole: "Citizen",
        reportingSource: "Citizen SOS",
        slaDeadline: pastHours(10),
        isBreached: 0,
        imageUrl: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=800&q=80",
        confidenceScore: 92,
        sopReference: "SOP-LIGHT-REPAIR: Hydraulic bucket truck luminaire replacement",
        createdAt: pastHours(36),
        updatedAt: pastHours(4),
        location: { lat: 28.6242, lng: 77.3792, address: "Fortis Hospital Avenue Roundabout", landmark: "Gate 1 Hospital Emergency Road" },
        assignedTeam: "Hydraulic Ladder Truck Team 2",
        assignedOfficerId: "user-field2",
        assignedOfficerName: "Junior Engineer Tarun Bose",
        evidence: [
          { mediaType: "photo", url: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=800&q=80", caption: "New energy-efficient LED luminaires operational and illuminated", hash: "sha256-p7q8r9" },
        ],
        comments: [
          { authorName: "Tarun Bose", authorRole: "Field_Worker", isInternal: 0, text: "Replaced 6 burnt-out lamps with 250W LED fittings. High mast fully illuminated." },
        ],
      },
      {
        id: "case-0109",
        caseNumber: "CASE-2026-0109",
        title: "Uncovered Storm Water Drain with Missing Reinforced Cover",
        description: "Heavy concrete manhole cover broken into storm drain. Open 1.5m drop posing extreme danger to pedestrians walking along poorly lit parkway.",
        categoryId: "cat-road",
        subcategory: "MissingDrainCover",
        severity: "High",
        urgency: "Immediate",
        status: "VERIFIED",
        priorityScore: 75,
        departmentId: "dept-pwd",
        wardZoneId: "ward-14",
        citizenId: "cit-1",
        reporterName: "Ramesh Gupta",
        reporterPhone: "+91 98112 34567",
        reporterRole: "Citizen",
        reportingSource: "Citizen SOS",
        slaDeadline: pastHours(2),
        isBreached: 0,
        imageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&w=800&q=80",
        confidenceScore: 96,
        sopReference: "SOP-DRAIN-SAFETY: Immediate iron grating installation",
        createdAt: pastHours(28),
        updatedAt: pastHours(1),
        location: { lat: 28.6265, lng: 77.3735, address: "Near B-Block Community Park, Sector 62", landmark: "Opposite D-Park Jogging Track" },
        assignedTeam: "PWD Road Maintenance Wing Noida",
        assignedOfficerId: "user-field1",
        assignedOfficerName: "Assistant Engineer Rajesh Tyagi",
        evidence: [
          { mediaType: "photo", url: "https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&w=800&q=80", caption: "Heavy-duty cast iron slab seated and welded over pit", hash: "sha256-s1t2u3" },
        ],
        comments: [
          { authorName: "supervisor1", authorRole: "Supervisor", isInternal: 1, text: "Field verification complete. Quality assurance inspection passed." },
        ],
      },
      {
        id: "case-0110",
        caseNumber: "CASE-2026-0110",
        title: "Illegal Construction Debris Dumping on Public Green Verge",
        description: "Two truckloads of concrete rubble dumped on municipal green belt during early morning hours. Environmental violation penalty and clearance required.",
        categoryId: "cat-sanitation",
        subcategory: "IllegalDumping",
        severity: "Low",
        urgency: "Normal",
        status: "CLOSED",
        priorityScore: 25,
        departmentId: "dept-sanitation",
        wardZoneId: "ward-15",
        citizenId: "cit-3",
        reporterName: "Vikram Malhotra",
        reporterPhone: "+91 98114 56789",
        reporterRole: "Citizen",
        reportingSource: "Citizen SOS",
        slaDeadline: pastHours(40),
        isBreached: 0,
        imageUrl: "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=800&q=80",
        confidenceScore: 90,
        sopReference: "SOP-DEBRIS-REMOVAL: JCB loading and fine recovery",
        createdAt: pastHours(72),
        updatedAt: pastHours(24),
        location: { lat: 28.6200, lng: 77.3750, address: "Sector 62 Green Belt Boundary, Block C", landmark: "Near Substation Wall" },
        assignedTeam: "Jetting and Suction Machine Unit 4",
        assignedOfficerId: "user-field1",
        assignedOfficerName: "Sanitary Inspector Vinod Sharma",
        evidence: [
          { mediaType: "photo", url: "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=800&q=80", caption: "Verge cleared, leveled, and penalty challan served on builder", hash: "sha256-v4w5x6" },
        ],
        comments: [
          { authorName: "Vinod Sharma", authorRole: "Supervisor", isInternal: 1, text: "Challan #CH-8821 for ₹50,000 paid by offending contractor. Case closed." },
        ],
      },
      {
        id: "case-0111",
        caseNumber: "CASE-2026-0111",
        title: "Structural Distress & Spalling Concrete on Flyover Pillar P-14",
        description: "Visual inspection revealed 3m crack with spalling concrete and exposed rebar on flyover support pillar P-14. Immediate structural audit needed.",
        categoryId: "cat-road",
        subcategory: "BridgeDistress",
        severity: "Critical",
        urgency: "Immediate",
        status: "AWAITING_INFORMATION",
        priorityScore: 88,
        departmentId: "dept-pwd",
        wardZoneId: "ward-nh24",
        citizenId: "cit-4",
        reporterName: "Rajesh Kumar",
        reporterPhone: "+91 98115 67890",
        reporterRole: "Citizen",
        reportingSource: "Citizen SOS",
        slaDeadline: hours(8),
        isBreached: 0,
        imageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&w=800&q=80",
        confidenceScore: 89,
        sopReference: "SOP-STRUCTURAL-ASSESSMENT: Senior structural consultant review",
        createdAt: pastHours(8),
        updatedAt: pastHours(2),
        location: { lat: 28.6340, lng: 77.3550, address: "NH-24 Elevated Viaduct Pillar P-14", landmark: "Near Expressway Toll Plaza approach" },
        assignedTeam: "PWD Road Maintenance Wing Noida",
        assignedOfficerId: "user-field1",
        assignedOfficerName: "Executive Engineer (Bridges)",
        evidence: [],
        comments: [
          { authorName: "Rajesh Tyagi", authorRole: "Field_Worker", isInternal: 1, text: "Awaiting core test sonic tomography report from IIT Roorkee testing lab." },
        ],
      },
      {
        id: "case-0112",
        caseNumber: "CASE-2026-0112",
        title: "Underpass Hydrometer Sensor Inundation Alert (0.35m Level)",
        description: "Heavy rain runoff accumulating rapidly in Model Town NH-24 underpass. Sump pumps functioning at 60% capacity. Water depth rising at 5cm/hour.",
        categoryId: "cat-water",
        subcategory: "UnderpassWaterlogging",
        severity: "High",
        urgency: "Immediate",
        status: "IN_PROGRESS",
        priorityScore: 82,
        departmentId: "dept-jal-board",
        wardZoneId: "ward-nh24",
        citizenId: null,
        reporterName: "NH-24 Underpass Hydrometer Sensor",
        reporterPhone: null,
        reporterRole: "IoT_Sensor",
        reportingSource: "IoT Sensor",
        slaDeadline: hours(3),
        isBreached: 0,
        imageUrl: "https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&w=800&q=80",
        confidenceScore: 98,
        sopReference: "SOP-FLOOD-01: Start secondary diesel dewatering pump",
        createdAt: pastHours(2),
        updatedAt: pastHours(0.4),
        location: { lat: 28.6335, lng: 77.3600, address: "Model Town Underpass, NH-24 Link", landmark: "Underpass Low-Point Drain Pit" },
        assignedTeam: "Rapid Valve Isolation Crew Alpha",
        assignedOfficerId: "user-field1",
        assignedOfficerName: "O&M Engineer Rakesh Nanda",
        evidence: [],
        comments: [
          { authorName: "Rakesh Nanda", authorRole: "Field_Worker", isInternal: 1, text: "Auxiliary 50HP dewatering pump started. Water level declining to safe 0.18m." },
        ],
      },
      {
        id: "case-0113",
        caseNumber: "CASE-2026-0113",
        title: "Broken Residential Water Meter Manifold with Ground Cavity",
        description: "Water meter assembly sheared by delivery truck, creating mini-sinkhole beneath pedestrian curb. Clean water flowing into foundation soil.",
        categoryId: "cat-water",
        subcategory: "WaterSupply",
        severity: "Medium",
        urgency: "Normal",
        status: "REPORTED",
        priorityScore: 55,
        departmentId: "dept-jal-board",
        wardZoneId: "ward-14",
        citizenId: "cit-1",
        reporterName: "Ramesh Gupta",
        reporterPhone: "+91 98112 34567",
        reporterRole: "Citizen",
        reportingSource: "Citizen SOS",
        slaDeadline: hours(16),
        isBreached: 0,
        imageUrl: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
        confidenceScore: 86,
        sopReference: "SOP-METER-FIX: Replace connection and backfill cavity",
        createdAt: pastHours(1.2),
        updatedAt: pastHours(1.2),
        location: { lat: 28.6250, lng: 77.3710, address: "House 114, C-Block, Sector 62", landmark: "Opposite Mother Dairy Booth" },
        assignedTeam: "Rapid Valve Isolation Crew Alpha",
        assignedOfficerId: null,
        assignedOfficerName: null,
        evidence: [],
        comments: [],
      },
      {
        id: "case-0114",
        caseNumber: "CASE-2026-0114",
        title: "Damaged Pedestrian Safety Railing at School Crossing",
        description: "15 meters of tubular steel railing smashed by unknown vehicle outside government primary school. Children exposed to high-speed arterial traffic.",
        categoryId: "cat-road",
        subcategory: "RailingDamage",
        severity: "High",
        urgency: "Immediate",
        status: "REPORTED",
        priorityScore: 79,
        departmentId: "dept-pwd",
        wardZoneId: "ward-14",
        citizenId: "cit-1",
        reporterName: "School Principal Mrs. Rekha Sinha",
        reporterPhone: "+91 98112 99887",
        reporterRole: "Citizen",
        reportingSource: "Citizen SOS",
        slaDeadline: hours(10),
        isBreached: 0,
        imageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&w=800&q=80",
        confidenceScore: 92,
        sopReference: "SOP-SCHOOL-ZONE: Emergency barricading within 60 mins",
        createdAt: pastHours(2),
        updatedAt: pastHours(2),
        location: { lat: 28.6295, lng: 77.3680, address: "Sector 62 School Road, Block D", landmark: "Near Government Primary School Gate" },
        assignedTeam: "PWD Road Maintenance Wing Noida",
        assignedOfficerId: null,
        assignedOfficerName: null,
        evidence: [],
        comments: [],
      },
      {
        id: "case-0115",
        caseNumber: "CASE-2026-0115",
        title: "Chronic Low Water Pressure Across Sector 62 C-Block",
        description: "Over 80 apartments reporting supply pressure below 0.5 bar during 6 AM-8 AM morning supply slot. Booster pump station diagnostics required.",
        categoryId: "cat-water",
        subcategory: "LowWaterPressure",
        severity: "Low",
        urgency: "Normal",
        status: "REPORTED",
        priorityScore: 40,
        departmentId: "dept-jal-board",
        wardZoneId: "ward-14",
        citizenId: "cit-1",
        reporterName: "C-Block RWA Joint Action Committee",
        reporterPhone: "+91 98112 34567",
        reporterRole: "Citizen",
        reportingSource: "Citizen SOS",
        slaDeadline: hours(48),
        isBreached: 0,
        imageUrl: null,
        confidenceScore: 84,
        sopReference: "SOP-HYDRAULIC-BALANCING: Pressure grid logging",
        createdAt: pastHours(3),
        updatedAt: pastHours(3),
        location: { lat: 28.6260, lng: 77.3740, address: "Sector 62 C-Block RWA Office", landmark: "Community Centre" },
        assignedTeam: "Rapid Valve Isolation Crew Alpha",
        assignedOfficerId: null,
        assignedOfficerName: null,
        evidence: [],
        comments: [],
      },
      {
        id: "case-0116",
        caseNumber: "CASE-2026-0116",
        title: "Commercial Building Distress Alert During Excavation",
        description: "Cracks observed on boundary wall of commercial complex due to adjacent un-shored foundation excavation. Immediate civil defense inspection dispatched.",
        categoryId: "cat-emergency",
        subcategory: "BUILDING_COLLAPSE",
        severity: "Critical",
        urgency: "Immediate",
        status: "AWAITING_VERIFICATION",
        priorityScore: 95,
        departmentId: "dept-fire",
        wardZoneId: "ward-15",
        citizenId: "cit-3",
        reporterName: "Vikram Malhotra",
        reporterPhone: "+91 98114 56789",
        reporterRole: "Citizen",
        reportingSource: "Citizen SOS",
        slaDeadline: hours(0.5),
        isBreached: 0,
        imageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&w=800&q=80",
        confidenceScore: 97,
        sopReference: "SOP-EVACUATION-01: Evacuate structure and install temporary shoring",
        createdAt: pastHours(3),
        updatedAt: pastHours(0.5),
        location: { lat: 28.6225, lng: 77.3780, address: "Sector 62 Plot A-41 Commercial", landmark: "Near Stellar IT Park" },
        assignedTeam: "Fire Tender 1 & Highway Recovery Crane",
        assignedOfficerId: "user-dispatcher",
        assignedOfficerName: "District Fire Officer",
        evidence: [
          { mediaType: "photo", url: "https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&w=800&q=80", caption: "Steel props and shoring installed along foundation edge", hash: "sha256-z1y2x3" },
        ],
        comments: [
          { authorName: "dispatcher1", authorRole: "Dispatcher", isInternal: 1, text: "Temporary stop-work notice issued to developer. Shoring holding firm." },
        ],
      },
    ];

    for (const c of devCases) {
      // 1. Insert Case
      insertCase.run(
        c.id,
        c.caseNumber,
        c.title,
        c.description,
        c.categoryId,
        c.subcategory,
        c.severity,
        c.urgency,
        c.status,
        c.priorityScore,
        c.departmentId,
        c.wardZoneId,
        c.citizenId,
        c.reporterName,
        c.reporterPhone,
        c.reporterRole,
        c.reportingSource,
        c.slaDeadline,
        c.isBreached,
        c.status === "RESOLVED" || c.status === "VERIFIED" || c.status === "CLOSED" ? pastHours(6) : null,
        c.status === "VERIFIED" || c.status === "CLOSED" ? pastHours(3) : null,
        c.status === "CLOSED" ? pastHours(1) : null,
        c.imageUrl,
        c.confidenceScore,
        c.sopReference,
        c.createdAt,
        c.updatedAt
      );

      // 2. Insert Location (1:1)
      insertLocation.run(
        `loc-${c.id}`,
        c.id,
        c.location.lat,
        c.location.lng,
        c.location.address,
        c.location.landmark,
        c.wardZoneId
      );

      // 3. Insert Initial & Progressive Status History
      insertHistory.run(
        `hist-${c.id}-1`,
        c.id,
        null,
        "REPORTED",
        "user-operator",
        c.reporterName,
        c.reporterRole,
        "Incident reported and logged into municipal database.",
        JSON.stringify({ source: c.reportingSource, confidence: c.confidenceScore }),
        c.createdAt
      );

      if (c.status !== "REPORTED") {
        insertHistory.run(
          `hist-${c.id}-2`,
          c.id,
          "REPORTED",
          c.status,
          c.assignedOfficerId || "user-supervisor",
          c.assignedOfficerName || "Supervisor",
          "Supervisor",
          `Progressed through official legal transition to ${c.status}.`,
          JSON.stringify({ team: c.assignedTeam }),
          c.updatedAt
        );
      }

      // 4. Insert Assignment
      if (c.assignedTeam) {
        insertAssignment.run(
          `assign-${c.id}`,
          c.id,
          c.assignedTeam,
          c.assignedOfficerId,
          c.assignedOfficerName,
          "user-supervisor",
          c.createdAt,
          null,
          "ACTIVE",
          `Automated routing rule match for ${c.subcategory}`
        );
      }

      // 5. Insert Evidence
      for (let i = 0; i < c.evidence.length; i++) {
        const ev = c.evidence[i];
        insertEvidence.run(
          `ev-${c.id}-${i + 1}`,
          c.id,
          ev.mediaType,
          ev.url,
          ev.caption,
          ev.hash,
          c.assignedOfficerId || "user-operator",
          c.assignedOfficerName || "Operator",
          c.updatedAt
        );
      }

      // 6. Insert Comments
      for (let i = 0; i < c.comments.length; i++) {
        const comm = c.comments[i];
        insertComment.run(
          `comm-${c.id}-${i + 1}`,
          c.id,
          "user-admin",
          comm.authorName,
          comm.authorRole,
          comm.isInternal,
          comm.text,
          c.updatedAt
        );
      }

      // 7. Insert Notifications
      if (c.severity === "Critical") {
        insertNotification.run(
          `notif-${c.id}`,
          "user-admin",
          "Admin",
          `CRITICAL ALERT: ${c.title}`,
          `High-urgency emergency assigned to ${c.assignedTeam || 'Pending Team'}. SLA target: ${c.slaDeadline}`,
          "SLA_WARNING",
          c.id,
          0,
          c.createdAt
        );
      }

      // 8. Insert Audit Trail (Accountability Question #10)
      insertAudit.run(
        `aud-${c.id}`,
        "CASE",
        c.id,
        "CASE_CREATED",
        "user-operator",
        c.reporterName,
        c.reporterRole,
        JSON.stringify({
          caseNumber: c.caseNumber,
          severity: c.severity,
          departmentId: c.departmentId,
          wardZoneId: c.wardZoneId,
          location: c.location,
        }),
        c.createdAt
      );
    }
  });

  console.log("✓ Development Database Seeded: 16 cases, 4 citizens, 7 users, full relational history & audit trail.");
}

// Auto-run when executed directly
if (import.meta.url.endsWith(process.argv[1]?.replace(/\\/g, "/") || "")) {
  seedDevelopment().catch(console.error);
}
