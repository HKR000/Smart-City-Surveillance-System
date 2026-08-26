const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const oldFetch = `    const fetchCityState = async () => {
    if (!db) {
        // mock fallback
        setCityState({
          weather: { temp: 32, condition: "Sunny", humidity: 50, windSpeed: 10, windDirection: "NE" },
          incidents: [
            {
              id: "INC-001",
              type: "Traffic Accident",
              location: { lat: 28.62, lng: 77.37 },
              status: "Active",
              severity: "High",
              timestamp: new Date().toISOString(),
              description: "Major collision at intersection",
              reportingSource: "CCTV",
              confidence: 0.95
            }
          ],
          drones: [],
          roads: [],
          sensors: [],
          intersections: [],
          stations: [],
          cctvCameras: []
        } as unknown as CityState);
        return;
    }
    
    const unsubscribeIncidents = onSnapshot(collection(db, "incidents"), (snapshot) => {
        const incs: any[] = [];
        snapshot.forEach((doc) => {
            incs.push({ id: doc.id, ...doc.data() });
        });
        setCityState(prev => prev ? { ...prev, incidents: incs } : prev);
    });

    // Also weather from some actual real-time API but keep mock for now
  };`;

const newFetch = `    const fetchCityState = async () => {
    try {
      const res = await fetch("/api/city/state");
      const fullState = await res.json();
      setCityState(fullState);
    } catch(err) {
      console.error("Failed to fetch initial state", err);
    }

    if (db) {
        const unsubscribeIncidents = onSnapshot(collection(db, "incidents"), (snapshot) => {
            const incs: any[] = [];
            snapshot.forEach((doc) => {
                incs.push({ id: doc.id, ...doc.data() });
            });
            // Merge firestore incidents with existing full state
            setCityState(prev => prev ? { ...prev, incidents: incs } : prev);
        });
    }
  };`;

code = code.replace(oldFetch, newFetch);

fs.writeFileSync('src/App.tsx', code);
