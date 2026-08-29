const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const target = `        {/* 3. SUB-BAR: METRIC LEDGERS */}
        <div className="bg-[#070a14] border-b border-white/5 py-2.5 px-4 md:px-6 flex items-center justify-end gap-4 font-mono text-[11px] text-zinc-400 shrink-0">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded-lg border border-white/5">
              <Clock className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
              <span className="text-white font-bold">
                {timeStr || "00:00:00"}
              </span>
            </div>

            <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded-lg border border-white/5">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span>
                ALERTS:{" "}
                <strong className="text-white">{activeIncidents.length}</strong>
              </span>
            </div>

            <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded-lg border border-white/5">
              <CloudSun className="w-3.5 h-3.5 text-amber-400" />
              <span>{cityState.weather.temp}°C Sunny</span>
            </div>
          </div>
        </div>`;

const newSubbar = `        {/* 3. SUB-BAR: METRIC LEDGERS */}
        {userRole === "admin" && (
          <div className="bg-[#070a14] border-b border-white/5 py-2.5 px-4 md:px-6 flex items-center justify-end gap-4 font-mono text-[11px] text-zinc-400 shrink-0">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded-lg border border-white/5">
                <Clock className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                <span className="text-white font-bold">
                  {timeStr || "00:00:00"}
                </span>
              </div>

              <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded-lg border border-white/5">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                <span>
                  ALERTS:{" "}
                  <strong className="text-white">{activeIncidents.length}</strong>
                </span>
              </div>

              <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded-lg border border-white/5">
                <CloudSun className="w-3.5 h-3.5 text-amber-400" />
                <span>{cityState.weather.temp}°C Sunny</span>
              </div>
            </div>
          </div>
        )}`;

code = code.replace(target, newSubbar);
fs.writeFileSync('src/App.tsx', code);
