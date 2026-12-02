const fs = require('fs');
let code = fs.readFileSync('src/components/CityMap.tsx', 'utf8');

const target = `  return (
    <div className="relative w-full h-full min-h-[380px] rounded-xl overflow-hidden border border-zinc-800/80 bg-zinc-950 flex flex-col md:flex-row">`;

const newCode = `  if (!isConfigLoaded) {
    return (
      <div className="w-full h-full min-h-[380px] bg-slate-900 rounded-xl border border-white/5 overflow-hidden flex flex-col justify-center items-center">
        <div className="text-zinc-400 font-mono text-xs flex flex-col items-center">
          <span className="w-6 h-6 rounded-full border-2 border-blue-500 border-t-transparent animate-spin mb-4"></span>
          <span>INITIALIZING GIS SUBSYSTEM...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[380px] rounded-xl overflow-hidden border border-zinc-800/80 bg-zinc-950 flex flex-col md:flex-row">`;

code = code.replace(target, newCode);
fs.writeFileSync('src/components/CityMap.tsx', code);
