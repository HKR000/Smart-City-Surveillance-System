const fs = require('fs');
let code = fs.readFileSync('src/components/SmartCitizenPortal.tsx', 'utf8');

const targetSection = `        {/* Default View: Grid of Actions */}
        {!selectedService && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 p-4 md:p-6">
            {services.map((service) => (`;

const myRequestsUI = `        {/* Default View: Grid of Actions */}
        {!selectedService && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-4 md:p-6 space-y-6">
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
            {services.map((service) => (
              <button
                key={service.id}
                onClick={() => handleServiceSelect(service)}
                className={\`flex flex-col gap-3 p-4 rounded-2xl border border-white/5 bg-slate-900/50 hover:bg-slate-800 transition-colors text-left cursor-pointer group\`}
              >
                <div className={\`w-10 h-10 rounded-xl flex items-center justify-center \${service.color} border transition-colors\`}>
                  {service.icon}
                </div>
                <div>
                  <h4 className="text-white text-sm font-bold font-display tracking-tight group-hover:text-blue-300 transition-colors">
                    {isHindi ? service.titleHi : service.titleEn}
                  </h4>
                  <p className="text-zinc-500 text-[10px] mt-1 line-clamp-2 font-sans leading-relaxed">
                    {isHindi ? service.descHi : service.descEn}
                  </p>
                </div>
              </button>
            ))}
            </div>

            {/* My Recent Requests / Proof of Reality */}
            {citizenRequests && citizenRequests.length > 0 && (
              <div className="mt-8 border-t border-white/10 pt-6">
                <h3 className="text-white font-bold text-sm mb-4 font-display flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-400" />
                  {isHindi ? "मेरे हालिया अनुरोध (लाइव डेटाबेस)" : "My Recent Requests (Live Database)"}
                </h3>
                <div className="space-y-3">
                  {citizenRequests.slice(0, 5).map((req: any) => (
                    <div key={req.id} className="bg-black/30 border border-white/5 rounded-xl p-3 flex justify-between items-center">
                      <div>
                        <span className="text-blue-400 text-[10px] font-mono uppercase font-bold block mb-0.5">
                          {req.serviceId.replace("-", " ")}
                        </span>
                        <span className="text-zinc-300 text-xs font-sans">
                          {new Date(req.timestamp).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded-md text-[10px] font-mono font-bold uppercase inline-block">
                          {req.status}
                        </span>
                        <p className="text-zinc-500 text-[9px] mt-1 font-sans">UID: {req.id.substring(0, 8)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
`;

code = code.replace(/        \{\/\* Default View: Grid of Actions \*\/\}.*?          <\/motion\.div>\n        \)}/s, myRequestsUI);

fs.writeFileSync('src/components/SmartCitizenPortal.tsx', code);
