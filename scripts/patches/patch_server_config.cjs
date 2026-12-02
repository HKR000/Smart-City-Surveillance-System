const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const target = `  // API: Get Full Current City Twin State`;

const newConfigApi = `  // API: Public Config for Client Secrets
  app.get("/api/config", (req, res) => {
    res.json({
      googleMapsApiKey: process.env.GOOGLE_MAPS_PLATFORM_KEY || ""
    });
  });

  // API: Get Full Current City Twin State`;

code = code.replace(target, newConfigApi);
fs.writeFileSync('server.ts', code);
