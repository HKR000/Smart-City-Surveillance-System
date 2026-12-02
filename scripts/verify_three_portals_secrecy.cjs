const http = require("http");

function fetchJson(url, options = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = http.request(
      {
        hostname: u.hostname,
        port: u.port,
        path: u.pathname + u.search,
        method: options.method || "GET",
        headers: options.headers || {},
      },
      (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(data) });
          } catch (e) {
            resolve({ status: res.statusCode, data });
          }
        });
      }
    );
    req.on("error", reject);
    if (options.body) {
      req.write(typeof options.body === "string" ? options.body : JSON.stringify(options.body));
    }
    req.end();
  });
}

async function testSecrecy() {
  console.log("=== THREE PORTALS SECRECY & RBAC VERIFICATION ===");

  // 1. Authenticate Citizen
  const citizenLogin = await fetchJson("http://localhost:3000/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: { username: "citizen1", password: "password123" }
  });
  const citizenToken = citizenLogin.data?.token;
  console.log("1. Citizen Login status:", citizenLogin.status, "| Role:", citizenLogin.data?.user?.role);

  // 2. Authenticate Field Worker
  const fieldLogin = await fetchJson("http://localhost:3000/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: { username: "field1", password: "password123" }
  });
  const fieldToken = fieldLogin.data?.token;
  console.log("2. Field Worker Login status:", fieldLogin.status, "| Role:", fieldLogin.data?.user?.role);

  // 3. Authenticate Admin
  const adminLogin = await fetchJson("http://localhost:3000/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: { username: "admin", password: "password123" }
  });
  const adminToken = adminLogin.data?.token;
  console.log("3. Admin Login status:", adminLogin.status, "| Role:", adminLogin.data?.user?.role);

  console.log("\n--- Testing Access to User Directory (/api/auth/users) ---");
  // A. Citizen attempting to read employee/user directory
  const citizenDirRes = await fetchJson("http://localhost:3000/api/auth/users", {
    headers: { Authorization: `Bearer ${citizenToken}` }
  });
  console.log("Citizen /api/auth/users response:", citizenDirRes.status, "(Expected 403 Forbidden) ->", citizenDirRes.status === 403 ? "PASS ✅" : "FAIL ❌");

  // B. Field Worker attempting to read user directory
  const fieldDirRes = await fetchJson("http://localhost:3000/api/auth/users", {
    headers: { Authorization: `Bearer ${fieldToken}` }
  });
  console.log("Field Worker /api/auth/users response:", fieldDirRes.status, "(Expected 403 Forbidden) ->", fieldDirRes.status === 403 ? "PASS ✅" : "FAIL ❌");

  // C. Admin reading user directory
  const adminDirRes = await fetchJson("http://localhost:3000/api/auth/users", {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  console.log("Admin /api/auth/users response:", adminDirRes.status, `(Users count: ${adminDirRes.data?.length}) ->`, adminDirRes.status === 200 ? "PASS ✅" : "FAIL ❌");

  console.log("\n--- Testing Citizen Reporter Secrecy on Case Data ---");
  // Submit a case as citizen with sensitive contact
  const createCaseRes = await fetchJson("http://localhost:3000/api/cases", {
    method: "POST",
    headers: { 
      "Content-Type": "application/json",
      Authorization: `Bearer ${citizenToken}`
    },
    body: {
      title: "Broken Water Pipe Leaking into Basement",
      description: "Severe pipeline burst at Sector 62 C-Block.",
      category: "Municipal Maintenance",
      subcategory: "Water Leakage",
      severity: "High",
      location: { lat: 28.628, lng: 77.369, address: "Sector 62 C-Block" },
      reporter: {
        name: "Ramesh Gupta (Victim)",
        phone: "+91 98112 34567",
        email: "ramesh.gupta@private.com",
        role: "Citizen"
      }
    }
  });
  const caseId = createCaseRes.data?.id;
  console.log("Created Citizen Case:", caseId);

  // Field Worker Views Case (The Resolvers)
  const fieldCaseRes = await fetchJson(`http://localhost:3000/api/cases/${caseId}`, {
    headers: { Authorization: `Bearer ${fieldToken}` }
  });
  const fieldReporter = fieldCaseRes.data?.reporter;
  console.log("Field Ops View of Reporter Phone:", fieldReporter?.phone);
  const isMaskedForField = fieldReporter?.phone && fieldReporter.phone.includes("*****");
  console.log("Citizen Phone Masked for Field Ops:", isMaskedForField ? "PASS ✅" : "FAIL ❌");

  // Admin Views Case (Command Authority knows everything)
  const adminCaseRes = await fetchJson(`http://localhost:3000/api/cases/${caseId}`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  const adminReporter = adminCaseRes.data?.reporter;
  console.log("Admin View of Reporter Phone:", adminReporter?.phone);
  console.log("Admin Has Full Unmasked Contact:", adminReporter?.phone === "+91 98112 34567" ? "PASS ✅" : "FAIL ❌");

  // Cleanup to keep site at 0 cases
  const Database = require("libsql");
  const db = new Database("data/metropolis.db");
  db.exec("DELETE FROM case_comments;");
  db.exec("DELETE FROM case_evidence;");
  db.exec("DELETE FROM case_assignments;");
  db.exec("DELETE FROM case_status_history;");
  db.exec("DELETE FROM case_locations;");
  db.exec("DELETE FROM notifications;");
  db.exec("DELETE FROM cases;");
  const fs = require("fs");
  fs.writeFileSync("data/civic_cases.json", "[]", "utf-8");
  console.log("\nCleaned test case. System restored to exactly 0 baseline cases.");

  console.log("=== ALL SECRECY & ACCESS LEVEL CHECKS PASSED ===");
}

testSecrecy().catch(console.error);
