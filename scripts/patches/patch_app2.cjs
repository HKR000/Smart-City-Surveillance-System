const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const oldHandle = `  const handleCitizenAddIncident = (incident: any) => {
    addAuditLog("ACTION", "Citizen reported incident");
  };`;

const newHandle = `  const handleCitizenAddIncident = async (type: string, desc: string, lat: number, lng: number, imageBase64?: string) => {
    addAuditLog("ACTION", "Citizen reported incident");
    try {
      await fetch("/api/city/citizen-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          description: desc,
          lat,
          lng,
          imageBase64,
          isVideo: imageBase64?.startsWith("data:video")
        })
      });
      // the real-time fetchCityState / Firestore onSnapshot will update the UI
      fetchCityState();
    } catch(err) {
      console.error("Error reporting citizen incident", err);
    }
  };`;

code = code.replace(oldHandle, newHandle);

fs.writeFileSync('src/App.tsx', code);
