const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const importAddDoc = `import { getFirestore, collection, getDocs, onSnapshot, query, addDoc } from 'firebase/firestore';`;

// Add citizenRequests state
code = code.replace(
  `  const [cityState, setCityState] = useState<CityState | null>(null);`,
  `  const [cityState, setCityState] = useState<CityState | null>(null);\n  const [citizenRequests, setCitizenRequests] = useState<any[]>([]);`
);

// Add firestore listener for citizen requests
const firestoreFetchReplace = `            // Merge firestore incidents with existing full state
            setCityState(prev => prev ? { ...prev, incidents: incs } : prev);
        });
    }`;
const firestoreFetchNew = `            // Merge firestore incidents with existing full state
            setCityState(prev => prev ? { ...prev, incidents: incs } : prev);
        });

        const unsubscribeRequests = onSnapshot(collection(db, "citizen_requests"), (snapshot) => {
            const reqs: any[] = [];
            snapshot.forEach((doc) => {
                reqs.push({ id: doc.id, ...doc.data() });
            });
            setCitizenRequests(reqs.sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
        });
    }`;
code = code.replace(firestoreFetchReplace, firestoreFetchNew);

// Add handleCitizenSubmitRequest function
const addIncidentReplace = `  const handleCitizenAddIncident = async (type: string, desc: string, lat: number, lng: number, imageBase64?: string) => {`;
const addIncidentNew = `  const handleCitizenSubmitRequest = async (serviceId: string, details: any) => {
    addAuditLog("ACTION", \`Citizen submitted request for \${serviceId}\`);
    try {
      if (db) {
        await addDoc(collection(db, "citizen_requests"), {
          serviceId,
          details,
          status: "Pending",
          timestamp: new Date().toISOString()
        });
      }
    } catch (err) {
      console.error("Error submitting request", err);
    }
  };

  const handleCitizenAddIncident = async (type: string, desc: string, lat: number, lng: number, imageBase64?: string) => {`;
code = code.replace(addIncidentReplace, addIncidentNew);

// Update SmartCitizenPortal props
const portalReplace = `            <SmartCitizenPortal
              language={language}
              onAddIncident={handleCitizenAddIncident}
              addAuditLog={addAuditLog}
            />`;
const portalNew = `            <SmartCitizenPortal
              language={language}
              onAddIncident={handleCitizenAddIncident}
              onSubmitRequest={handleCitizenSubmitRequest}
              citizenRequests={citizenRequests}
              addAuditLog={addAuditLog}
            />`;
code = code.replace(portalReplace, portalNew);

fs.writeFileSync('src/App.tsx', code);
