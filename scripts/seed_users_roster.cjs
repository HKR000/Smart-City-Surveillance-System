const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const Database = require("libsql");

const USERS_FILE = path.join(__dirname, "..", "dev-users.json");
const DB_FILE = path.join(__dirname, "..", "data", "metropolis.db");

const passwordHash = bcrypt.hashSync("admin123", 10);
const now = new Date().toISOString();

// Load existing dev-users.json to preserve custom signups like Harsh Kumar (haka12)
let existing = [];
if (fs.existsSync(USERS_FILE)) {
  existing = JSON.parse(fs.readFileSync(USERS_FILE, "utf-8"));
}

// 1. Single Admin Only
const adminUser = existing.find((u) => u.username === "admin") || {
  id: "admin-id-1",
  username: "admin",
  name: "Commander Sharma (ICCC Director)",
  passwordHash,
  role: "Admin",
  department: "Integrated Command & Control Centre",
  badgeId: "ICCC-DIR-01",
  email: "admin@metropolis.noida.gov.in",
  phone: "+91-98112-00001",
  createdAt: now,
};

// 2. Field Ops distributed across ALL 9 Teams in 6 Departments
const fieldOpsRoster = [
  {
    id: "field-id-1",
    username: "field1",
    name: "Er. Ramesh Verma",
    role: "Field_Worker",
    department: "Noida Jal Board",
    team: "Rapid Valve Isolation Crew Alpha",
    badgeId: "NJB-VA-01",
    phone: "+91-98112-44551",
    email: "ramesh.verma@noidajalboard.gov.in",
  },
  {
    id: "field-njb-2",
    username: "field_jal_sewer",
    name: "Kailash Yadav",
    role: "Field_Worker",
    department: "Noida Jal Board",
    team: "Deep Sewer Suction Squad Bravo",
    badgeId: "NJB-SS-02",
    phone: "+91-98112-44552",
    email: "kailash.y@noidajalboard.gov.in",
  },
  {
    id: "field-njb-3",
    username: "field_jal_valve2",
    name: "Sunil Chauhan",
    role: "Field_Worker",
    department: "Noida Jal Board",
    team: "Rapid Valve Isolation Crew Alpha",
    badgeId: "NJB-VA-03",
    phone: "+91-98112-44553",
    email: "sunil.c@noidajalboard.gov.in",
  },
  {
    id: "field-pvvnl-1",
    username: "field_pvvnl_sub1",
    name: "Er. Dheeraj Tiwari",
    role: "Field_Worker",
    department: "Power Discom (PVVNL)",
    team: "33kV Substation Quick Response Gang 1",
    badgeId: "PVVNL-SR-01",
    phone: "+91-98112-55101",
    email: "dheeraj.t@pvvnl.org",
  },
  {
    id: "field-pvvnl-2",
    username: "field_pvvnl_light2",
    name: "Manoj Saini",
    role: "Field_Worker",
    department: "Power Discom (PVVNL)",
    team: "Smart Streetlight & Low Tension Crew 2",
    badgeId: "PVVNL-LT-02",
    phone: "+91-98112-55102",
    email: "manoj.s@pvvnl.org",
  },
  {
    id: "usr-1795781133967",
    username: "field_pwd_unit1",
    name: "Er. Rajesh Kumar",
    role: "Field_Worker",
    department: "Public Works Department (PWD Roads)",
    team: "Rapid Asphalt Patching Squad 4",
    badgeId: "PWD-AP-04",
    phone: "+91-98765-11223",
    email: "rajesh.k@noidapwd.gov.in",
  },
  {
    id: "field-pwd-2",
    username: "field_pwd_flyover",
    name: "Er. Anand Prakash",
    role: "Field_Worker",
    department: "Public Works Department (PWD Roads)",
    team: "Expressway Structural & Flyover Unit 1",
    badgeId: "PWD-EF-01",
    phone: "+91-98112-66201",
    email: "anand.p@noidapwd.gov.in",
  },
  {
    id: "field-pwd-3",
    username: "field_pwd_patch2",
    name: "Mukesh Tomar",
    role: "Field_Worker",
    department: "Public Works Department (PWD Roads)",
    team: "Rapid Asphalt Patching Squad 4",
    badgeId: "PWD-AP-05",
    phone: "+91-98112-66202",
    email: "mukesh.t@noidapwd.gov.in",
  },
  {
    id: "field-traffic-1",
    username: "field_traffic_alpha",
    name: "Insp. Vikram Singh",
    role: "Field_Worker",
    department: "Noida Traffic Police & Transport Dept",
    team: "Sector 62 Traffic Rapid Squad Alpha",
    badgeId: "NTP-QR-01",
    phone: "+91-98112-77301",
    email: "vikram.s@noidatraffic.gov.in",
  },
  {
    id: "field-traffic-2",
    username: "field_traffic_patrol2",
    name: "SI Deepak Rana",
    role: "Field_Worker",
    department: "Noida Traffic Police & Transport Dept",
    team: "Sector 62 Traffic Rapid Squad Alpha",
    badgeId: "NTP-QR-02",
    phone: "+91-98112-77302",
    email: "deepak.r@noidatraffic.gov.in",
  },
  {
    id: "field-san-1",
    username: "field_sanitation_3",
    name: "Chandan Mishra",
    role: "Field_Worker",
    department: "Noida Health & Sanitation",
    team: "Solid Waste Compactor Crew 3",
    badgeId: "NHS-SW-03",
    phone: "+91-98112-88401",
    email: "chandan.m@noidaauthority.in",
  },
  {
    id: "field-fire-1",
    username: "field_fire_hazmat1",
    name: "FO Pradeep Choubey",
    role: "Field_Worker",
    department: "Fire & Emergency Disaster Response",
    team: "Sector 62 HazMat & Fire Rescue Company 1",
    badgeId: "FEDR-HM-01",
    phone: "+91-98112-99101",
    email: "pradeep.c@upfire.gov.in",
  },
].map((f) => ({
  ...f,
  passwordHash: existing.find((u) => u.username === f.username)?.passwordHash || passwordHash,
  createdAt: existing.find((u) => u.username === f.username)?.createdAt || now,
}));

