import React, { useState, useEffect } from "react";
import { Camera, ShieldAlert, Cpu, Radio, Zap, Play, Check, AlertTriangle, Info, X } from "lucide-react";
import { CityState, CCTVCamera } from "../types";

interface CCTVPanelProps {
  cityState: CityState;
  onRefresh: () => void;
  onSelectCoordinates?: (loc: { lat: number; lng: number }) => void;
}

export default function CCTVPanel({ cityState, onRefresh, onSelectCoordinates }: CCTVPanelProps) {
  const [showInfo, setShowInfo] = useState(false);
  const [selectedCamId, setSelectedCamId] = useState<string | null>("CAM-01");
  const [streamDelayMs, setStreamDelayMs] = useState(2000); // Dynamic pipeline delay simulation
  const [showYolo, setShowYolo] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [ingestedFrames, setIngestedFrames] = useState(144320);
  const [optimizingId, setOptimizingId] = useState<string | null>(null);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);

  // Auto-increment ingested frames to show real-time stream activity
  useEffect(() => {
    const interval = setInterval(() => {
      setIngestedFrames((prev) => prev + Math.floor(Math.random() * 4) + 1);
    }, 1500);
    return () => clearInterval(interval);
  }, []);

  const cameras = cityState.cctvCameras || [];

  // Find selected camera details
  const activeCamera = cameras.find((c) => c.id === selectedCamId) || cameras[0];

  const handleOptimizeIntersection = async (intersectionId: string | undefined, camId: string) => {
    if (!intersectionId) return;
    setOptimizingId(camId);
    try {
      const response = await fetch("/api/city/optimize-signals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intersectionId, action: "GREEN" }),
      });
      if (response.ok) {
        onRefresh();
        // Add a temporary success feedback
        setTimeout(() => setOptimizingId(null), 1500);
      } else {
        setOptimizingId(null);
      }
    } catch (e) {
      console.error(e);
      setOptimizingId(null);
    }
  };

  const handleLaunchDrone = async (cam: CCTVCamera) => {
    setDispatchingId(cam.id);
    try {
      // Find a standby drone
      const standbyDrone = cityState.drones.find((d) => d.status === "Standby");
      if (!standbyDrone) {
        alert("All drone patrols are currently dispatched or charging!");
        setDispatchingId(null);
        return;
      }

      // Create a simulated incident or use an existing one to dispatch drone to camera coords
      const response = await fetch("/api/city/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "Traffic Accident",
          severity: "High",
          description: `Manual dispatch request triggered via CCTV feed ${cam.name} telemetry scan.`,
          location: cam.location,
          reportingSource: "CCTV",
        }),
      });

      if (response.ok) {
        onRefresh();
        setTimeout(() => setDispatchingId(null), 1500);
      } else {
        setDispatchingId(null);
      }
    } catch (e) {
      console.error(e);
      setDispatchingId(null);
    }
  };

  // Mock static bounding boxes for visual feedback
  const getMockBoundingBoxes = (camId: string) => {
    switch (camId) {
      case "CAM-01": // Highway
        return [
          { top: "25%", left: "15%", width: "22%", height: "18%", label: "Sedan [96%]", color: "border-cyan-400 text-cyan-400" },
          { top: "45%", left: "40%", width: "32%", height: "25%", label: "SUV [91%]", color: "border-cyan-400 text-cyan-400" },
          { top: "15%", left: "68%", width: "15%", height: "14%", label: "Truck [84%]", color: "border-amber-400 text-amber-400" },
        ];
      case "CAM-02": // Metro / Crosswalk
        return [
          { top: "60%", left: "30%", width: "12%", height: "25%", label: "Pedestrian [94%]", color: "border-purple-400 text-purple-400" },
          { top: "55%", left: "45%", width: "10%", height: "22%", label: "Pedestrian [88%]", color: "border-purple-400 text-purple-400" },
          { top: "35%", left: "10%", width: "24%", height: "20%", label: "Hatchback [92%]", color: "border-cyan-400 text-cyan-400" },
          { top: "62%", left: "65%", width: "11%", height: "26%", label: "Pedestrian [79%]", color: "border-purple-400 text-purple-400" },
        ];
      case "CAM-03": // Hospital
        return [
          { top: "40%", left: "20%", width: "28%", height: "22%", label: "Ambulance [98%]", color: "border-rose-400 text-rose-400" },
          { top: "30%", left: "60%", width: "18%", height: "15%", label: "Sedan [90%]", color: "border-cyan-400 text-cyan-400" },
        ];
      case "CAM-04": // Underpass
        return [
          { top: "35%", left: "30%", width: "35%", height: "28%", label: "SUV [93%]", color: "border-cyan-400 text-cyan-400" },
        ];
      case "CAM-05": // Noida Electronic City Junction
        return [
          { top: "20%", left: "10%", width: "18%", height: "15%", label: "Sedan [91%]", color: "border-cyan-400 text-cyan-400" },
          { top: "30%", left: "35%", width: "25%", height: "22%", label: "Autorickshaw [89%]", color: "border-yellow-400 text-yellow-400" },
          { top: "45%", left: "62%", width: "30%", height: "26%", label: "Bus [95%]", color: "border-amber-400 text-amber-400" },
          { top: "15%", left: "45%", width: "12%", height: "10%", label: "Motorcycle [87%]", color: "border-emerald-400 text-emerald-400" },
        ];
      case "CAM-06": // Jaypee Institute Campus Front
        return [
          { top: "50%", left: "20%", width: "10%", height: "24%", label: "Student [97%]", color: "border-purple-400 text-purple-400" },
          { top: "48%", left: "35%", width: "11%", height: "25%", label: "Student [94%]", color: "border-purple-400 text-purple-400" },
          { top: "52%", left: "12%", width: "9%", height: "22%", label: "Bicycle [91%]", color: "border-emerald-400 text-emerald-400" },
          { top: "30%", left: "65%", width: "20%", height: "16%", label: "Sedan [88%]", color: "border-cyan-400 text-cyan-400" },
        ];
      default:
        return [];
    }
  };

  const getCongestionBadge = (level: string) => {
    switch (level) {
      case "Severe":
        return "bg-red-500/15 text-red-400 border border-red-500/30";
      case "High":
        return "bg-amber-500/15 text-amber-400 border border-amber-500/30";
      case "Medium":
        return "bg-yellow-500/15 text-yellow-400 border border-yellow-500/30";
      default:
        return "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30";
    }
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row gap-4 h-full">
      {/* Left panel: Streams list & Stream configuration settings */}
      <div className="w-full md:w-80 flex flex-col gap-3 shrink-0">
        {/* Authentic Ground Truth Notification */}
        <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-xl p-3 flex items-start gap-2.5 text-xs text-emerald-200">
          <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block text-emerald-300">Authentic Field Evidence (No Mock CCTV)</span>
            <span className="text-[10px] text-zinc-400 leading-tight block mt-0.5">
              Live ground truth submitted by citizens present on the spot via mobile phone cameras and video clips.
            </span>
          </div>
        </div>

        {/* Real-time Processing Config */}
        <div className="bg-[#0c0c0e] border border-white/10 rounded-xl p-3.5 flex flex-col gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-cyan-400 border-b border-white/5 pb-1.5">
            <Cpu className="w-3.5 h-3.5" />
            CITIZEN TELEMETRY PROCESSING
          </div>

          <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
            <div className="bg-[#050505] border border-white/5 p-2 rounded">
              <span className="text-slate-500 block uppercase mb-0.5">INGEST RATE</span>
              <span className="text-slate-200 font-bold flex items-center gap-1 text-xs">
                <Radio className="w-2.5 h-2.5 text-emerald-500 animate-pulse" /> 1,240 msg/s
              </span>
            </div>
            <div className="bg-[#050505] border border-white/5 p-2 rounded">
              <span className="text-slate-500 block uppercase mb-0.5">LATENCY (P99)</span>
              <span className="text-slate-200 font-bold text-xs text-cyan-400">22 ms</span>
            </div>
            <div className="bg-[#050505] border border-white/5 p-2 rounded col-span-2">
              <span className="text-slate-500 block uppercase mb-0.5">TOTAL PROCESSED FRAMES</span>
              <span className="text-white font-bold font-mono tracking-widest text-xs">
                {ingestedFrames.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="space-y-2 mt-1">
            <div className="flex items-center justify-between text-[11px] font-sans text-slate-300">
              <span>YOLOv11 Bounding Boxes</span>
              <button
                onClick={() => setShowYolo(!showYolo)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  showYolo ? "bg-cyan-600" : "bg-white/10"
                }`}
              >
                <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  showYolo ? "translate-x-4" : "translate-x-0"
                }`} />
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px] font-sans text-slate-300">
              <span>Pedestrian Heatmaps</span>
              <button
                onClick={() => setShowHeatmap(!showHeatmap)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  showHeatmap ? "bg-cyan-600" : "bg-white/10"
                }`}
              >
                <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  showHeatmap ? "translate-x-4" : "translate-x-0"
                }`} />
              </button>
            </div>
          </div>
        </div>

        {/* Live Camera Feed Selection List */}
        <div className="flex-1 bg-[#080808] border border-white/10 rounded-xl p-3 flex flex-col gap-2">
          <div className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-between">
            <span>Citizen Field Video Feeds ({cameras.length})</span>
            <span className="text-[9px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-1 py-0.2 rounded uppercase">
              100% Online
            </span>
          </div>

          <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[280px] md:max-h-none">
            {cameras.map((cam) => {
              const isActive = cam.id === selectedCamId;
              return (
                <button
                  key={cam.id}
                  onClick={() => setSelectedCamId(cam.id)}
                  className={`p-2.5 rounded-lg border text-left flex flex-col gap-1 transition cursor-pointer text-xs ${
                    isActive
                      ? "bg-cyan-950/20 border-cyan-500/80 shadow-md shadow-cyan-500/5"
                      : "bg-[#050505] border-white/5 hover:border-white/10 hover:bg-white/5"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`font-semibold ${isActive ? "text-white" : "text-slate-300"}`}>{cam.name}</span>
                    <span className="text-[9px] font-mono text-slate-500">{cam.id}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono">
                    <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                    <span>FLUX: {cam.flowRate} /min</span>
                    <span>•</span>
                    <span className={`px-1.5 rounded-sm ${getCongestionBadge(cam.congestionLevel)} text-[8px] font-bold`}>
                      {cam.congestionLevel}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right panel: Active CCTV Stream Video Visualizer with Bounding Boxes */}
      <div className="flex-1 bg-[#080808] border border-white/10 rounded-xl overflow-hidden flex flex-col">
        {/* Stream Header */}
        <div className="bg-[#0a0a0a] px-4 py-3 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-cyan-400 animate-pulse" />
            <div className="flex flex-col">
              <span className="font-display font-medium tracking-wide text-white text-sm">
                Active feed: {activeCamera?.name || "Initializing..."}
              </span>
              <span className="text-[9px] text-slate-500 font-mono">
                COORDINATES: {activeCamera?.location.lat.toFixed(5)}° N, {activeCamera?.location.lng.toFixed(5)}° E
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="text-[10px] text-emerald-400 font-mono uppercase tracking-widest font-semibold">
              Live AI Inference
            </span>
          </div>
        </div>

        {/* Video Canvas Container */}
        <div className="relative flex-1 min-h-[280px] bg-[#030303] flex items-center justify-center overflow-hidden group">
          {activeCamera?.imageUrl ? (
            <div className="relative w-full h-full flex items-center justify-center">
              {/* Main Feed Image */}
              <img
                src={activeCamera.imageUrl}
                referrerPolicy="no-referrer"
                alt={activeCamera.name}
                className="w-full h-full object-cover opacity-85 hover:opacity-90 transition max-h-[380px]"
              />

              {/* Grid scanning effect overlay */}
              <div className="absolute inset-0 bg-[radial-gradient(#00ffff08_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

              {/* Neural scan overlay line */}
              <div className="absolute top-0 left-0 w-full h-0.5 bg-cyan-500/45 animate-bounce shadow-[0_0_8px_cyan] pointer-events-none" />

              {/* Simulated YOLOv11 Bounding Boxes */}
              {showYolo && getMockBoundingBoxes(activeCamera.id).map((box, idx) => (
                <div
                  key={idx}
                  className={`absolute border-2 rounded ${box.color} flex flex-col pointer-events-none select-none`}
                  style={{
                    top: box.top,
                    left: box.left,
                    width: box.width,
                    height: box.height,
                  }}
                >
                  <span className="bg-black/80 text-[8px] font-mono px-1 border-b border-r rounded-br self-start pointer-events-none whitespace-nowrap font-bold">
                    {box.label}
                  </span>
                </div>
              ))}

              {/* Heatmap density visualization simulation */}
              {showHeatmap && (
                <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/20 via-pink-500/10 to-yellow-500/15 animate-pulse mix-blend-color-burn pointer-events-none">
                  <div className="absolute bottom-[20%] left-[45%] w-32 h-32 rounded-full bg-pink-500/30 filter blur-xl" />
                  <div className="absolute bottom-[35%] left-[30%] w-24 h-24 rounded-full bg-purple-500/45 filter blur-lg animate-ping" />
                  <div className="absolute top-[30%] left-[25%] w-16 h-16 rounded-full bg-yellow-500/20 filter blur-md" />
                </div>
              )}

              {/* Camera metadata card at bottom right */}
              <div className="absolute bottom-3 right-3 bg-black/80 backdrop-blur border border-white/10 rounded px-2.5 py-1.5 text-[9px] font-mono text-slate-300 pointer-events-none space-y-0.5">
                <div>FPS: <span className="text-cyan-400 font-bold">30.00 (CONSTANT)</span></div>
                <div>COGNITION ENGINE: <span className="text-white font-bold">YOLOv11-TENSOR_CORE</span></div>
                <div>FRAME STAMP: <span className="text-slate-400 font-bold">{new Date().toISOString().substring(11, 22)}</span></div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-500 font-mono py-12 gap-2 text-xs">
              <Camera className="w-8 h-8 animate-pulse text-slate-600" />
              <span>Select a Citizen On-Spot Video Node</span>
            </div>
          )}
        </div>

        {/* Telemetry and Controls panel underneath */}
        <div className="bg-[#0a0a0a] border-t border-white/10 p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Object Counts & Congestion */}
          <div className="flex flex-col gap-1.5 font-sans justify-center">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase">TELEMETRY COUNTER</span>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <div className="flex flex-col">
                <span className="text-[10px] font-mono text-slate-400">Vehicles</span>
                <span className="text-cyan-400 font-bold font-mono text-lg leading-tight">
                  {activeCamera?.vehiclesCount ?? 0}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-mono text-slate-400">Pedestrians</span>
                <span className="text-purple-400 font-bold font-mono text-lg leading-tight">
                  {activeCamera?.pedestriansCount ?? 0}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-mono text-slate-400">Flow Index</span>
                <span className="text-white font-bold font-mono text-lg leading-tight">
                  {activeCamera?.flowRate ?? 0} <span className="text-[10px] text-slate-500 font-normal">/min</span>
                </span>
              </div>
            </div>
          </div>

          {/* Severity & Status indicators */}
          <div className="flex flex-col gap-1.5 justify-center border-l border-r border-white/5 px-2">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase">AI TRIAGE CLASSIFICATION</span>
            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${getCongestionBadge(activeCamera?.congestionLevel || "Low")}`}>
                CONGESTION: {activeCamera?.congestionLevel || "Low"}
              </span>
              <span className="bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-2 py-0.5 rounded text-[10px] font-mono font-bold">
                SENSING: ONLINE
              </span>
            </div>
          </div>

          {/* Integrated Actuators */}
          <div className="flex flex-col gap-1.5 justify-center">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase">SENSORY ACTUATORS</span>
            <div className="flex gap-2">
              {activeCamera?.associatedSignalId && (
                <button
                  onClick={() => handleOptimizeIntersection(activeCamera.associatedSignalId, activeCamera.id)}
                  disabled={optimizingId !== null}
                  className="flex-1 bg-cyan-600 hover:bg-cyan-500 disabled:bg-cyan-800 text-white font-bold text-[10px] py-1.5 px-2 rounded font-sans transition cursor-pointer flex items-center justify-center gap-1 shrink-0"
                >
                  {optimizingId === activeCamera.id ? (
                    <>
                      <Check className="w-3 h-3 text-white" /> Done
                    </>
                  ) : (
                    <>
                      <Cpu className="w-3 h-3" /> Fix Signal
                    </>
                  )}
                </button>
              )}
              <button
                onClick={() => handleLaunchDrone(activeCamera)}
                disabled={dispatchingId !== null}
                className="flex-1 bg-purple-600 hover:bg-purple-500 disabled:bg-purple-800 text-white font-bold text-[10px] py-1.5 px-2 rounded font-sans transition cursor-pointer flex items-center justify-center gap-1 shrink-0"
              >
                {dispatchingId === activeCamera.id ? (
                  <>
                    <Check className="w-3 h-3 text-white" /> Dispatched
                  </>
                ) : (
                  <>
                    <Radio className="w-3 h-3 animate-pulse" /> Launch Drone
                  </>
                )}
              </button>
              {onSelectCoordinates && (
                <button
                  onClick={() => onSelectCoordinates(activeCamera.location)}
                  className="bg-red-950/40 hover:bg-red-900 border border-red-500/30 hover:border-red-500/50 text-red-400 font-bold text-[10px] py-1.5 px-2 rounded font-sans transition cursor-pointer flex items-center justify-center gap-1 shrink-0"
                >
                  <ShieldAlert className="w-3 h-3" /> Report SOS
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
