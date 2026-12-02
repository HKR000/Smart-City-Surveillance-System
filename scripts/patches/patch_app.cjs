const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace('<CityGPT />', '<CityGPT cityState={cityState} />');

fs.writeFileSync('src/App.tsx', code);
