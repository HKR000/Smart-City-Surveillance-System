const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const match = /setCityState\(\{\s*weather: \{ temp: 32, condition: "Sunny", aqi: 150 \},\s*incidents: \[\s*\{\s*id: "INC-001"[^\]]*\]\s*\},\s*nodes: \[\],\s*drones: \[\],\s*signals: \[\]\s*\}\s*as unknown as CityState\);/m;

const replacement = `setCityState({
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
    } as unknown as CityState);`;

if (code.includes('setCityState({')) {
  // It's safer to just replace the whole fetchCityState function
  const funcMatch = /const fetchCityState = async \(\) => \{[\s\S]*?\};\s*useEffect\(\(\) => \{/m;
  const newFunc = `const fetchCityState = async () => {
    // mock fetch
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
  };

  useEffect(() => {`;
  code = code.replace(funcMatch, newFunc);
  fs.writeFileSync('src/App.tsx', code);
  console.log("Fixed fetchCityState");
}
