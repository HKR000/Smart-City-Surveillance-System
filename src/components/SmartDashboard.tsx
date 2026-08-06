import React from "react";
import { motion } from "motion/react";
import { 
  Car, 
  Zap, 
  Droplet, 
  Wind, 
  HeartPulse, 
  ShieldAlert, 
  Trash2, 
  MessageSquare, 
  CloudSun, 
  Users, 
  Wallet, 
  TrendingUp, 
  CheckCircle, 
  ArrowUpRight, 
  Activity,
  Play,
  ArrowRight
} from "lucide-react";
import { CityState } from "../types";

interface SmartDashboardProps {
  cityState: CityState | null;
  onNavigate: (tab: string) => void;
  language: "en" | "hi";
  onTriggerQuickAction: (actionName: string, category: string) => void;
}

export default function SmartDashboard({ 
  cityState, 
  onNavigate, 
  language,
  onTriggerQuickAction
}: SmartDashboardProps) {
  const isHindi = language === "hi";

  // Safeguard default values
  const avgTrafficSpeed = cityState?.roads?.[0]?.currentSpeed || 54;
  const avgTrafficCongestion = cityState?.roads?.[0]?.congestion || 18;
  const tempVal = cityState?.weather?.temp || 32;
  const weatherCond = cityState?.weather?.condition || "Sunny";
  const sensorsCount = cityState?.sensors?.length || 6;
  const activeIncidents = cityState?.incidents?.filter(i => i.status !== "Resolved") || [];

  const widgets = [
    {
      id: "traffic",
      titleEn: "Traffic Network",
      titleHi: "यातायात नेटवर्क",
      icon: <Car className="w-5 h-5 text-blue-400" />,
      statusEn: `${avgTrafficSpeed} km/h avg speed`,
      statusHi: `${avgTrafficSpeed} किमी/घंटा औसत गति`,
      trendEn: `${avgTrafficCongestion}% congestion index`,
      trendHi: `${avgTrafficCongestion}% भीड़ सूचकांक`,
      trendColor: avgTrafficCongestion > 40 ? "text-red-400" : "text-emerald-400",
      actionEn: "Adjust Light Timing",
      actionHi: "सिग्नल समय बदलें",
      targetPage: "transport",
      category: "Transport"
    },
    {
      id: "energy",
      titleEn: "Energy Grid",
      titleHi: "ऊर्जा ग्रिड",
      icon: <Zap className="w-5 h-5 text-yellow-400" />,
      statusEn: "1.2 GW Load // 84% Solar",
      statusHi: "1.2 GW लोड // 84% सौर ऊर्जा",
      trendEn: "+12.4% renewable output",
      trendHi: "+12.4% नवीकरणीय ऊर्जा",
      trendColor: "text-emerald-400",
      actionEn: "Optimize Solar Grid",
      actionHi: "सौर ऊर्जा अनुकूलित करें",
      targetPage: "energy",
      category: "Energy"
    },
    {
      id: "water",
      titleEn: "Water Analytics",
      titleHi: "जल विश्लेषिकी",
      icon: <Droplet className="w-5 h-5 text-cyan-400" />,
      statusEn: "98.4% supply purity index",
      statusHi: "98.4% शुद्धता सूचकांक",
      trendEn: "0 critical pipe leaks detected",
      trendHi: "0 पाइपलाइन रिसाव पाया गया",
      trendColor: "text-emerald-400",
      actionEn: "Perform Pressure Test",
      actionHi: "दबाव परीक्षण करें",
      targetPage: "water",
      category: "Water"
    },
    {
      id: "environment",
      titleEn: "Air Quality Index",
      titleHi: "वायु गुणवत्ता सूचकांक",
      icon: <Wind className="w-5 h-5 text-emerald-400" />,
      statusEn: "AQI 72 - Satisfactory",
      statusHi: "AQI 72 - संतोषजनक",
      trendEn: "-14 points from yesterday",
      trendHi: "कल से -14 अंक बेहतर",
      trendColor: "text-emerald-400",
      actionEn: "Deploy Misting Drones",
      actionHi: "फॉगिंग ड्रोन भेजें",
      targetPage: "environment",
      category: "Environment"
    },
    {
      id: "healthcare",
      titleEn: "Healthcare Services",
      titleHi: "स्वास्थ्य सेवाएं",
      icon: <HeartPulse className="w-5 h-5 text-pink-400" />,
      statusEn: "84 beds available in Sector 62",
      statusHi: "सेक्टर 62 में 84 बेड उपलब्ध",
      trendEn: "12 ambulances active & standby",
      trendHi: "12 एम्बुलेंस अलर्ट पर",
      trendColor: "text-blue-400",
      actionEn: "Triage Alert System",
      actionHi: "अस्पताल बेड अलर्ट भेजें",
      targetPage: "healthcare",
      category: "Healthcare"
    },
    {
      id: "emergency",
      titleEn: "Emergency Matrix",
      titleHi: "आपातकालीन मैट्रिक्स",
      icon: <ShieldAlert className="w-5 h-5 text-red-500" />,
      statusEn: `${activeIncidents.length} active incidents`,
      statusHi: `${activeIncidents.length} सक्रिय आपातकाल`,
      trendEn: "99.8% incident response safety",
      trendHi: "99.8% सुरक्षा प्रतिक्रिया दर",
      trendColor: "text-emerald-400",
      actionEn: "Deploy Tactical Drone",
      actionHi: "गश्ती ड्रोन भेजें",
      targetPage: "emergency",
      category: "Emergency"
    },
    {
      id: "waste",
      titleEn: "Waste Management",
      titleHi: "अपशिष्ट प्रबंधन",
      icon: <Trash2 className="w-5 h-5 text-zinc-400" />,
      statusEn: "92.4% smart bins cleared",
      statusHi: "92.4% कचरा पात्र साफ",
      trendEn: "+3.5% sorting efficiency",
      trendHi: "+3.5% दक्षता सुधार",
      trendColor: "text-emerald-400",
      actionEn: "Reroute Garbage Fleet",
      actionHi: "कचरा ट्रक मार्ग बदलें",
      targetPage: "transport",
      category: "Waste"
    },
    {
      id: "citizen",
      titleEn: "Citizen Complaints",
      titleHi: "नागरिक शिकायतें",
      icon: <MessageSquare className="w-5 h-5 text-purple-400" />,
      statusEn: "12 registered this week",
      statusHi: "इस सप्ताह 12 शिकायतें दर्ज",
      trendEn: "10 resolved within 24 hours",
      trendHi: "24 घंटे में 10 का समाधान",
      trendColor: "text-emerald-400",
      actionEn: "Draft Bulk Feedback",
      actionHi: "शिकायतें प्रेषित करें",
      targetPage: "citizen-portal",
      category: "Citizen Complaints"
    },
    {
      id: "weather",
      titleEn: "Weather Telemetry",
      titleHi: "मौसम टेलीमेट्री",
      icon: <CloudSun className="w-5 h-5 text-amber-400" />,
      statusEn: `${tempVal}°C // ${weatherCond}`,
      statusHi: `${tempVal}°C // ${weatherCond === "Sunny" ? "धूप" : "साफ"}`,
      trendEn: "Humidity 55% // Clear Skies",
      trendHi: "आर्द्रता 55% // साफ मौसम",
      trendColor: "text-zinc-400",
      actionEn: "Refresh Weather Grid",
      actionHi: "सेंसर ग्रिड रीसेट करें",
      targetPage: "environment",
      category: "Environment"
    },
    {
      id: "population",
      titleEn: "Active Population",
      titleHi: "सक्रिय जनसंख्या",
      icon: <Users className="w-5 h-5 text-teal-400" />,
      statusEn: "432,500 tracked commuters",
      statusHi: "432,500 ट्रैक किए गए यात्री",
      trendEn: "+1.2% density at Metro Gate-2",
      trendHi: "+1.2% मेट्रो गेट-2 पर भीड़",
      trendColor: "text-amber-400",
      actionEn: "Recalculate Density",
      actionHi: "भीड़ का पुनर्मूल्यांकन करें",
      targetPage: "transport",
      category: "Transport"
    },
    {
      id: "budget",
      titleEn: "Budget & Finance",
      titleHi: "बजट और वित्त",
      icon: <Wallet className="w-5 h-5 text-indigo-400" />,
      statusEn: "$84.2M Allocated Overall",
      statusHi: "$84.2M कुल आवंटित निधि",
      trendEn: "72% spent // Strictly audited",
      trendHi: "72% खर्च // पारदर्शी ऑडिट",
      trendColor: "text-emerald-400",
      actionEn: "Export Spending PDF",
      actionHi: "वित्तीय रिपोर्ट डाउनलोड करें",
      targetPage: "admin",
      category: "Admin"
    },
    {
      id: "projects",
      titleEn: "Project Milestones",
      titleHi: "परियोजना प्रगति",
      icon: <TrendingUp className="w-5 h-5 text-orange-400" />,
      statusEn: "8 Active Smart Initiatives",
      statusHi: "8 सक्रिय स्मार्ट योजनाएं",
      trendEn: "85.4% tracking on schedule",
      trendHi: "85.4% समय सीमा के भीतर",
      trendColor: "text-emerald-400",
      actionEn: "Analyze Project Delay",
      actionHi: "विलंब का आकलन करें",
      targetPage: "admin",
      category: "Admin"
    }
  ];

  return (
    <div className="space-y-6" id="dashboard-tab-view">
      {/* Top Welcome Panel */}
      <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full filter blur-xl pointer-events-none" />
        <div>
          <h2 className="text-xl md:text-2xl font-bold font-display text-white">
            {isHindi ? "स्मार्ट कमान डैशबोर्ड" : "Central Intelligence Hub"}
          </h2>
          <p className="text-zinc-400 text-xs md:text-sm font-sans mt-1">
            {isHindi 
              ? "रीयल-टाइम एआई सेंसर टेलीमेट्री, यातायात निगरानी और आपातकालीन मैट्रिक्स का त्वरित दृश्य।" 
              : "Overview of real-time sensory telemetry, crowd metrics, energy storage, and automated alarm systems."}
          </p>
        </div>
        <div className="flex gap-2 font-mono">
          <span className="text-xs bg-[#0b0c10] border border-white/10 px-3 py-1.5 rounded-lg text-blue-400 flex items-center gap-1.5 font-bold">
            <Activity className="w-4 h-4 animate-pulse" />
            {sensorsCount} {isHindi ? "नोड्स सक्रिय" : "NODES ACTIVE"}
          </span>
          <span className="text-xs bg-red-950/20 border border-red-500/20 px-3 py-1.5 rounded-lg text-red-400 font-bold uppercase">
            {activeIncidents.length} {isHindi ? "अलर्ट चालू" : "ALERTS"}
          </span>
        </div>
      </div>

      {/* 12 Bento Grid Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {widgets.map((w, index) => (
          <motion.div
            key={w.id}
            className="bg-slate-900/40 backdrop-blur-sm border border-white/10 hover:border-blue-500/30 rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/5 group"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.03 }}
          >
            {/* Header row */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-slate-950/50 border border-white/10 rounded-xl group-hover:border-blue-500/30 transition-all duration-300">
                  {w.icon}
                </div>
                <h3 className="text-sm font-bold font-display text-white tracking-wide">
                  {isHindi ? w.titleHi : w.titleEn}
                </h3>
              </div>
              <button 
                onClick={() => onNavigate(w.targetPage)}
                className="text-zinc-500 hover:text-blue-400 p-1 rounded transition-colors cursor-pointer"
                title="View in-depth module details"
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>

            {/* Status Value */}
            <div className="mb-2">
              <div className="text-base md:text-lg font-bold font-mono text-white tracking-tight leading-none group-hover:text-blue-300 transition-colors">
                {isHindi ? w.statusHi : w.statusEn}
              </div>
            </div>

            {/* Trend & Diagnostic */}
            <div className="text-[11px] font-sans flex items-center justify-between mb-4">
              <span className="text-zinc-500">{isHindi ? "सक्रिय प्रवृत्ति:" : "Trend:"}</span>
              <span className={`font-semibold font-mono ${w.trendColor}`}>
                {isHindi ? w.trendHi : w.trendEn}
              </span>
            </div>

            {/* Footer row with actions */}
            <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-white/5 font-mono text-[10px]">
              <button
                onClick={() => onTriggerQuickAction(w.actionEn, w.category)}
                className="bg-blue-600/10 hover:bg-blue-600 border border-blue-500/20 hover:border-blue-500 text-blue-400 hover:text-white py-1.5 px-2 rounded-lg text-center transition-all cursor-pointer font-bold leading-none uppercase truncate"
              >
                {isHindi ? w.actionHi : w.actionEn}
              </button>
              <button
                onClick={() => onNavigate(w.targetPage)}
                className="bg-slate-950/40 hover:bg-slate-800 border border-white/5 text-zinc-300 py-1.5 px-2 rounded-lg text-center transition-all cursor-pointer hover:text-white flex items-center justify-center gap-1 uppercase"
              >
                <span>{isHindi ? "विवरण" : "Details"}</span>
                <ArrowRight className="w-3 h-3 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
