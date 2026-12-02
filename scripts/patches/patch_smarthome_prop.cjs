const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  '<SmartHome onNavigate={handleTabChange} language={language} />',
  '<SmartHome onNavigate={handleTabChange} language={language} userRole={userRole} />'
);

fs.writeFileSync('src/App.tsx', code);
