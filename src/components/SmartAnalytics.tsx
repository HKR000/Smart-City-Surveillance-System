import React, { useState } from "react";
import { motion } from "motion/react";
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  PieChart, 
  Pie, 
  Cell 
} from "recharts";
import { 
  TrendingUp, 
  Zap, 
  Droplet, 
  Wind, 
  HeartPulse, 
  ShieldAlert, 
  Trash2, 
  Smile, 
  Building, 
  ThermometerSun 
} from "lucide-react";

interface SmartAnalyticsProps {
  language: "en" | "hi";
}

export default function SmartAnalytics({ language }: SmartAnalyticsProps) {
  const isHindi = language === "hi";
  const [analyticsTab, setAnalyticsTab] = useState<"infrastructure" | "society" | "environment">("infrastructure");

  // Colors for charts
  const BLUE = "#3b82f6";
  const EMERALD = "#10b981";
  const AMBER = "#f59e0b";
  const RED = "#ef4444";
  const PURPLE = "#8b5cf6";
  const PINK = "#ec4899";

  // Data 1: Traffic & Waste (Infrastructure)
  const infrastructureData = [
    { time: "00:00", traffic: 15, energy: 320, water: 420, waste: 20 },
    { time: "04:00", traffic: 10, energy: 280, water: 390, waste: 25 },
    { time: "08:00", traffic: 75, energy: 650, water: 840, waste: 70 },
    { time: "12:00", traffic: 60, energy: 980, water: 720, waste: 92 },
    { time: "16:00", traffic: 68, energy: 810, water: 610, waste: 85 },
    { time: "20:00", traffic: 90, energy: 1100, water: 950, waste: 40 },
    { time: "22:00", traffic: 45, energy: 750, water: 580, waste: 30 }
  ];

  // Data 2: Environment & Weather
  const environmentData = [
    { day: "Mon", aqi: 120, temp: 31, humidity: 62, emissions: 45 },
    { day: "Tue", aqi: 95, temp: 33, humidity: 58, emissions: 40 },
    { day: "Wed", aqi: 82, temp: 34, humidity: 55, emissions: 36 },
    { day: "Thu", aqi: 72, temp: 32, humidity: 60, emissions: 32 },
    { day: "Fri", aqi: 88, temp: 30, humidity: 65, emissions: 38 },
    { day: "Sat", aqi: 65, temp: 29, humidity: 70, emissions: 25 },
    { day: "Sun", aqi: 54, temp: 28, humidity: 72, emissions: 20 }
  ];

  // Data 3: Citizens & Public Welfare (Society)
  const societyData = [
    { month: "Jan", satisfaction: 75, govPerformance: 78, healthcareScore: 82, crimeRate: 35 },
    { month: "Feb", satisfaction: 78, govPerformance: 80, healthcareScore: 84, crimeRate: 32 },
    { month: "Mar", satisfaction: 80, govPerformance: 82, healthcareScore: 85, crimeRate: 28 },
    { month: "Apr", satisfaction: 85, govPerformance: 85, healthcareScore: 89, crimeRate: 24 },
    { month: "May", satisfaction: 83, govPerformance: 84, healthcareScore: 88, crimeRate: 25 },
    { month: "Jun", satisfaction: 89, govPerformance: 88, healthcareScore: 92, crimeRate: 19 }
  ];

  // Energy source allocation
  const energySourceData = [
    { name: "Solar Generation", value: 45, color: EMERALD },
    { name: "Wind Turbines", value: 25, color: BLUE },
    { name: "Municipal Battery", value: 15, color: PURPLE },
    { name: "Standard Grid", value: 15, color: RED }
  ];

  return (
    <div className="space-y-6" id="analytics-section-panel">
      {/* Upper header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold font-display text-white">
            {isHindi ? "नगर निगम विश्लेषिकी और रिपोर्ट" : "Municipal Analytics & Performance Reports"}
          </h2>
          <p className="text-zinc-400 text-xs md:text-sm font-sans">
            {isHindi 
              ? "स्मार्ट शहर के प्रमुख मेट्रिक्स जैसे प्रदूषण, ऊर्जा, अपराध, जल और परिवहन प्रवृत्तियों का डेटा विज़ुअलाइज़ेशन।" 
              : "Dynamic graphs charting traffic congestions, green solar grids, water flow rates, security vectors, and citizen feedback."}
          </p>
        </div>

        {/* Tab Controls */}
        <div className="bg-slate-950/60 p-1 rounded-xl border border-white/10 flex gap-1 self-start font-mono text-xs">
          <button
            onClick={() => setAnalyticsTab("infrastructure")}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              analyticsTab === "infrastructure" ? "bg-blue-600 text-white font-bold" : "text-zinc-400 hover:text-white"
            }`}
          >
            {isHindi ? "बुनियादी ढांचा" : "Infrastructure"}
          </button>
          <button
            onClick={() => setAnalyticsTab("environment")}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              analyticsTab === "environment" ? "bg-blue-600 text-white font-bold" : "text-zinc-400 hover:text-white"
            }`}
          >
            {isHindi ? "पर्यावरण" : "Environment"}
          </button>
          <button
            onClick={() => setAnalyticsTab("society")}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              analyticsTab === "society" ? "bg-blue-600 text-white font-bold" : "text-zinc-400 hover:text-white"
            }`}
          >
            {isHindi ? "समाज और कल्याण" : "Society & Security"}
          </button>
        </div>
      </div>

      {/* Main Charts Area */}
      {analyticsTab === "infrastructure" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Chart 1: Traffic Trends */}
          <div className="lg:col-span-8 bg-slate-900/40 border border-white/10 rounded-2xl p-5 flex flex-col">
            <h3 className="text-sm font-bold font-display text-white flex items-center gap-2 mb-4">
              <TrendingUp className="w-4 h-4 text-blue-400" />
              {isHindi ? "१. यातायात और संचलन रुझान" : "1. Hourly Traffic Congestion Trends"}
            </h3>
            <div className="h-[280px] w-full font-mono text-[10px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={infrastructureData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorTraffic" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={BLUE} stopOpacity={0.4}/>
                      <stop offset="95%" stopColor={BLUE} stopOpacity={0.01}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                  <XAxis dataKey="time" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "8px" }} />
                  <Legend />
                  <Area type="monotone" dataKey="traffic" name={isHindi ? "यातायात भीड़ (%)" : "Congestion Rate (%)"} stroke={BLUE} fillOpacity={1} fill="url(#colorTraffic)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Energy Usage Sources */}
          <div className="lg:col-span-4 bg-slate-900/40 border border-white/10 rounded-2xl p-5 flex flex-col justify-between">
            <h3 className="text-sm font-bold font-display text-white flex items-center gap-2 mb-4">
              <Zap className="w-4 h-4 text-yellow-400" />
              {isHindi ? "२. ऊर्जा स्रोत आवंटन" : "2. Active Energy Generation Sources"}
            </h3>
            <div className="h-[200px] w-full flex justify-center items-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={energySourceData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {energySourceData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-1.5 pt-3 border-t border-white/5">
              {energySourceData.map((src, idx) => (
                <div key={idx} className="flex items-center justify-between text-[10px] font-mono">
                  <div className="flex items-center gap-1.5 text-zinc-400">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: src.color }} />
                    <span>{src.name}</span>
                  </div>
                  <span className="text-white font-bold">{src.value}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Chart 3: Water Consumption */}
          <div className="lg:col-span-6 bg-slate-900/40 border border-white/10 rounded-2xl p-5 flex flex-col">
            <h3 className="text-sm font-bold font-display text-white flex items-center gap-2 mb-4">
              <Droplet className="w-4 h-4 text-cyan-400" />
              {isHindi ? "३. पानी की दैनिक खपत" : "3. Water Distribution & Pipeline Consumption"}
            </h3>
            <div className="h-[220px] w-full font-mono text-[10px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={infrastructureData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorWater" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#22d3ee" stopOpacity={0.01}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                  <XAxis dataKey="time" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid rgba(255,255,255,0.15)" }} />
                  <Area type="monotone" dataKey="water" name={isHindi ? "वितरण (केएल/घंटा)" : "Water Outflow (KL/h)"} stroke="#22d3ee" fillOpacity={1} fill="url(#colorWater)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 4: Waste Collection */}
          <div className="lg:col-span-6 bg-slate-900/40 border border-white/10 rounded-2xl p-5 flex flex-col">
            <h3 className="text-sm font-bold font-display text-white flex items-center gap-2 mb-4">
              <Trash2 className="w-4 h-4 text-zinc-400" />
              {isHindi ? "४. कचरा संकलन दक्षता" : "4. Solid Waste Collection & Bin Fill Rates"}
            </h3>
            <div className="h-[220px] w-full font-mono text-[10px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={infrastructureData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                  <XAxis dataKey="time" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid rgba(255,255,255,0.15)" }} />
                  <Bar dataKey="waste" name={isHindi ? "अपशिष्ट संकलित (टन)" : "Waste Tonnage"} fill="#94a3b8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {analyticsTab === "environment" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Chart 5: Pollution Levels */}
          <div className="lg:col-span-6 bg-slate-900/40 border border-white/10 rounded-2xl p-5 flex flex-col">
            <h3 className="text-sm font-bold font-display text-white flex items-center gap-2 mb-4">
              <Wind className="w-4 h-4 text-emerald-400" />
              {isHindi ? "५. वायु प्रदूषण और उत्सर्जन सूचकांक" : "5. Air Quality Index (AQI) Trends"}
            </h3>
            <div className="h-[260px] w-full font-mono text-[10px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={environmentData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                  <XAxis dataKey="day" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid rgba(255,255,255,0.15)" }} />
                  <Bar dataKey="aqi" name="AQI Level" fill={EMERALD} radius={[4, 4, 0, 0]}>
                    {environmentData.map((entry, index) => {
                      const col = entry.aqi > 100 ? RED : entry.aqi > 80 ? AMBER : EMERALD;
                      return <Cell key={`cell-${index}`} fill={col} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 6: Weather Trends */}
          <div className="lg:col-span-6 bg-slate-900/40 border border-white/10 rounded-2xl p-5 flex flex-col">
            <h3 className="text-sm font-bold font-display text-white flex items-center gap-2 mb-4">
              <ThermometerSun className="w-4 h-4 text-amber-400" />
              {isHindi ? "६. साप्ताहिक तापमान और आर्द्रता टेलीमेट्री" : "6. Weekly Weather & Temperature Telemetry"}
            </h3>
            <div className="h-[260px] w-full font-mono text-[10px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={environmentData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                  <XAxis dataKey="day" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid rgba(255,255,255,0.15)" }} />
                  <Legend />
                  <Line type="monotone" dataKey="temp" name={isHindi ? "तापमान (°C)" : "Temperature (°C)"} stroke={AMBER} strokeWidth={3} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="humidity" name={isHindi ? "आर्द्रता (%)" : "Humidity (%)"} stroke={BLUE} strokeWidth={2} strokeDasharray="4 4" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {analyticsTab === "society" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Chart 7: Citizen Satisfaction & Gov Performance */}
          <div className="lg:col-span-7 bg-slate-900/40 border border-white/10 rounded-2xl p-5 flex flex-col">
            <h3 className="text-sm font-bold font-display text-white flex items-center gap-2 mb-4">
              <Smile className="w-4 h-4 text-purple-400" />
              {isHindi ? "७. नागरिक संतुष्टि और शासकीय निष्पादन" : "7. Citizen Satisfaction vs. Government Performance"}
            </h3>
            <div className="h-[260px] w-full font-mono text-[10px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={societyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSatisfaction" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={PURPLE} stopOpacity={0.3}/>
                      <stop offset="95%" stopColor={PURPLE} stopOpacity={0.01}/>
                    </linearGradient>
                    <linearGradient id="colorGov" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={BLUE} stopOpacity={0.3}/>
                      <stop offset="95%" stopColor={BLUE} stopOpacity={0.01}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                  <XAxis dataKey="month" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid rgba(255,255,255,0.15)" }} />
                  <Legend />
                  <Area type="monotone" dataKey="satisfaction" name={isHindi ? "नागरिक संतुष्टि (%)" : "Satisfaction Index (%)"} stroke={PURPLE} fillOpacity={1} fill="url(#colorSatisfaction)" strokeWidth={2} />
                  <Area type="monotone" dataKey="govPerformance" name={isHindi ? "शासकीय प्रदर्शन (%)" : "Admin Performance (%)"} stroke={BLUE} fillOpacity={1} fill="url(#colorGov)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 8: Healthcare & Crime Statistics */}
          <div className="lg:col-span-5 bg-slate-900/40 border border-white/10 rounded-2xl p-5 flex flex-col justify-between">
            <h3 className="text-sm font-bold font-display text-white flex items-center gap-2 mb-4">
              <ShieldAlert className="w-4 h-4 text-red-500" />
              {isHindi ? "८. स्वास्थ्य क्षमता बनाम अपराध सूचकांक" : "8. Healthcare Capacity vs. Crime Rates"}
            </h3>
            <div className="h-[220px] w-full font-mono text-[10px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={societyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                  <XAxis dataKey="month" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid rgba(255,255,255,0.15)" }} />
                  <Legend />
                  <Line type="monotone" dataKey="healthcareScore" name={isHindi ? "स्वास्थ्य सूचकांक" : "Health Index"} stroke={PINK} strokeWidth={2.5} />
                  <Line type="monotone" dataKey="crimeRate" name={isHindi ? "अपराध दर (%)" : "Crime Ratio (%)"} stroke={RED} strokeWidth={2} strokeDasharray="3 3" />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-[#12131a] border border-white/5 rounded-lg p-3 text-[10px] text-zinc-400 leading-normal">
              🛡️ {isHindi ? "सुरक्षा टिप्पणी: समन्वित एआई-कैमरों और स्वायत्त हवाई प्रणालियों के गश्त संचालन के बाद अपराध दर में १८% की भारी कमी आई है।" : "Security Note: Targeted drone patrols and active GNN camera tracking have yielded an aggregate 18% reduction in street-level incidents."}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