// 3. Citizens across Sector 62 / 63 / NH-24 wards
const citizensRoster = [
  { id: "citizen-id-1", username: "citizen1", name: "Aakash Gupta", phone: "+91-98765-43210", email: "aakash.gupta@gmail.com", ward: "Ward 14 (Sector 62)" },
  { id: "usr-1795788416292", username: "haka12", name: "Harsh Kumar", phone: "9919034588", email: "harsh.kumar@gmail.com", ward: "Ward 15 (Sector 63)" },
  { id: "cit-usr-3", username: "priya.verma", name: "Priya Verma", phone: "+91-98111-22334", email: "priya.verma@gmail.com", ward: "Ward 14 (Sector 62)" },
  { id: "cit-usr-4", username: "rohit.mehta", name: "Rohit Mehta", phone: "+91-98111-33445", email: "rohit.mehta@outlook.com", ward: "Ward 12 (Electronic City)" },
  { id: "cit-usr-5", username: "anjali.nair", name: "Anjali Nair", phone: "+91-98111-44556", email: "anjali.nair@gmail.com", ward: "Ward 14 (Sector 62)" },
  { id: "cit-usr-6", username: "vikram.malhotra", name: "Vikram Malhotra", phone: "+91-98111-55667", email: "vikram.m@techcorp.in", ward: "Ward 15 (Sector 62 Institutional)" },
  { id: "cit-usr-7", username: "neha.kapoor", name: "Neha Kapoor", phone: "+91-98111-66778", email: "neha.kapoor@gmail.com", ward: "Ward 8 (Sector 63 Commercial)" },
  { id: "cit-usr-8", username: "arjun.singh", name: "Arjun Singh", phone: "+91-98111-77889", email: "arjun.singh@yahoo.in", ward: "NH-24 Corridor" },
  { id: "cit-usr-9", username: "kavita.joshi", name: "Kavita Joshi", phone: "+91-98111-88990", email: "kavita.joshi@gmail.com", ward: "Ward 14 (Sector 62)" },
  { id: "cit-usr-10", username: "rahul.deshmukh", name: "Rahul Deshmukh", phone: "+91-98111-99001", email: "rahul.d@gmail.com", ward: "Ward 12 (Electronic City)" },
].map((c) => ({
  ...c,
  role: "Citizen",
  passwordHash: existing.find((u) => u.username === c.username)?.passwordHash || passwordHash,
  createdAt: existing.find((u) => u.username === c.username)?.createdAt || now,
}));

