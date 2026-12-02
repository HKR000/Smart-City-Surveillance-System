const fs = require('fs');
let code = fs.readFileSync('src/components/SmartHome.tsx', 'utf8');

code = code.replace(
  'interface SmartHomeProps {\n  onNavigate: (page: string) => void;\n  language: "en" | "hi";\n}',
  'interface SmartHomeProps {\n  onNavigate: (page: string) => void;\n  language: "en" | "hi";\n  userRole: "admin" | "citizen";\n}'
);

code = code.replace(
  'export default function SmartHome({ onNavigate, language }: SmartHomeProps) {',
  'export default function SmartHome({ onNavigate, language, userRole }: SmartHomeProps) {'
);

const buttonsTarget = `          {/* Call to Actions */}
          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <button
              onClick={() => onNavigate("dashboard")}
              className="px-6 py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-sm transition-all shadow-lg shadow-blue-600/20 hover:shadow-blue-500/30 flex items-center justify-center gap-2 group cursor-pointer"
            >
              <span>{isHindi ? "डैशबोर्ड का अन्वेषण करें" : "Explore Dashboard"}</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>

            <button
              onClick={() => onNavigate("map")}
              className="px-6 py-3.5 bg-slate-900/85 hover:bg-slate-800/80 border border-white/10 hover:border-white/20 text-white font-semibold rounded-xl text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 text-emerald-400 animate-pulse" />
              <span>{isHindi ? "लाइव डेमो देखें" : "View Live Demo"}</span>
            </button>
          </div>`;

const newButtons = `          {/* Call to Actions */}
          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            {userRole === "admin" ? (
              <>
                <button
                  onClick={() => onNavigate("dashboard")}
                  className="px-6 py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-sm transition-all shadow-lg shadow-blue-600/20 hover:shadow-blue-500/30 flex items-center justify-center gap-2 group cursor-pointer"
                >
                  <span>{isHindi ? "डैशबोर्ड का अन्वेषण करें" : "Explore Dashboard"}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>

                <button
                  onClick={() => onNavigate("map")}
                  className="px-6 py-3.5 bg-slate-900/85 hover:bg-slate-800/80 border border-white/10 hover:border-white/20 text-white font-semibold rounded-xl text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 text-emerald-400 animate-pulse" />
                  <span>{isHindi ? "लाइव डेमो देखें" : "View Live Demo"}</span>
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => onNavigate("citizen-portal")}
                  className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-sm transition-all shadow-lg shadow-emerald-600/20 hover:shadow-emerald-500/30 flex items-center justify-center gap-2 group cursor-pointer"
                >
                  <span>{isHindi ? "नागरिक पोर्टल" : "Citizen Portal"}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>

                <button
                  onClick={() => onNavigate("ai-assistant")}
                  className="px-6 py-3.5 bg-slate-900/85 hover:bg-slate-800/80 border border-white/10 hover:border-white/20 text-white font-semibold rounded-xl text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" />
                  <span>{isHindi ? "एआई सहायक" : "AI Assistant"}</span>
                </button>
              </>
            )}
          </div>`;

code = code.replace(buttonsTarget, newButtons);
fs.writeFileSync('src/components/SmartHome.tsx', code);
