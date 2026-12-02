const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const importAddDoc = `import { getFirestore, collection, getDocs, onSnapshot, query, addDoc } from 'firebase/firestore';`;
code = code.replace(`import { getFirestore, collection, getDocs, onSnapshot, query } from 'firebase/firestore';`, importAddDoc);

const handleReplace = `  const handleCitizenAddIncident = async (type: string, desc: string, lat: number, lng: number, imageBase64?: string) => {
    addAuditLog("ACTION", "Citizen reported incident");
    try {
      const newInc = {
        type,
        severity: "High",
        location: { lat, lng },
        status: "Active",
        description: desc,
        timestamp: new Date().toISOString(),
        reportingSource: "Citizen SOS",
        confidence: 85,
        imageUrl: imageBase64 || null
      };

      if (db) {
        await addDoc(collection(db, "incidents"), newInc);
      }
      
      // Also notify backend so CityGPT and liveEvents know about it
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
      
      fetchCityState();
    } catch(err) {
      console.error("Error reporting citizen incident", err);
    }
  };`;

code = code.replace(/  const handleCitizenAddIncident = async.*?catch\(err\) {\n      console.error\("Error reporting citizen incident", err\);\n    }\n  };/s, handleReplace);

fs.writeFileSync('src/App.tsx', code);
