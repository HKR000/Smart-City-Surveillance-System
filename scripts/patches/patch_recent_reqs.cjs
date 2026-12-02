const fs = require('fs');
let code = fs.readFileSync('src/components/SmartCitizenPortal.tsx', 'utf8');

const targetLine = `          </motion.div>
        ))}
      </div>

      {/* Guided Workflow Dialog Drawer */}`;

const newSection = `          </motion.div>
        ))}
      </div>

      {/* Proof of Database Reality: Live Citizen Requests */}
      {citizenRequests && citizenRequests.length > 0 && (
        <div className="mt-8 border border-white/10 bg-slate-900/30 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4 border-b border-white/10 pb-3">
            <Activity className="w-5 h-5 text-emerald-400 animate-pulse" />
            <h3 className="text-white font-bold text-sm font-display tracking-wide">
              {language === "hi" ? "मेरे हालिया अनुरोध (लाइव डेटाबेस)" : "My Recent Requests (Live Database Sync)"}
            </h3>
            <span className="ml-auto text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20 font-mono">
              REAL-TIME FIRESTORE
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {citizenRequests.slice(0, 6).map((req: any) => (
              <div key={req.id} className="bg-black/40 border border-white/5 rounded-xl p-4 flex flex-col justify-between">
                <div>
                  <span className="text-blue-400 text-[11px] font-mono uppercase font-bold block mb-1 tracking-wider">
                    {req.serviceId.replace("-", " ")}
                  </span>
                  <p className="text-zinc-300 text-xs font-sans line-clamp-2">
                    {req.details?.description || req.details?.billType || req.details?.schemeSelected || req.details?.certType || req.details?.apptDept || "Submission Details"}
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-white/5 flex items-center justify-between">
                  <span className="text-zinc-500 text-[10px] font-sans">
                    {new Date(req.timestamp).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: 'short', timeStyle: 'short' })}
                  </span>
                  <span className="text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase">
                    {req.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Guided Workflow Dialog Drawer */}`;

code = code.replace(targetLine, newSection);

fs.writeFileSync('src/components/SmartCitizenPortal.tsx', code);
