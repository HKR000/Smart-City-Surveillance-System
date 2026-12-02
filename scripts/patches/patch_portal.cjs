const fs = require('fs');
let code = fs.readFileSync('src/components/SmartCitizenPortal.tsx', 'utf8');

// Update Props
code = code.replace(
  'onAddIncident?: (type: string, desc: string, lat: number, lng: number) => void;',
  'onAddIncident?: (type: string, desc: string, lat: number, lng: number, imageBase64?: string) => void;'
);

// Add state for file upload
const stateHookPos = code.indexOf('const [issueDesc, setIssueDesc] = useState("");');
const insertState = `  const [issueDesc, setIssueDesc] = useState("");\n  const [mediaFile, setMediaFile] = useState<string | null>(null);`;
code = code.replace('const [issueDesc, setIssueDesc] = useState("");', insertState);

// File input handler
const handleFile = `  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setMediaFile(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };`;

// Insert the file handler right before `const handleWorkflowSubmit`
code = code.replace('const handleWorkflowSubmit = () => {', handleFile + '\n\n  const handleWorkflowSubmit = () => {');

// Update onAddIncident call inside handleWorkflowSubmit
const oldCall = `        onAddIncident(
          selectedService?.id === "emergency-sos" ? "Medical Emergency" : (issueType as any),
          issueDesc || \`Reported via Citizen Portal: \${issueType} at \${issueLoc}\`,
          28.6273, // Noida sector 62 coordinates
          77.3725
        );`;
const newCall = `        onAddIncident(
          selectedService?.id === "emergency-sos" ? "Medical Emergency" : (issueType as any),
          issueDesc || \`Reported via Citizen Portal: \${issueType} at \${issueLoc}\`,
          28.6273, // Noida sector 62 coordinates
          77.3725,
          mediaFile || undefined
        );`;
code = code.replace(oldCall, newCall);

// Add the file input to the form
const formField = `                        <div>
                          <label className="text-zinc-500 text-[10px] uppercase block mb-1">Geographical Zone</label>`;

const newFormField = `                        <div>
                          <label className="text-zinc-500 text-[10px] uppercase block mb-1">Upload Media (Image/Video max 5MB)</label>
                          <input 
                            type="file" 
                            accept="image/*,video/*"
                            onChange={handleFileUpload}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-zinc-400 font-sans focus:outline-none focus:border-blue-500/40 text-xs"
                          />
                          {mediaFile && <span className="text-emerald-400 text-[10px] block mt-1">Media attached successfully</span>}
                        </div>
                        <div>
                          <label className="text-zinc-500 text-[10px] uppercase block mb-1">Geographical Zone</label>`;

code = code.replace(formField, newFormField);

fs.writeFileSync('src/components/SmartCitizenPortal.tsx', code);