// Keep any extra custom non-admin users that were manually registered
const knownUsernames = new Set([
  adminUser.username,
  ...fieldOpsRoster.map((u) => u.username),
  ...citizensRoster.map((u) => u.username),
]);
const extraCustomUsers = existing.filter(
  (u) => !knownUsernames.has(u.username) && !String(u.role || "").toLowerCase().includes("admin")
);

const finalUsers = [adminUser, ...fieldOpsRoster, ...citizensRoster, ...extraCustomUsers];
fs.writeFileSync(USERS_FILE, JSON.stringify(finalUsers, null, 2), "utf-8");

// Sync into SQLite users & citizens tables
const db = new Database(DB_FILE);
db.exec("BEGIN TRANSACTION;");
try {
  // Remove any extra admin rows in SQLite so only 1 admin exists
  db.prepare("DELETE FROM users WHERE roleId = 'role-admin' AND username != 'admin'").run();

  const upsertUser = db.prepare(`
    INSERT OR REPLACE INTO users (id, username, email, phone, passwordHash, roleId, departmentId, isActive, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  const deptMap = (deptName) => {
    const d = (deptName || "").toLowerCase();
    if (d.includes("jal")) return "dept-jal-board";
    if (d.includes("pvvnl") || d.includes("power")) return "dept-pvvnl";
    if (d.includes("pwd") || d.includes("road")) return "dept-pwd";
    if (d.includes("traffic")) return "dept-traffic";
    if (d.includes("sanitation") || d.includes("health")) return "dept-sanitation";
    if (d.includes("fire")) return "dept-fire";
    return null;
  };

  for (const u of finalUsers) {
    const roleLower = String(u.role || "").toLowerCase();
    const roleId = roleLower.includes("admin")
      ? "role-admin"
      : roleLower.includes("field")
      ? "role-field-worker"
      : "role-citizen";
    upsertUser.run(
      u.id,
      u.username,
      u.email || `${u.username}@metropolis.local`,
      u.phone || null,
      u.passwordHash,
      roleId,
      deptMap(u.department),
      u.createdAt || now,
      now
    );
  }

  db.exec("COMMIT;");
} catch (err) {
  db.exec("ROLLBACK;");
  console.error("SQLite sync failed:", err);
  process.exit(1);
}

const admins = finalUsers.filter((u) => String(u.role).toLowerCase().includes("admin"));
const fields = finalUsers.filter((u) => String(u.role).toLowerCase().includes("field"));
const citizens = finalUsers.filter((u) => String(u.role).toLowerCase().includes("citizen"));

console.log("=== USER ROSTER SEED COMPLETE ===");
console.log(`Total Users: ${finalUsers.length}`);
console.log(`- Admins: ${admins.length} (${admins.map((a) => a.username).join(", ")})`);
console.log(`- Field Ops: ${fields.length} across ${new Set(fields.map((f) => f.team)).size} teams`);
console.log(`- Citizens: ${citizens.length}`);
