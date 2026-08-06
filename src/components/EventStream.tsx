import { useEffect, useState } from "react";
import { AlertCircle, Activity, RefreshCw, Radio, Info, X } from "lucide-react";

interface LiveEvent {
  id: string;
  type: string;
  data: any;
  timestamp: string;
}

export default function EventStream() {
  const [showInfo, setShowInfo] = useState(false);
  const [events, setEvents] = useState<LiveEvent[]>([]);

  const fetchEvents = async () => {
    try {
      const response = await fetch("/api/city/live-events");
      const data = await response.json();
      setEvents(data.reverse()); // latest first
    } catch (e) {
      console.error("Failed to fetch event stream:", e);
    }
  };

  const clearEvents = async () => {
    try {
      await fetch("/api/city/clear-events", { method: "POST" });
      setEvents([]);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchEvents();
    const interval = setInterval(fetchEvents, 4000);
    return () => clearInterval(interval);
  }, []);

  const getEventBadgeStyle = (type: string) => {
    switch (type) {
      case "INCIDENT_TRIGGERED":
        return "bg-rose-500/15 text-rose-400 border border-rose-500/30";
      case "DRONE_DISPATCHED":
      case "DRONE_SURVEY_START":
        return "bg-purple-500/15 text-purple-400 border border-purple-500/30";
      case "RL_SIGNAL_OPTIMIZED":
        return "bg-cyan-500/15 text-cyan-400 border border-cyan-500/30";
      case "TRAFFIC_UPDATE":
        return "bg-amber-500/15 text-amber-400 border border-amber-500/30";
      default:
        return "bg-white/5 text-slate-400 border border-white/10";
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#080808] border border-white/10 rounded-xl overflow-hidden font-sans">
      {/* Header */}
      <div className="bg-[#0a0a0a] px-4 py-3 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-cyan-400 animate-pulse" />
          <span className="font-display font-medium tracking-wide text-white text-sm">Real-Time Event Pipeline</span>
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
        <button
          onClick={clearEvents}
          className="text-[10px] text-slate-500 hover:text-slate-300 font-mono flex items-center gap-1 transition cursor-pointer"
        >
          <RefreshCw className="w-2.5 h-2.5" /> Clear Pipeline
        </button>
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
            <Radio className="w-3.5 h-3.5 text-cyan-400" />
            Real-Time Event Feed
          </div>
          <p className="mb-2">
            The event log aggregates live asynchronous streams across active city systems:
          </p>
          <ul className="space-y-1.5 list-disc list-inside text-slate-400 pl-1">
            <li><strong className="text-slate-200">Incident Logs:</strong> Immediate reporting of fires, crashes, waterlogging, or system shutdowns.</li>
            <li><strong className="text-slate-200">Drone Dispatch:</strong> Autonomous dispatch events tracking aerial surveys and real-time visual-lock.</li>
            <li><strong className="text-slate-200">Policy Triggers:</strong> Signal controller status updates, acoustic spikes, and high decibel alarms.</li>
          </ul>
        </div>
      )}

      {/* Events Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 max-h-[260px]">
        {events.length > 0 ? (
          events.map((evt) => (
            <div
              key={evt.id}
              className="p-2.5 rounded-lg bg-[#050505] border border-white/5 flex flex-col gap-1.5 hover:border-white/10 transition"
            >
              {/* Top row */}
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className={`px-1.5 py-0.5 rounded ${getEventBadgeStyle(evt.type)} font-bold`}>
                  {evt.type}
                </span>
                <span className="text-slate-500">
                  {new Date(evt.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                </span>
              </div>

              {/* Data body */}
              <p className="text-[11px] text-slate-300 font-sans leading-relaxed">
                {evt.type === "INCIDENT_TRIGGERED" && (
                  <span>
                    New incident reported: <strong className="text-white">{evt.data.type}</strong> severity level is{" "}
                    <strong className="text-rose-400">{evt.data.severity}</strong>. Coordinates: {evt.data.location.lat.toFixed(4)}, {evt.data.location.lng.toFixed(4)}. {evt.data.description}
                  </span>
                )}
                {evt.type === "DRONE_DISPATCHED" && (
                  <span>
                    Drone launched: dispatched standby quadcopter to focus area. Target:{" "}
                    <strong className="text-white">{evt.data.targetIncidentId}</strong>. Real-time visual lock is established.
                  </span>
                )}
                {evt.type === "DRONE_SURVEY_START" && (
                  <span>
                    Drone <strong className="text-white">{evt.data.droneId}</strong> arrived at target. Active stream initialized. Analyzing damage matrix.
                  </span>
                )}
                {evt.type === "RL_SIGNAL_OPTIMIZED" && (
                  <span>
                    Reinforcement Learning PPO optimized crossing signal. Next state:{" "}
                    <strong className="text-cyan-400 font-bold">{evt.data.state}</strong>. Congestion score reward is{" "}
                    <span className="text-white font-semibold">{evt.data.rewardScore}</span>.
                  </span>
                )}
                {evt.type === "TRAFFIC_UPDATE" && (
                  <span>
                    YOLO Camera segment flux warning. Road segment <strong className="text-white">{evt.data.name}</strong> is now at{" "}
                    <span className="text-amber-400 font-bold">{evt.data.congestion}% congestion</span>.
                  </span>
                )}
                {evt.type === "ACOUSTIC_ANOMALY" && (
                  <span>
                    Acoustic sensor <strong className="text-white">{evt.data.sensorId}</strong> triggered: unusual spike at{" "}
                    <strong className="text-rose-400">{evt.data.decibels} dB</strong>. Sound type matches high decibel emergency.
                  </span>
                )}
                {evt.type === "INCIDENT_RESOLVED" && (
                  <span>
                    Emergency marked as RESOLVED. Scene secure. Dispatched drones are returning to base.
                  </span>
                )}
              </p>
            </div>
          ))
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-600 gap-1.5 py-12 font-mono">
            <Activity className="w-5 h-5 text-slate-700 animate-pulse" />
            <span className="text-[10px]">LISTENING FOR EVENTS...</span>
          </div>
        )}
      </div>
    </div>
  );
}
