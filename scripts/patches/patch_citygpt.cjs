const fs = require('fs');
let code = fs.readFileSync('src/components/CityGPT.tsx', 'utf8');

code = code.replace('export default function CityGPT() {', 'export default function CityGPT({ cityState }: { cityState?: any }) {');

code = code.replace(
  'body: JSON.stringify({ message: textToSend }),',
  'body: JSON.stringify({ message: textToSend, cityState }),'
);

fs.writeFileSync('src/components/CityGPT.tsx', code);
