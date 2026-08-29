import React from "react";
import { motion } from "motion/react";
import { ArrowRight, Play, Cpu, Shield, Zap, Globe, Sparkles } from "lucide-react";

interface SmartHomeProps {
  onNavigate: (page: string) => void;
  language: "en" | "hi";
  userRole: "admin" | "citizen";
}

export default function SmartHome({ onNavigate, language, userRole }: SmartHomeProps) {
  const isHindi = language === "hi";

  return (
    <div className="relative min-h-[calc(100vh-140px)] flex flex-col items-center justify-center overflow-hidden px-4 py-12 md:py-20" id="home-view-container">
      {/* Dynamic Ambient Background Gradients */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full filter blur-[100px] pointer-events-none animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-500/5 rounded-full filter blur-[120px] pointer-events-none" />

      <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
        {/* Left Side: Hero Text Content */}
        <motion.div 
          className="lg:col-span-7 flex flex-col text-left space-y-6"
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
        >
          {/* Tagline Badge */}
          <div className="inline-flex items-center gap-2 self-start px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full text-xs font-mono text-blue-400">
            <Sparkles className="w-3.5 h-3.5 animate-spin" />
            <span>{isHindi ? "एआई-संचालित शहरी व्यवस्था" : "AI-Powered Urban Engine"}</span>
          </div>

          {/* Heading */}
          <h1 className="text-4xl md:text-6xl font-extrabold font-display leading-tight tracking-tight text-white">
            {isHindi ? (
              <>
                एक बेहतर कल के लिए <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">स्मार्ट शहरों</span> का निर्माण
              </>
            ) : (
              <>
                Building <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">Smarter Cities</span> for a Better Tomorrow
              </>
            )}
          </h1>

          {/* Description */}
          <p className="text-zinc-400 text-sm md:text-base leading-relaxed max-w-2xl font-sans">
            {isHindi 
              ? "कृत्रिम बुद्धिमत्ता (AI), सुरक्षित इंटरनेट ऑफ थिंग्स (IoT) सेंसर और रीयल-टाइम डिजिटल ट्विन तकनीक का उपयोग करके नोएडा सेक्टर-62 और जुड़े हुए गलियारों में सार्वजनिक सुरक्षा, यातायात दक्षता, सतत ऊर्जा प्रबंधन और नागरिक सेवाओं को नया आकार दें।"
              : "Leverage advanced AI core systems, secure IoT sensor telemetry, and responsive spatial digital twins to reshape public safety, minimize traffic bottlenecks, conserve energy, and empower citizens in Sector 62 Noida & nationwide."}
          </p>

          {/* Call to Actions */}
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
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-6 pt-8 border-t border-white/5 font-mono">
            <div>
              <div className="text-xl md:text-2xl font-bold text-white tracking-tight">99.8%</div>
              <div className="text-[10px] text-zinc-500 uppercase tracking-widest mt-1">
                {isHindi ? "सिस्टम अपटाइम" : "System Uptime"}
              </div>
            </div>
            <div>
              <div className="text-xl md:text-2xl font-bold text-blue-400 tracking-tight">&lt; 15ms</div>
              <div className="text-[10px] text-zinc-500 uppercase tracking-widest mt-1">
                {isHindi ? "एआई प्रोसेसिंग" : "AI Latency"}
              </div>
            </div>
            <div>
              <div className="text-xl md:text-2xl font-bold text-emerald-400 tracking-tight">12,450+</div>
              <div className="text-[10px] text-zinc-500 uppercase tracking-widest mt-1">
                {isHindi ? "सक्रिय आईओटी नोड्स" : "Active IoT Sensors"}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Right Side: Visual Smart City Grid */}
        <motion.div 
          className="lg:col-span-5 relative flex justify-center items-center"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.1 }}
        >
          {/* Smart City Illustration Canvas */}
          <div className="w-full aspect-square max-w-[420px] rounded-2xl bg-gradient-to-br from-slate-900/60 to-slate-950/60 border border-white/5 shadow-2xl relative flex items-center justify-center overflow-hidden">
            {/* Grid Pattern */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:24px_24px] opacity-25" />

            {/* Glowing Rings */}
            <div className="absolute w-72 h-72 border border-blue-500/10 rounded-full animate-spin [animation-duration:15s]" />
            <div className="absolute w-52 h-52 border border-emerald-500/15 rounded-full animate-spin [animation-duration:10s] [animation-direction:reverse]" />
            <div className="absolute w-32 h-32 border border-cyan-500/20 rounded-full animate-pulse" />

            {/* Simulated Floating UI Badges */}
            <div className="absolute top-6 left-6 bg-slate-950/80 border border-blue-500/20 px-3 py-1.5 rounded-lg text-[10px] font-mono text-blue-400 flex items-center gap-2 shadow-lg animate-bounce [animation-duration:4s]">
              <Cpu className="w-3.5 h-3.5" />
              <span>YOLO Camera Core: ACTIVE</span>
            </div>

            <div className="absolute bottom-10 right-6 bg-slate-950/80 border border-emerald-500/20 px-3 py-1.5 rounded-lg text-[10px] font-mono text-emerald-400 flex items-center gap-2 shadow-lg animate-bounce [animation-duration:5s]">
              <Shield className="w-3.5 h-3.5" />
              <span>Security Hub: SECURED</span>
            </div>

            <div className="absolute top-2/3 left-4 bg-slate-950/80 border border-purple-500/20 px-3 py-1.5 rounded-lg text-[10px] font-mono text-purple-400 flex items-center gap-2 shadow-lg animate-bounce [animation-duration:6s]">
              <Zap className="w-3.5 h-3.5 text-yellow-400 animate-pulse" />
              <span>Smart Grid: OPTIMIZED</span>
            </div>

            {/* Vector Animated Skyline Map Visual */}
            <svg viewBox="0 0 200 200" className="w-48 h-48 text-zinc-600/40 relative z-0">
              <path d="M 20,180 L 20,130 L 40,110 L 60,130 L 60,180" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M 65,180 L 65,90 L 85,70 L 105,90 L 105,180" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M 110,180 L 110,120 L 130,100 L 150,120 L 150,180" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M 155,180 L 155,140 L 175,120 L 195,140 L 195,180" fill="none" stroke="currentColor" strokeWidth="2" />
              <line x1="10" y1="180" x2="190" y2="180" stroke="currentColor" strokeWidth="3" />
              
              {/* Dynamic Connection Lines representing Data Highways */}
              <motion.line 
                x1="20" y1="130" x2="110" y2="120" 
                stroke="#0284c7" strokeWidth="1.5" strokeDasharray="4 4"
                animate={{ strokeDashoffset: [0, -20] }}
                transition={{ repeat: Infinity, duration: 4, ease: "linear" }}
              />
              <motion.line 
                x1="65" y1="90" x2="155" y2="140" 
                stroke="#10b981" strokeWidth="1.5" strokeDasharray="4 4"
                animate={{ strokeDashoffset: [0, 20] }}
                transition={{ repeat: Infinity, duration: 5, ease: "linear" }}
              />

              {/* Pulsing Target nodes */}
              <circle cx="20" cy="130" r="3" fill="#38bdf8" className="animate-ping" />
              <circle cx="65" cy="90" r="3" fill="#34d399" className="animate-pulse" />
              <circle cx="155" cy="140" r="3" fill="#34d399" className="animate-ping" />
              <circle cx="110" cy="120" r="3" fill="#38bdf8" className="animate-pulse" />
            </svg>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
