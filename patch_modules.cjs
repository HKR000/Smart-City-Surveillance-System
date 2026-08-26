const fs = require('fs');
let code = fs.readFileSync('src/components/SmartModules.tsx', 'utf8');

const targetBlock = `                    <div className="flex justify-between items-end mt-1">
                      <span className="text-[10px] text-zinc-500 font-mono bg-black/40 px-2 py-0.5 rounded">
                        COORD: {inc.location.lat.toFixed(4)}, {inc.location.lng.toFixed(4)}
                      </span>
                      {inc.status !== "Resolved" && (
                        <button 
                          onClick={() => onResolveIncident(inc.id)}
                          className="bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-400 border border-emerald-500/30 px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-colors"
                        >
                          Resolve & Close
                        </button>
                      )}
                    </div>`;

const replaceBlock = `                    {inc.imageUrl && (
                      <div className="mt-2">
                        <img src={inc.imageUrl} alt="Incident Report Media" className="h-32 object-cover rounded border border-white/10" />
                        <span className="text-[9px] text-blue-400 block mt-1 uppercase font-bold">Public Media Attachment Included</span>
                      </div>
                    )}
                    <div className="flex justify-between items-end mt-1">
                      <span className="text-[10px] text-zinc-500 font-mono bg-black/40 px-2 py-0.5 rounded">
                        COORD: {inc.location.lat.toFixed(4)}, {inc.location.lng.toFixed(4)}
                      </span>
                      {inc.status !== "Resolved" && (
                        <button 
                          onClick={() => onResolveIncident(inc.id)}
                          className="bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-400 border border-emerald-500/30 px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-colors"
                        >
                          Resolve & Close
                        </button>
                      )}
                    </div>`;

code = code.replace(targetBlock, replaceBlock);

fs.writeFileSync('src/components/SmartModules.tsx', code);
