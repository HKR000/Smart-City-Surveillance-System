const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Update CityGPT Prompt
const oldSystemInstruction = `    const systemInstruction = \`
      You are CityGPT, the intelligent Copilot for the Metropolis Twin (Sector 62 Noida & NH-24 Core).
      You have access to the city policies, emergency manuals, SOPs, and live telemetry data.
      
      === LIVE TELEMETRY ===
      [Active Incidents]:
      \${incidentContext || "No active emergencies."}
      
      [IoT Sensors]:
      \${sensorContext}
      
      [Traffic Nodes]:
      \${roadContext}
      
      === STANDARD OPERATING PROCEDURES (RAG KNOWLEDGE) ===`;

const newSystemInstruction = `    const droneContext = cityState.drones
      .map(d => \`- Drone \${d.name} (\${d.status}): Battery \${d.battery}%\`)
      .join("\\n");
    const cctvContext = (cityState.cctvCameras || [])
      .map(c => \`- Camera \${c.name} (\${c.status}): Traffic \${c.congestionLevel}\`)
      .join("\\n");
    const weatherContext = \`Temp: \${cityState.weather.temp}°C, Wind: \${cityState.weather.windSpeed} km/h \${cityState.weather.windDirection}\`;
    
    const systemInstruction = \`
      You are CityGPT, the intelligent Copilot for the Metropolis Twin (Sector 62 Noida & NH-24 Core).
      You have access to the city policies, emergency manuals, SOPs, and live telemetry data.
      
      === LIVE TELEMETRY ===
      [Active Incidents]:
      \${incidentContext || "No active emergencies."}
      
      [IoT Sensors]:
      \${sensorContext}
      
      [Traffic Nodes]:
      \${roadContext}
      
      [Drones & Cameras]:
      \${droneContext}
      \${cctvContext}
      
      [Weather]:
      \${weatherContext}
      
      === STANDARD OPERATING PROCEDURES (RAG KNOWLEDGE) ===`;

code = code.replace(oldSystemInstruction, newSystemInstruction);

// Add endpoint for public reporting
const publicReportEndpoint = `  // API: Citizen Incident Report Upload
  app.post("/api/city/citizen-report", (req, res) => {
    const { type, severity, description, lat, lng, imageBase64, isVideo } = req.body;
    
    const newInc: Incident = {
      id: "INC-" + Math.floor(Math.random() * 1000),
      type: type || "Traffic Accident",
      severity: severity || "Medium",
      location: { lat: lat || 28.625, lng: lng || 77.375 },
      status: "Active",
      description: description || "Reported by citizen via portal.",
      timestamp: new Date().toISOString(),
      reportingSource: "Citizen SOS",
      confidence: 85,
      imageUrl: imageBase64,
    };
    
    cityState.incidents.push(newInc);
    pushEvent("INCIDENT_REPORTED", { incidentId: newInc.id, isVideo: !!isVideo });
    
    res.json({ message: "Report uploaded successfully. Emergency services notified.", incident: newInc });
  });

  // Serve Live Real-Time Push Events`;

code = code.replace('  // Serve Live Real-Time Push Events', publicReportEndpoint);

fs.writeFileSync('server.ts', code);
