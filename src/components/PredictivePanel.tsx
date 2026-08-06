import { useEffect, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import { ForecastData } from "../types";
import { TrendingUp, BarChart2, Info, X } from "lucide-react";

export default function PredictivePanel() {
  const [showInfo, setShowInfo] = useState(false);
  const [forecastData, setForecastData] = useState<ForecastData[]>([]);

  const fetchForecast = async () => {
    try {
      const response = await fetch("/api/city/forecast");
      const data = await response.json();
      setForecastData(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchForecast();
    const interval = setInterval(fetchForecast, 15000); // refresh forecast periodically
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col h-full bg-[#080808] border border-white/10 rounded-xl overflow-hidden font-sans">
      {/* Header */}
      <div className="bg-[#0a0a0a] px-4 py-3 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-cyan-400" />
          <span className="font-display font-medium tracking-wide text-white text-sm">
            Predictive AI Forecast
          </span>
          <button
            type="button"
            onClick={() => setShowInfo(!showInfo)}
            className="text-[10px] text-cyan-400 hover:text-cyan-300 underline decoration-cyan-400/20 font-medium cursor-pointer ml-1 flex items-center gap-0.5"
            title="What this section shows"
          >
            <Info className="w-3 h-3" />
            Explain
          </button>
        </div>
        <span className="text-[9px] bg-white/5 text-slate-400 font-mono border border-white/10 px-1.5 py-0.5 rounded">
          PatchTST Hybrid
        </span>
      </div>

      {showInfo && (
        <div className="bg-cyan-950/20 border-b border-white/10 p-3.5 text-slate-300 text-[11px] leading-relaxed relative">
          <button
            onClick={() => setShowInfo(false)}
            className="absolute top-2 right-2 text-slate-500 hover:text-white cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
          <div className="font-semibold text-white mb-1.5 flex items-center gap-1 font-display">
            <TrendingUp className="w-3.5 h-3.5 text-cyan-400" />
            Predictive AI Engine
          </div>
          <p className="mb-2">
            This panel shows continuous time-series forecasts projecting critical urban parameters 3 hours into the future.
          </p>
          <ul className="space-y-1.5 list-disc list-inside text-slate-400 pl-1">
            <li><strong className="text-slate-200">Traffic Index:</strong> Predicts congestion index over time using custom deep transformer learning (PatchTST).</li>
            <li><strong className="text-slate-200">Flood & Power:</strong> Plots dynamic hydrometer flood risk percentages alongside electrical grid load demand forecasts.</li>
          </ul>
        </div>
      )}

      <div className="p-4 flex flex-col gap-4">
        {/* Chart 1: Traffic Congestion Area Chart */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-slate-400 font-bold uppercase tracking-wider">Traffic Congestion Index (+3 hours)</span>
            <span className="text-amber-400">Peak expected 18:00</span>
          </div>

          <div className="h-28 w-full bg-[#050505] rounded border border-white/5 p-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={forecastData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorTraffic" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="time" stroke="#64748b" fontSize={9} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={9} domain={[0, 100]} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0a0a0a", borderColor: "rgba(255,255,255,0.1)" }}
                  labelStyle={{ color: "#94a3b8", fontSize: 9 }}
                  itemStyle={{ color: "#f59e0b", fontSize: 9 }}
                />
                <Area type="monotone" dataKey="trafficCongestion" stroke="#f59e0b" fillOpacity={1} fill="url(#colorTraffic)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Flood risk & Power Demand lines */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-slate-400 font-bold uppercase tracking-wider">Flood Risk & Power Grid Load</span>
            <span className="text-rose-400">Underpass Hydrometers Online</span>
          </div>

          <div className="h-28 w-full bg-[#050505] rounded border border-white/5 p-1">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={forecastData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="time" stroke="#64748b" fontSize={9} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={9} domain={[0, 100]} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0a0a0a", borderColor: "rgba(255,255,255,0.1)" }}
                  labelStyle={{ color: "#94a3b8", fontSize: 9 }}
                  itemStyle={{ fontSize: 9 }}
                />
                <Line type="monotone" dataKey="floodRisk" stroke="#ef4444" strokeWidth={1.5} dot={{ r: 1 }} name="Flood Risk %" />
                <Line type="monotone" dataKey="energyDemand" stroke="#06b6d4" strokeWidth={1.5} dot={{ r: 1 }} name="Grid Load %" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
