const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Update Sensors
code = code.replace(
  'name: "Model Town Underpass Hydrometer",',
  'name: "NH-24 Underpass Hydrometer (Noida Authority)",'
);
code = code.replace(
  'name: "Sec-62 Metro US-AQI Node",',
  'name: "UPPCB Air Quality Station (Sector-62)",'
);
code = code.replace(
  'name: "Fortis Hospital T-Point",',
  'name: "Fortis Hospital Crossing (UP Police Traffic)",'
);

// Update Drones
code = code.replace(
  'name: "Hawk-Eye Alpha",',
  'name: "Noida Police Drone Squad Alpha",'
);
code = code.replace(
  'name: "SkyGuard Beta",',
  'name: "UP Traffic Police Drone Beta",'
);

// Update Stations
code = code.replace(
  'name: "Indogulf Hospital (Sec-62)",',
  'name: "Kailash Hospital (Govt Empaneled, Sec-27)",'
);

fs.writeFileSync('server.ts', code);
