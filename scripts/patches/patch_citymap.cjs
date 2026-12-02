const fs = require('fs');
let code = fs.readFileSync('src/components/CityMap.tsx', 'utf8');

// 1. Remove top level constants
const topLevelRegex = /\/\/ Get API Key and validity status\nconst API_KEY =[\s\S]*?const hasValidKey = [^\n]*\n/;
code = code.replace(topLevelRegex, '');

// 2. Add state and effect inside CityMap
const cityMapStartRegex = /export default function CityMap\([^)]+\) {\n/;

code = code.replace(cityMapStartRegex, (match) => {
  return match + `  const [apiKey, setApiKey] = useState("");
  const [hasValidKey, setHasValidKey] = useState(false);
  const [isConfigLoaded, setIsConfigLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/config")
      .then(r => r.json())
      .then(data => {
        const key = data.googleMapsApiKey || "";
        setApiKey(key);
        const isValid = Boolean(key) && key !== "YOUR_API_KEY" && key.trim() !== "";
        setHasValidKey(isValid);
        setMapMode(isValid ? "google" : "leaflet");
        setIsConfigLoaded(true);
      })
      .catch(e => {
        console.error("Failed to load config", e);
        setIsConfigLoaded(true);
      });
  }, []);\n\n`;
});

// 3. Update mapMode state initialization
code = code.replace(
  `const [mapMode, setMapMode] = useState<"google" | "leaflet">(hasValidKey ? "google" : "leaflet");`,
  `const [mapMode, setMapMode] = useState<"google" | "leaflet">("leaflet");`
);

// 4. Update APIProvider usage
code = code.replace(
  `<APIProvider apiKey={API_KEY} version="weekly">`,
  `<APIProvider apiKey={apiKey} version="weekly">`
);

fs.writeFileSync('src/components/CityMap.tsx', code);
