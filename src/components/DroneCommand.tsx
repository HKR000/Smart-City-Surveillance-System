import React, { useState, useEffect } from "react";
import {
  Cpu,
  Radio,
  Navigation,
  Compass,
  Crosshair,
  AlertOctagon,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  UploadCloud,
  Zap,
  CheckCircle,
  Wifi,
  WifiOff,
  Database,
  Plus,
  Play,
  Activity,
  Maximize2,
  Workflow,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import { CityState, Drone } from "../types";

interface DroneCommandProps {
  cityState: CityState;
  onRefresh: () => void;
  addAuditLog: (type: string, message: string) => void;
}

interface CameraPreset {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
}

export default function DroneCommand({ cityState, onRefresh, addAuditLog }: DroneCommandProps) {
  // New Drone Form States
  const [newDroneId, setNewDroneId] = useState("");
  const [newDroneName, setNewDroneName] = useState("");
  const [newDroneAnchor, setNewDroneAnchor] = useState("fortis"); // base coords anchor
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Active Selected Drone
  const [selectedDroneId, setSelectedDroneId] = useState<string>("DRONE-1");

  // Camera preset and upload states
  const [presets, setPresets] = useState<CameraPreset[]>([]);
  const [selectedPresetId, setSelectedPresetId] = useState("preset-industrial");
  const [customImageBase64, setCustomImageBase64] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<any>(null);

  // Video feed visual filter mode
  const [visualFilter, setVisualFilter] = useState<"standard" | "night" | "thermal">("standard");

  // Load camera presets from server on boot
  useEffect(() => {
    const fetchPresets = async () => {
      try {
        const response = await fetch("/api/drone/presets");
        if (response.ok) {
          const data = await response.json();
          setPresets(data);
        }
      } catch (err) {
        console.error("Failed to load drone camera presets", err);
      }
    };
    fetchPresets();
  }, []);

  const drones = cityState.drones || [];
  const activeDrone = drones.find((d) => d.id === selectedDroneId) || drones[0] || null;

  // Sync active drone's camera preset if it is updated
  useEffect(() => {
    if (activeDrone && activeDrone.cameraPresetId) {
      setSelectedPresetId(activeDrone.cameraPresetId);
    }
  }, [selectedDroneId, activeDrone]);

  // Connect a new Drone
  const handleConnectDrone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDroneId.trim() || !newDroneName.trim()) return;

    setIsSubmitting(true);

    // Coordinate mapping based on selection
    let lat = 28.6273;
    let lng = 77.3725;
    if (newDroneAnchor === "fortis") {
      lat = 28.6242;
      lng = 77.3792;
    } else if (newDroneAnchor === "metro") {
      lat = 28.6212;
      lng = 77.3621;
    } else if (newDroneAnchor === "nh24") {
      lat = 28.6325;
      lng = 77.3615;
    } else if (newDroneAnchor === "industrial") {
      lat = 28.6235;
      lng = 77.3820;
    }

    try {
      const response = await fetch("/api/city/connect-drone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: newDroneId.toUpperCase(),
          name: newDroneName,
          location: { lat, lng },
        }),
      });

      if (response.ok) {
        const data = await response.json();
        onRefresh();
        addAuditLog("INFO", `New drone telemetry uplink registered: ${newDroneName} (${newDroneId.toUpperCase()}) initialized.`);
        setNewDroneId("");
        setNewDroneName("");
        setSelectedDroneId(data.drone.id);
      } else {
        const err = await response.json();
        alert(err.error || "Uplink configuration failed");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Connection Status
  const handleToggleConnection = async (droneId: string, currentStatus: string) => {
    const targetStatus = currentStatus === "Disconnected" ? "Connected" : "Disconnected";
    try {
      const response = await fetch("/api/city/update-drone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          droneId,
          connectionStatus: targetStatus,
        }),
      });

      if (response.ok) {
        onRefresh();
        addAuditLog("ACTION", `Drone ${droneId} link connection updated to: ${targetStatus.toUpperCase()}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Toggle Mode (Automatic vs Manual)
  const handleToggleMode = async (droneId: string, currentMode: string) => {
    const targetMode = currentMode === "Manual" ? "Automatic" : "Manual";
    try {
      const response = await fetch("/api/city/update-drone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          droneId,
          mode: targetMode,
        }),
      });

      if (response.ok) {
        onRefresh();
        addAuditLog("ACTION", `Drone ${droneId} control mode transitioned to: ${targetMode.toUpperCase()}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Steer Drone Manually
  const handleSteerDrone = async (direction: "N" | "S" | "E" | "W") => {
    if (!activeDrone || activeDrone.connectionStatus === "Disconnected") return;
    try {
      const response = await fetch("/api/city/manual-steer-drone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          droneId: activeDrone.id,
          direction,
        }),
      });

      if (response.ok) {
        onRefresh();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Process custom image file drag/upload
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setCustomImageBase64(reader.result as string);
      setScanResult(null); // Clear previous
    };
    reader.readAsDataURL(file);
  };

  // Clear custom image
  const handleClearCustomImage = () => {
    setCustomImageBase64(null);
    setScanResult(null);
  };

  // Trigger Central AI Scan
  const handleTriggerAIScan = async () => {
    if (!activeDrone) return;
    if (activeDrone.connectionStatus === "Disconnected") {
      alert("Selected surveillance drone is disconnected from centralized server.");
      return;
    }

    setIsScanning(true);
    setScanResult(null);

    try {
      const response = await fetch("/api/drone/scan-footage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          droneId: activeDrone.id,
          cameraPresetId: selectedPresetId,
          customImageBase64: customImageBase64,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setScanResult(data.scanResult);
        onRefresh(); // Refresh central state to show new incident

        if (data.scanResult.breachDetected) {
          addAuditLog(
            "CRITICAL",
            `⚠️ SURVEILLANCE BREACH DETECTED BY DRONE ${activeDrone.name}: [${data.scanResult.type}] ${data.scanResult.description}`
          );
        } else {
          addAuditLog("INFO", `Drone ${activeDrone.name} scanned preset area. Security scan verified SECURE.`);
        }
      }
    } catch (err) {
      console.error("Footage scan failed", err);
    } finally {
      setIsScanning(false);
    }
  };

  // Preset scene selection helper
  const handleSelectPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    setCustomImageBase64(null);
    setScanResult(null);

    // Sync back to server drone configuration
    if (activeDrone) {
      fetch("/api/city/update-drone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          droneId: activeDrone.id,
          cameraPresetId: presetId,
        }),
      }).then(() => onRefresh());
    }
  };

  // Parse custom YOLO bounding box string coordinates for CSS mapping
  // Format: "[Intruder: 0.94 (x: 42, y: 35, w: 10, h: 25)]"
  const parseBoundingBox = (bboxStr: string | undefined) => {
    if (!bboxStr) return null;
    const regex = /x:\s*(\d+),\s*y:\s*(\d+),\s*w:\s*(\d+),\s*h:\s*(\d+)/i;
    const match = bboxStr.match(regex);
    if (match) {
      const [_, x, y, w, h] = match;
      return {
        left: `${x}%`,
        top: `${y}%`,
        width: `${w}%`,
        height: `${h}%`,
        label: bboxStr.split("[")[1]?.split(":")[0] || "Target",
      };
    }
    return null;
  };

  const activePreset = presets.find((p) => p.id === selectedPresetId) || presets[0];
  const renderedBBox = parseBoundingBox(scanResult?.yoloBoundingBoxes);

  return (
    <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-6" id="drone-fleet-command-grid">
      {/* LEFT COLUMN: UPLINK & SQUADRON CONTROL */}
      <div className="xl:col-span-4 flex flex-col gap-5">
        {/* Connection Form */}
        <div className="bg-[#080808] border border-white/10 rounded-xl p-5" id="drone-uplink-config-panel">
          <div className="flex items-center gap-2 border-b border-white/5 pb-3 mb-4">
            <Radio className="w-4.5 h-4.5 text-cyan-400 animate-pulse" />
            <div className="flex flex-col">
              <span className="text-xs font-bold text-white uppercase tracking-wider font-display">Uplink New Drone</span>
              <span className="text-[9px] text-zinc-500 font-mono">Register new physical drone links</span>
            </div>
          </div>

          <form onSubmit={handleConnectDrone} className="space-y-3">
            <div>
              <label className="block text-[9px] font-mono text-zinc-400 uppercase mb-1">Drone ID (Unique Code)</label>
              <input
                type="text"
                placeholder="e.g., DRONE-3"
                value={newDroneId}
                onChange={(e) => setNewDroneId(e.target.value)}
                className="w-full bg-black/60 border border-white/10 text-xs px-3 py-2 rounded text-white font-mono focus:outline-none focus:border-red-500"
                required
              />
            </div>

            <div>
              <label className="block text-[9px] font-mono text-zinc-400 uppercase mb-1">Drone Name (Callsign)</label>
              <input
                type="text"
                placeholder="e.g., SkyGuard Gamma"
                value={newDroneName}
                onChange={(e) => setNewDroneName(e.target.value)}
                className="w-full bg-black/60 border border-white/10 text-xs px-3 py-2 rounded text-white focus:outline-none focus:border-red-500"
                required
              />
            </div>

            <div>
              <label className="block text-[9px] font-mono text-zinc-400 uppercase mb-1">Deployment Zone Anchor</label>
              <select
                value={newDroneAnchor}
                onChange={(e) => setNewDroneAnchor(e.target.value)}
                className="w-full bg-black/60 border border-white/10 text-xs px-2.5 py-2 rounded text-white focus:outline-none focus:border-red-500"
              >
                <option value="fortis">Fortis Hospital Noida Sec-62</option>
                <option value="metro">Sector 62 Metro Boulevard</option>
                <option value="nh24">NH-24 Expressway Overpass</option>
                <option value="industrial">C-Block Industrial Loop</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:bg-zinc-800 text-white font-bold text-xs py-2 rounded transition-all cursor-pointer flex items-center justify-center gap-1.5 uppercase font-mono"
            >
              {isSubmitting ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <>
                  <Plus className="w-4 h-4" /> Connect Tactical Drone
                </>
              )}
            </button>
          </form>
        </div>

        {/* Squadron List */}
        <div className="bg-[#080808] border border-white/10 rounded-xl p-5 flex-1 flex flex-col" id="connected-drones-list-panel">
          <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4 shrink-0">
            <div className="flex items-center gap-2">
              <Cpu className="w-4.5 h-4.5 text-red-500" />
              <div className="flex flex-col">
                <span className="text-xs font-bold text-white uppercase tracking-wider font-display">Surveillance Fleet</span>
                <span className="text-[9px] text-zinc-500 font-mono">Active autonomous & piloted nodes</span>
              </div>
            </div>
            <span className="bg-[#050505] border border-white/10 text-zinc-400 font-mono text-[9px] px-2 py-0.5 rounded">
              Synced: {drones.length}
            </span>
          </div>

          <div className="space-y-3 overflow-y-auto max-h-[360px] pr-1">
            {drones.map((drone) => {
              const isSelected = drone.id === selectedDroneId;
              const isConnected = (drone.connectionStatus || "Connected") === "Connected";
              const currentMode = drone.mode || "Automatic";

              return (
                <div
                  key={drone.id}
                  onClick={() => setSelectedDroneId(drone.id)}
                  className={`p-3.5 rounded-xl border text-xs transition cursor-pointer flex flex-col gap-3 ${
                    isSelected
                      ? "bg-black border-red-500"
                      : "bg-black/30 border-white/5 hover:border-white/10"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className={`w-2 h-2 rounded-full ${isConnected ? "bg-emerald-500 animate-pulse" : "bg-zinc-600"}`} />
                      <div className="flex flex-col">
                        <span className="font-bold text-white font-display text-xs">{drone.name}</span>
                        <span className="text-[9px] text-zinc-500 font-mono">{drone.id}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleConnection(drone.id, drone.connectionStatus || "Connected");
                        }}
                        className={`text-[9px] border font-mono px-2 py-0.5 rounded cursor-pointer transition ${
                          isConnected
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            : "bg-zinc-900 text-zinc-400 border-zinc-800"
                        }`}
                      >
                        {isConnected ? "Connected" : "Disconnected"}
                      </button>
                    </div>
                  </div>

                  {/* Battery & Coords */}
                  <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-zinc-400 border-t border-white/5 pt-2.5">
                    <div>
                      <span>BATTERY:</span>{" "}
                      <span className={`font-bold ${drone.battery < 30 ? "text-red-400 animate-pulse" : drone.battery < 60 ? "text-amber-400" : "text-emerald-400"}`}>
                        {drone.battery}%
                      </span>
                      <div className="w-full bg-zinc-900 h-1 rounded mt-1 overflow-hidden">
                        <div
                          className={`h-full rounded ${drone.battery < 30 ? "bg-red-500" : drone.battery < 60 ? "bg-amber-500" : "bg-emerald-500"}`}
                          style={{ width: `${drone.battery}%` }}
                        />
                      </div>
                    </div>
                    <div className="text-right">
                      <span>LOCATION:</span>
                      <div className="text-[9px] text-zinc-500 font-mono mt-1">
                        {drone.location.lat.toFixed(4)}, {drone.location.lng.toFixed(4)}
                      </div>
                    </div>
                  </div>

                  {/* Control mode & steering pads */}
                  {isConnected && (
                    <div className="flex items-center justify-between border-t border-white/5 pt-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] text-zinc-500 font-mono uppercase">Control:</span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleMode(drone.id, currentMode);
                          }}
                          className={`text-[9px] font-mono px-2 py-0.5 rounded cursor-pointer font-bold ${
                            currentMode === "Automatic"
                              ? "bg-purple-500/15 text-purple-400 border border-purple-500/30"
                              : "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                          }`}
                        >
                          {currentMode === "Automatic" ? "🤖 AUTOPATROL" : "🎮 MANUAL"}
                        </button>
                      </div>

                      <span className="text-[10px] font-mono text-cyan-400 font-semibold uppercase">
                        {drone.status}
                      </span>
                    </div>
                  )}

                  {/* Steering Pad inside Manual Mode */}
                  {isSelected && isConnected && currentMode === "Manual" && (
                    <div
                      className="mt-2.5 bg-black/50 border border-white/5 rounded-lg p-2.5 flex flex-col items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="text-[9px] font-mono text-zinc-500 uppercase font-bold tracking-wider">
                        Manual Flight Steering Controller
                      </span>
                      <div className="grid grid-cols-3 gap-1 w-28">
                        <div />
                        <button
                          onClick={() => handleSteerDrone("N")}
                          className="bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded p-1.5 flex items-center justify-center text-white cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5 text-cyan-400" />
                        </button>
                        <div />

                        <button
                          onClick={() => handleSteerDrone("W")}
                          className="bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded p-1.5 flex items-center justify-center text-white cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                        </button>
                        <div className="bg-black border border-white/10 rounded flex items-center justify-center text-[10px] font-mono text-zinc-500">
                          PAD
                        </div>
                        <button
                          onClick={() => handleSteerDrone("E")}
                          className="bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded p-1.5 flex items-center justify-center text-white cursor-pointer"
                        >
                          <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
                        </button>

                        <div />
                        <button
                          onClick={() => handleSteerDrone("S")}
                          className="bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded p-1.5 flex items-center justify-center text-white cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5 text-cyan-400" />
                        </button>
                        <div />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: VIDEO TELEMETRY STREAM & GEMINI AI SCAN */}
      <div className="xl:col-span-8 flex flex-col gap-5 bg-[#080808] border border-white/10 p-5 rounded-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-white/10 pb-4 gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-red-500 animate-spin" style={{ animationDuration: "12s" }} />
            <div className="flex flex-col">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-display">Surveillance Video Telemetry HUD</h3>
              <p className="text-[9px] text-zinc-500 font-mono">
                Multimodal AI footage scanning, YOLO bounding-box triangulation, and standard SOP dispatches.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-[#050505] p-1 rounded-lg border border-white/10 text-[9px] font-mono">
            <span className="text-zinc-500 pl-1.5 uppercase">HUD FILTER:</span>
            <button
              onClick={() => setVisualFilter("standard")}
              className={`px-2 py-0.5 rounded cursor-pointer uppercase ${visualFilter === "standard" ? "bg-white/10 text-white font-bold" : "text-zinc-500"}`}
            >
              RGB
            </button>
            <button
              onClick={() => setVisualFilter("night")}
              className={`px-2 py-0.5 rounded cursor-pointer uppercase ${visualFilter === "night" ? "bg-emerald-500/15 text-emerald-400 font-bold" : "text-zinc-500"}`}
            >
              NIGHT
            </button>
            <button
              onClick={() => setVisualFilter("thermal")}
              className={`px-2 py-0.5 rounded cursor-pointer uppercase ${visualFilter === "thermal" ? "bg-red-500/15 text-red-400 font-bold" : "text-zinc-500"}`}
            >
              THERM
            </button>
          </div>
        </div>

        {activeDrone ? (
          <div className="flex-1 flex flex-col gap-5">
            {/* HUD SURVEILLANCE FEED SCREEN */}
            <div className="relative border border-white/10 rounded-xl overflow-hidden aspect-video bg-black flex items-center justify-center">
              {/* Filter Overlay Filters */}
              {visualFilter === "night" && <div className="absolute inset-0 bg-emerald-900/15 pointer-events-none mix-blend-color" />}
              {visualFilter === "thermal" && <div className="absolute inset-0 bg-red-900/15 pointer-events-none mix-blend-hue" />}

              {/* HUD scanlines/grid graphic */}
              <div className="absolute inset-0 bg-grid-pattern pointer-events-none opacity-20" />
              <div className="absolute top-0 left-0 right-0 h-0.5 bg-cyan-500/20 shadow-lg shadow-cyan-500 animate-pulse pointer-events-none" />

              {/* HUD indicators */}
              <div className="absolute top-4 left-4 z-10 font-mono text-[9px] space-y-1 bg-black/60 p-2 border border-white/10 rounded select-none">
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
                  <span className="text-red-400 font-bold uppercase">REC // STREAM_FEED</span>
                </div>
                <div className="text-zinc-400">CALLSIGN: {activeDrone.name}</div>
                <div className="text-zinc-400">LAT: {activeDrone.location.lat.toFixed(5)}°N</div>
                <div className="text-zinc-400">LNG: {activeDrone.location.lng.toFixed(5)}°E</div>
              </div>

              <div className="absolute top-4 right-4 z-10 font-mono text-[9px] text-right space-y-1 bg-black/60 p-2 border border-white/10 rounded select-none">
                <div className="text-cyan-400 font-bold uppercase">HD OPTICAL LINK</div>
                <div className="text-zinc-400">SYS_TIME: {new Date().toLocaleTimeString()}</div>
                <div className="text-zinc-400">SQU_ID: {activeDrone.id}</div>
                <div className="text-zinc-400">BAT: {activeDrone.battery}%</div>
              </div>

              {/* Compass Indicator */}
              <div className="absolute bottom-4 left-4 z-10 font-mono text-[9px] flex items-center gap-1 bg-black/60 px-2 py-1 border border-white/10 rounded select-none text-zinc-400">
                <Compass className="w-3.5 h-3.5 text-cyan-400" />
                <span>HEADING: 312° NW // ELEV: 110m</span>
              </div>

              <div className="absolute bottom-4 right-4 z-10 font-mono text-[9px] flex items-center gap-1 bg-black/60 px-2 py-1 border border-white/10 rounded select-none text-zinc-400">
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
                <span>LINK SPEED: 115 Mbps // LTE-5G</span>
              </div>

              {/* Center Crosshair reticle */}
              <div className="absolute pointer-events-none flex items-center justify-center">
                <Crosshair className="w-10 h-10 text-white/30 animate-pulse" />
              </div>

              {/* RENDER ACTIVE FEED IMAGE */}
              {customImageBase64 ? (
                <img
                  src={customImageBase64}
                  alt="Custom Drone Frame"
                  className={`w-full h-full object-cover ${visualFilter === "night" ? "brightness-110 contrast-125 saturate-50" : visualFilter === "thermal" ? "hue-rotate-180 contrast-150 saturate-200" : ""}`}
                />
              ) : (
                <img
                  src={activePreset?.imageUrl}
                  alt={activePreset?.name}
                  className={`w-full h-full object-cover ${visualFilter === "night" ? "brightness-110 contrast-125 saturate-50" : visualFilter === "thermal" ? "hue-rotate-180 contrast-150 saturate-200" : ""}`}
                />
              )}

              {/* Draw AI YOLO Bounding Box Overlay */}
              {scanResult && scanResult.breachDetected && renderedBBox && (
                <div
                  className="absolute border-2 border-red-500 bg-red-500/10 flex flex-col pointer-events-none z-20 animate-pulse"
                  style={{
                    left: renderedBBox.left,
                    top: renderedBBox.top,
                    width: renderedBBox.width,
                    height: renderedBBox.height,
                  }}
                >
                  <span className="bg-red-500 text-white text-[9px] font-mono font-bold px-1 py-0.2 select-none self-start shrink-0">
                    {renderedBBox.label} ({scanResult.severity})
                  </span>
                </div>
              )}
            </div>

            {/* FEED TYPE SELECTOR */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Presets Grid */}
              <div className="space-y-2">
                <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest block mb-1">
                  Ingested Citizen Field Video Feeds
                </span>
                <div className="grid grid-cols-1 gap-1.5 max-h-[140px] overflow-y-auto pr-1">
                  {presets.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => handleSelectPreset(preset.id)}
                      className={`w-full text-left p-2.5 rounded-lg border text-xs flex justify-between items-center gap-3 transition cursor-pointer ${
                        selectedPresetId === preset.id && !customImageBase64
                          ? "bg-cyan-500/10 border-cyan-500/40 text-cyan-400 font-bold"
                          : "bg-black/40 border-white/5 hover:bg-black/60 hover:border-white/10 text-zinc-300"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                        <div className="flex flex-col">
                          <span className="font-display leading-tight">{preset.name}</span>
                          <span className="text-[9px] text-zinc-500 font-mono line-clamp-1 mt-0.5">{preset.description}</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Image Upload Drag-n-Drop */}
              <div className="flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest block mb-1">
                    Upload Custom Footage Frame File
                  </span>
                  <div className="relative border border-dashed border-white/15 hover:border-white/35 rounded-xl p-4 flex flex-col items-center justify-center gap-1 bg-black/40 text-center transition cursor-pointer min-h-[100px]">
                    <UploadCloud className="w-7 h-7 text-zinc-500" />
                    <span className="text-[11px] text-zinc-300 font-medium">Drag & drop frame or click to upload</span>
                    <span className="text-[9px] text-zinc-500 font-mono">PNG, JPG, JPEG standard frames</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                  </div>
                </div>

                {customImageBase64 && (
                  <div className="flex justify-between items-center bg-[#050505] border border-white/5 p-2 rounded-lg mt-2 text-[10px] font-mono text-zinc-400">
                    <span className="text-emerald-400">✓ CUSTOM FOOTAGE LOADED</span>
                    <button
                      onClick={handleClearCustomImage}
                      className="text-red-400 hover:text-red-300 underline uppercase cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* AI TRUAGE TRIGGER BUTTON */}
            <div className="border-t border-white/5 pt-4">
              <button
                onClick={handleTriggerAIScan}
                disabled={isScanning}
                className="w-full bg-red-600 hover:bg-red-500 disabled:bg-zinc-800 text-white font-extrabold text-sm py-3.5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 uppercase tracking-widest shadow-xl shadow-red-600/15"
              >
                {isScanning ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-white" /> Connecting Neural central mainframe ... querying gemini 3.5-flash
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4.5 h-4.5" /> Trigger Central AI Triage // Footage Breach Scan
                  </>
                )}
              </button>
            </div>

            {/* AI TRUAGE CENTRAL REPORT RESULTS PANEL */}
            {scanResult && (
              <div
                className={`p-4 rounded-xl border text-xs flex flex-col gap-3.5 animate-fadeIn ${
                  scanResult.breachDetected
                    ? "bg-red-950/10 border-red-500/20"
                    : "bg-emerald-950/10 border-emerald-500/20"
                }`}
                id="ai-triage-scan-report-panel"
              >
                <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                  <div className="flex items-center gap-2">
                    {scanResult.breachDetected ? (
                      <>
                        <AlertOctagon className="w-4.5 h-4.5 text-red-500" />
                        <span className="font-bold text-red-400 uppercase tracking-wider font-display">Surveillance Breach Detected</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4.5 h-4.5 text-emerald-500" />
                        <span className="font-bold text-emerald-400 uppercase tracking-wider font-display">Area Fully Secure</span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-[9px] text-zinc-500">
                    <span>TRIAGE_CONFIDENCE:</span>
                    <span className={`font-bold ${scanResult.breachDetected ? "text-red-400" : "text-emerald-400"}`}>
                      {scanResult.breachDetected ? "94%" : "100%"}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 text-zinc-300">
                  <div className="md:col-span-8 space-y-2">
                    <p className="leading-relaxed font-sans text-xs">{scanResult.description}</p>
                    <div className="flex items-center gap-2 font-mono text-[9px] text-zinc-500">
                      <span>YOLO_BOXES:</span>
                      <span className="text-zinc-400 font-bold">{scanResult.yoloBoundingBoxes || "None"}</span>
                    </div>
                  </div>

                  <div className="md:col-span-4 flex flex-col gap-1.5 bg-black/40 border border-white/5 p-3 rounded-lg font-mono text-[10px]">
                    <div className="flex justify-between">
                      <span className="text-zinc-500">BREACH TYPE:</span>
                      <span className="font-bold text-white uppercase">{scanResult.type || "NONE"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">SEVERITY INDEX:</span>
                      <span className={`font-bold uppercase ${scanResult.severity === "Critical" || scanResult.severity === "High" ? "text-red-400" : "text-emerald-400"}`}>
                        {scanResult.severity || "LOW"}
                      </span>
                    </div>
                  </div>
                </div>

                {scanResult.sopStep && (
                  <div className="bg-zinc-950 border border-white/10 rounded p-2.5 text-[10px] font-mono text-zinc-300 leading-normal flex items-start gap-1.5">
                    <Workflow className="w-4.5 h-4.5 text-cyan-400 shrink-0 mt-0.5" />
                    <div>
                      <b className="text-white uppercase font-bold text-[9px] block mb-0.5">Recommended central SOP response:</b>
                      <span className="text-zinc-400">{scanResult.sopStep}</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center text-zinc-500 font-mono">
            <Radio className="w-10 h-10 text-zinc-600 animate-pulse mb-3" />
            <span className="text-xs uppercase">No connected surveillance drones available.</span>
            <p className="text-[10px] text-zinc-600 max-w-sm mt-1">
              Please use the uplink panel on the left to register and initialize a tactical security drone connection.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
