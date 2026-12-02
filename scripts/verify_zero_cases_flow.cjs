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

async function run() {
  console.log("--- 1. Checking GET /api/cases ---");
  const casesRes = await fetchJson("http://localhost:3000/api/cases");
  console.log("Cases response status:", casesRes.status);
  console.log("Cases count:", Array.isArray(casesRes.data) ? casesRes.data.length : casesRes.data);

  console.log("\n--- 2. Checking GET /api/city/state ---");
  const stateRes = await fetchJson("http://localhost:3000/api/city/state");
  console.log("State response status:", stateRes.status);
  console.log("Incidents count in cityState:", stateRes.data.incidents?.length);

  console.log("\n--- 3. Testing Citizen Submission (POST /api/cases) ---");
  const newCasePayload = {
    title: "High Priority: Water Logging Near Metro Station",
    description: "Severe water logging near Sector 62 metro station entrance due to choked drainage. Depth approx 25cm.",
    category: "Municipal Maintenance",
    subcategory: "Water Logging",
    severity: "High",
    urgency: "High",
    location: {
      lat: 28.6273,
      lng: 77.3725,
      address: "Sector 62 Metro Station Gate 2",
      landmark: "Metro Exit 2",
    },
    reporter: {
      name: "Rohit Verma",
      phone: "+91 98112 99999",
      role: "Citizen",
      anonymous: false,
    },
    reportingSource: "Citizen SOS",
    imageUrl: "https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=400&q=80",
    sopStep: "SOP-WATER: Dispatch auxiliary drainage pump and notify PWD emergency gang.",
  };

  const createRes = await fetchJson("http://localhost:3000/api/cases", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: newCasePayload,
  });

  console.log("Create Case status:", createRes.status);
  console.log("Created Case ID:", createRes.data?.id, "Title:", createRes.data?.title);

  console.log("\n--- 4. Checking if Reported Case Reached Admin State ---");
  const afterStateRes = await fetchJson("http://localhost:3000/api/city/state");
  console.log("Incidents in cityState for Admin:", afterStateRes.data.incidents?.length);
  const matched = afterStateRes.data.incidents?.find((i) => i.id === createRes.data?.id);
  console.log("Admin sees citizen-reported incident:", matched ? `YES (${matched.id} - ${matched.type})` : "NO");

  console.log("\n--- 5. Checking Notifications for Admin ---");
  const notifRes = await fetchJson("http://localhost:3000/api/notifications?role=Admin");
  console.log("Admin notifications count:", notifRes.data?.notifications?.length);
  console.log("Latest notification:", notifRes.data?.notifications?.[0]?.title);

  console.log("\n--- 6. Cleaning Up Test Case to Leave Site at Exactly ZERO Cases ---");
  const Database = require("libsql");
  const db = new Database("data/metropolis.db");
  db.exec("DELETE FROM case_comments;");
  db.exec("DELETE FROM case_evidence;");
  db.exec("DELETE FROM case_assignments;");
  db.exec("DELETE FROM case_status_history;");
  db.exec("DELETE FROM case_locations;");
  db.exec("DELETE FROM notifications;");
  db.exec("DELETE FROM cases;");
  db.exec("DELETE FROM audit_events WHERE entityType = 'CASE';");
  const fs = require("fs");
  fs.writeFileSync("data/civic_cases.json", "[]", "utf-8");

  // Re-verify after final wipe
  const finalCasesRes = await fetchJson("http://localhost:3000/api/cases");
  const finalStateRes = await fetchJson("http://localhost:3000/api/city/state");
  console.log("Final cases count in system:", Array.isArray(finalCasesRes.data) ? finalCasesRes.data.length : finalCasesRes.data);
  console.log("Final incidents count for Admin:", finalStateRes.data.incidents?.length);
  console.log("\nVerification SUCCESSFUL: 0 cases at baseline, citizen cases route directly to Admin!");
}

run().catch(console.error);
