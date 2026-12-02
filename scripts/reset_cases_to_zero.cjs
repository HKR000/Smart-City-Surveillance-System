const fs = require("fs");
const path = require("path");
const Database = require("libsql");

console.log("=== RESETTING ALL CIVIC CASES TO ZERO ===");

// 1. Reset data/civic_cases.json
const jsonPath = path.join(__dirname, "..", "data", "civic_cases.json");
fs.writeFileSync(jsonPath, "[]", "utf-8");
console.log("Reset data/civic_cases.json to []");

// 2. Clear cases and related tables in data/metropolis.db
const dbPath = path.join(__dirname, "..", "data", "metropolis.db");
const db = new Database(dbPath);

db.exec("PRAGMA foreign_keys = OFF;");
db.exec("BEGIN TRANSACTION;");

try {
  db.exec("DELETE FROM case_comments;");
  db.exec("DELETE FROM case_evidence;");
  db.exec("DELETE FROM case_assignments;");
  db.exec("DELETE FROM case_status_history;");
  db.exec("DELETE FROM case_locations;");
  db.exec("DELETE FROM notifications;");
  db.exec("DELETE FROM cases;");
  // Also clean case-specific audit logs
  db.exec("DELETE FROM audit_events WHERE entityType = 'CASE';");

  db.exec("COMMIT;");
  console.log("Successfully wiped all cases and related records from database.");
} catch (err) {
  db.exec("ROLLBACK;");
  console.error("Failed to wipe cases:", err);
  process.exit(1);
} finally {
  db.exec("PRAGMA foreign_keys = ON;");
}

// 3. Verification
const tables = ["cases", "case_locations", "case_status_history", "case_assignments", "case_evidence", "case_comments", "notifications"];
for (const t of tables) {
  const row = db.prepare(`SELECT COUNT(*) as count FROM ${t}`).get();
  console.log(`Verified table ${t} count: ${row.count}`);
}

const deptRow = db.prepare("SELECT COUNT(*) as count FROM departments").get();
const userRow = db.prepare("SELECT COUNT(*) as count FROM users").get();
console.log(`Preserved departments count: ${deptRow.count}`);
console.log(`Preserved registered users count: ${userRow.count}`);

console.log("=== RESET COMPLETE: 0 CASES IN SYSTEM ===");
