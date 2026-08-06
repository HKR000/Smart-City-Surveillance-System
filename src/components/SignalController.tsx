import { useState } from "react";
import { SignalIntersection } from "../types";
import { Cpu, RotateCcw, AlertTriangle, Info, X } from "lucide-react";

interface SignalControllerProps {
  intersections: SignalIntersection[];
  onRefresh: () => void;
}

export default function SignalController({ intersections, onRefresh }: SignalControllerProps) {
  const [showInfo, setShowInfo] = useState(false);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const optimizeSignal = async (intersectionId: string) => {
    setLoadingId(intersectionId);
    try {
      const response = await fetch("/api/city/optimize-signals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intersectionId }),
      });
      if (response.ok) {
        onRefresh();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingId(null);
    }
  };

  const getSignalColor = (state: string) => {
    switch (state) {
      case "RED":
        return "bg-rose-500 shadow-[0_0_10px_#f43f5e]";
      case "YELLOW":
        return "bg-amber-500 shadow-[0_0_10px_#f59e0b]";
      case "GREEN":
        return "bg-cyan-500 shadow-[0_0_10px_#06b6d4]";
      default:
        return "bg-slate-700";
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#080808] border border-white/10 rounded-xl overflow-hidden font-sans">
      {/* Header */}
      <div className="bg-[#0a0a0a] px-4 py-3 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-cyan-400" />
          <span className="font-display font-medium tracking-wide text-white text-sm">
            Signal RL Core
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
        <span className="text-[10px] bg-cyan-500/10 text-cyan-400 font-mono border border-cyan-500/20 px-1.5 py-0.5 rounded">
          PPO Policy Active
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
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            Reinforcement Learning Control
          </div>
          <p className="mb-2">
            Optimizes signal phase splits dynamically. Uses a Proximal Policy Optimization (PPO) policy to maximize traffic flux reward.
          </p>
          <ul className="space-y-1.5 list-disc list-inside text-slate-400 pl-1">
            <li><strong className="text-slate-200">Lane Queues:</strong> Live countdown of waiting vehicles at North/South/East/West sectors.</li>
            <li><strong className="text-slate-200">Invoke PPO:</strong> Simulates model evaluation to allocate green light phases to the lanes with heaviest queuing.</li>
          </ul>
        </div>
      )}

      {/* Grid of crossings */}
      <div className="p-4 space-y-3.5 max-h-[300px] overflow-y-auto">
        <p className="text-[10px] text-slate-400 leading-relaxed font-sans">
          Direct action commands dispatch real-time micro-allocation adjustments, minimizing wait times at heavily congested bottlenecks using our neural reward function.
        </p>

        {intersections.map((int) => {
          const totalQueue = int.laneQueues.north + int.laneQueues.south + int.laneQueues.east + int.laneQueues.west;
          const isCongested = totalQueue > 40;

          return (
            <div
              key={int.id}
              className="p-3 rounded-lg bg-[#050505] border border-white/5 flex flex-col gap-2.5"
            >
              {/* Row 1: Name and Signal */}
              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="font-display font-bold text-white text-xs">{int.name}</span>
                  <span className="text-[9px] text-slate-500 font-mono">ID: {int.id}</span>
                </div>

                <div className="flex items-center gap-2.5">
                  {/* Traffic Light */}
                  <div className="flex items-center gap-1.5 bg-black/40 border border-white/10 px-2 py-1 rounded-full">
                    <span className={`w-2 h-2 rounded-full ${int.state === "RED" ? getSignalColor("RED") : "bg-rose-950"}`} />
                    <span className={`w-2 h-2 rounded-full ${int.state === "YELLOW" ? getSignalColor("YELLOW") : "bg-amber-950"}`} />
                    <span className={`w-2 h-2 rounded-full ${int.state === "GREEN" ? getSignalColor("GREEN") : "bg-cyan-950"}`} />
                  </div>
                </div>
              </div>

              {/* Row 2: Queues and Optimization stats */}
              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono border-t border-white/5 pt-2 text-slate-400">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9px] text-slate-500 font-bold uppercase">Lane Queues (Cars)</span>
                  <div className="flex gap-2">
                    <span>N: <b className="text-slate-350">{int.laneQueues.north}</b></span>
                    <span>S: <b className="text-slate-350">{int.laneQueues.south}</b></span>
                    <span>E: <b className="text-slate-350">{int.laneQueues.east}</b></span>
                    <span>W: <b className="text-slate-350">{int.laneQueues.west}</b></span>
                  </div>
                </div>

                <div className="flex flex-col items-end justify-between">
                  <span className="text-[9px] text-slate-500 font-bold uppercase">Optimized Reward</span>
                  <div className="flex items-center gap-1">
                    {isCongested && <AlertTriangle className="w-3.5 h-3.5 text-amber-500 animate-pulse" />}
                    <span className="text-cyan-400 font-bold">{int.rewardScore || "0.00"}</span>
                  </div>
                </div>
              </div>

              {/* Optimization Action button */}
              <button
                disabled={loadingId === int.id}
                onClick={() => optimizeSignal(int.id)}
                className="w-full bg-white/5 hover:bg-white/10 hover:border-cyan-500/50 disabled:bg-[#050505] border border-white/10 text-slate-300 py-1.5 rounded text-[10px] font-mono transition flex items-center justify-center gap-1 cursor-pointer"
              >
                {loadingId === int.id ? (
                  <>
                    <RotateCcw className="w-3 h-3 animate-spin text-cyan-400" /> Calculating optimum phase...
                  </>
                ) : (
                  <>
                    <Cpu className="w-3 h-3 text-cyan-400" /> Invoke PPO Optimizing Cycle
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
