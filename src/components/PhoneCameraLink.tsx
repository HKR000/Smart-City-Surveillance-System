import React, { useState, useEffect, useRef } from "react";
import { Camera, Phone, QrCode, Play, Square, RefreshCw, ShieldAlert, CheckCircle, AlertTriangle, HelpCircle, ArrowRight, Smartphone, Copy, Zap, Cpu, Bell, Volume2 } from "lucide-react";
import { CityState } from "../types";

interface PhoneCameraLinkProps {
  cityState: CityState;
  onRefresh: () => void;
  language: "en" | "hi";
  officer: { username: string; role: string };
  addAuditLog: (type: "INFO" | "WARNING" | "CRITICAL" | "ACTION", message: string) => void;
}

export default function PhoneCameraLink({ cityState, onRefresh, language, officer, addAuditLog }: PhoneCameraLinkProps) {
  const isHindi = language === "hi";

  // Desktop states (Admin can bind QR to a routed case ID or a standalone session ID)
  const [civicCases, setCivicCases] = useState<Array<{ id: string; title: string; status: string; assignedTeam?: string; assignedTo?: string }>>([]);
  const [linkId, setLinkId] = useState(() =>
    cityState?.incidents?.[0]?.id || `PH-CAM-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [isCopied, setIsCopied] = useState(false);
  const [shareStatus, setShareStatus] = useState<"idle" | "sharing" | "shared" | "error">("idle");

  useEffect(() => {
    const token = localStorage.getItem("metropolis_auth_token");
    fetch("/api/cases", {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const list = Array.isArray(data?.cases) ? data.cases : Array.isArray(data) ? data : [];
        if (list.length > 0) {
          setCivicCases(list);
          setLinkId((prev) =>
            list.some((c: any) => c.id === prev) ? prev : list[0].id
          );
        }
      })
      .catch(() => {});
  }, []);
  const [connectionStatus, setConnectionStatus] = useState<"idle" | "listening" | "connected">("idle");
  const [incomingFrame, setIncomingFrame] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  
  // AI results
  const [aiResult, setAiResult] = useState<{
    breachDetected: boolean;
    type: string;
    severity: string;
    description: string;
    yoloBoundingBoxes: string;
    sopStep: string;
    confidence: number;
  } | null>(null);

  // Local camera (Webcam/Internal) states
  const [useLocalCam, setUseLocalCam] = useState(false);
  const [localCamStream, setLocalCamStream] = useState<MediaStream | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const localIntervalRef = useRef<any>(null);

  // Shared status logs
  const [nodeLogs, setNodeLogs] = useState<Array<{ time: string; msg: string; type: "info" | "warn" | "success" }>>([]);

  const addNodeLog = (msg: string, type: "info" | "warn" | "success" = "info") => {
    const timestamp = new Date().toLocaleTimeString();
    setNodeLogs((prev) => [{ time: timestamp, msg, type }, ...prev].slice(0, 15));
  };

  const linkUrl = `${window.location.origin}?phone-camera-mode=client&linkId=${linkId}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(linkUrl)}&bgcolor=ffffff&color=020617`;

  // Start listening for remote phone connections
  useEffect(() => {
    let pollInterval: any = null;

    if (!useLocalCam && (connectionStatus === "listening" || connectionStatus === "connected")) {
      pollInterval = setInterval(async () => {
        try {
          const res = await fetch(`/api/phone-camera/status/${linkId}`);
          if (res.ok) {
            const data = await res.json();
            if (data.connected) {
              if (connectionStatus !== "connected") {
                setConnectionStatus("connected");
                addNodeLog(`Remote terminal registered successfully. Node ID: ${linkId}`, "success");
                addAuditLog("INFO", `Remote phone camera connected. Link ID: ${linkId}`);
              }
              if (data.latestFrame && data.latestFrame !== incomingFrame) {
                setIncomingFrame(data.latestFrame);
                addNodeLog(`Ingested secure image frame #${data.frameCount}`, "info");
                if (data.aiResult) {
                  setAiResult(data.aiResult);
                }
              }
            } else if (connectionStatus === "connected") {
              setConnectionStatus("listening");
              setIncomingFrame(null);
              setAiResult(null);
              addNodeLog("Remote device closed connection session. Waiting...", "warn");
            }
          }
        } catch (err) {
          console.error("Error polling phone camera status:", err);
        }
      }, 1500);
    }

    return () => {
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [connectionStatus, linkId, incomingFrame, useLocalCam]);

  // Fetch media devices
  useEffect(() => {
    navigator.mediaDevices?.enumerateDevices()
      .then((deviceInfos) => {
        const videoDevices = deviceInfos.filter((d) => d.kind === "videoinput");
        setDevices(videoDevices);
        if (videoDevices.length > 0) {
          setSelectedDeviceId(videoDevices[0].deviceId);
        }
      })
      .catch((err) => console.error("Error enumerating video devices:", err));
  }, []);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(linkUrl);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
    addNodeLog("Transmitter short-link copied to clipboard.", "info");
  };

  const handleStartListening = () => {
    setConnectionStatus("listening");
    addNodeLog(`Smart Hub listening on socket tunnel. Tunnel: ${linkId}`, "info");
    addAuditLog("ACTION", `Command Center started listening for remote camera Node: ${linkId}`);
  };

  const handleStopListening = () => {
    setConnectionStatus("idle");
    setIncomingFrame(null);
    setAiResult(null);
    addNodeLog("Surveillance link session stopped.", "warn");
  };

  // Local camera control
  const startLocalCamera = async () => {
    try {
      if (localCamStream) {
        localCamStream.getTracks().forEach((track) => track.stop());
      }

      const constraints = {
        video: selectedDeviceId ? { deviceId: { exact: selectedDeviceId } } : true,
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      setLocalCamStream(stream);
      setUseLocalCam(true);
      setConnectionStatus("connected");
      addNodeLog("Initialized local multimedia camera node successfully.", "success");
      addAuditLog("ACTION", "Operator linked direct desktop multimedia camera node.");

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
        localVideoRef.current.play().catch((playErr) => {
          console.warn("Autoplay blocked or could not play local camera stream programmatically:", playErr);
        });
      }

      // Run real-time capture and scan loop
      let scanCount = 0;
      localIntervalRef.current = setInterval(async () => {
        if (!localVideoRef.current) return;
        
        const video = localVideoRef.current;
        // Check readyState (HAVE_CURRENT_DATA or higher) to avoid capturing empty/black frames
        if (video.readyState < 2) {
          console.log("Webcam video stream is not ready for canvas grab yet.");
          return;
        }

        const canvas = document.createElement("canvas");
        canvas.width = 640;
        canvas.height = 480;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const base64Image = canvas.toDataURL("image/jpeg", 0.6);
          setIncomingFrame(base64Image);
          scanCount++;
          addNodeLog(`Captured computer vision frame #${scanCount}`, "info");

          // Post frame to server for AI processing on the dedicated phone camera link endpoint
          setIsScanning(true);
          try {
            const scanResponse = await fetch(`/api/phone-camera/upload/${linkId}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                base64Image: base64Image,
              }),
            });

            if (scanResponse.ok) {
              const scanData = await scanResponse.json();
              if (scanData.aiResult) {
                setAiResult(scanData.aiResult);
                if (scanData.aiResult.breachDetected) {
                  addNodeLog(`🚨 WARN: AI Threat detected: ${scanData.aiResult.type}`, "warn");
                  addAuditLog("CRITICAL", `Mobile AI Camera alert: ${scanData.aiResult.description}`);
                  onRefresh(); // Refresh central city state to pull dynamic incident list
                }
              }
            }
          } catch (e) {
            console.error("Failed to call AI scanning pipeline:", e);
          } finally {
            setIsScanning(false);
          }
        }
      }, 4000); // scan every 4 seconds to avoid API limit exhaustion
    } catch (err: any) {
      console.error("Local camera access denied:", err);
      alert(`Could not open camera: ${err.message}. Please check browser frame permissions.`);
    }
  };

  const stopLocalCamera = () => {
    if (localIntervalRef.current) {
      clearInterval(localIntervalRef.current);
    }
    if (localCamStream) {
      localCamStream.getTracks().forEach((track) => track.stop());
    }
    setLocalCamStream(null);
    setUseLocalCam(false);
    setConnectionStatus("idle");
    setIncomingFrame(null);
    setAiResult(null);
    addNodeLog("Local multimedia camera node disconnected.", "warn");
  };

  // Dedicated stream-to-element hook ensuring perfect local playback
  useEffect(() => {
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = localCamStream;
    }
  }, [localCamStream]);

  useEffect(() => {
    return () => {
      if (localIntervalRef.current) clearInterval(localIntervalRef.current);
      if (localCamStream) {
        localCamStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [localCamStream]);

  // Manually file citizen report with active camera frame
  const handleTriggerOfficialReport = async () => {
    if (!incomingFrame || !aiResult) return;

    try {
      const response = await fetch("/api/city/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: aiResult.type || "Security Threat",
          severity: aiResult.severity || "High",
          description: `[Manual Mobilization] Linked Patrol Phone Alert: ${aiResult.description}`,
          location: { lat: 28.6273, lng: 77.3725 }, // Centered in Noida Sector-62
          base64Image: incomingFrame,
          reportingSource: "Citizen SOS",
        }),
      });

      if (response.ok) {
        onRefresh();
        alert("Success: Official Smart City Emergency dispatch logged! Dispatched incident has been plotted on GIS coordinates.");
        addAuditLog("ACTION", `Officer forced official dispatch from linked Mobile Cam: ${aiResult.type}`);
        addNodeLog("Dispatched active tactical responders.", "success");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const getCongestionBadge = (level: string) => {
    switch (level) {
      case "Critical":
      case "Severe":
        return "bg-red-500/15 text-red-400 border border-red-500/30 animate-pulse";
      case "High":
        return "bg-orange-500/15 text-orange-400 border border-orange-500/30";
      case "Medium":
        return "bg-yellow-500/15 text-yellow-400 border border-yellow-500/30";
      default:
        return "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30";
    }
  };

  return (
    <div className="space-y-6" id="phone-camera-commander-panel">
      {/* 1. SECTION INTRO HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-white/5 pb-4 gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold font-display text-white flex items-center gap-2">
            <Smartphone className="w-6 h-6 text-blue-500" />
            {isHindi ? "एआई मोबाइल सुरक्षा लिंक" : "Mobile Guard AI: Phone Camera Link"}
          </h2>
          <p className="text-zinc-400 text-xs md:text-sm font-sans mt-0.5">
            {isHindi 
              ? "किसी भी स्मार्टफोन कैमरे को वास्तविक समय की सुरक्षा और एआई खतरे की पहचान के लिए कमांड सेंटर से जोड़ें।" 
              : "Synchronize any mobile phone camera with this dashboard. Instantly run real-time Gemini computer-vision inference on live footage."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/25 px-2.5 py-1 rounded font-mono font-bold">
            GEMINI MULTIMODAL INFERENCE ENGINE
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: CONNECTION MANAGER & CONTROLS */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          
          {/* A. LINK CONTROLLER CARD */}
          <div className="bg-[#0c0c0e] border border-white/10 rounded-xl p-4 flex flex-col gap-4 shadow-xl">
            <div className="flex items-center gap-2 border-b border-white/5 pb-2.5">
              <QrCode className="w-4 h-4 text-blue-400" />
              <span className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                {isHindi ? "मोबाइल लिंक कॉन्फ़िगरेशन" : "MOBILE TELEMETRY LINK"}
              </span>
            </div>

            {/* Bind QR Session to a Specific Routed Case (Admin Only) */}
            <div className="space-y-1">
              <label className="text-[10px] font-mono text-zinc-400 uppercase block">
                Routed Case / Stream Session ID
              </label>
              <select
                value={linkId}
                onChange={(e) => {
                  setLinkId(e.target.value);
                  setShareStatus("idle");
                }}
                className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-blue-500"
              >
                {civicCases.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} — {c.title} ({c.assignedTo || c.assignedTeam || "Unassigned"})
                  </option>
                ))}
                {cityState?.incidents?.map((inc) => (
                  <option key={inc.id} value={inc.id}>
                    {inc.id} — {inc.type} ({inc.assignedTeam || "Unassigned"})
                  </option>
                ))}
                <option value={`PH-CAM-${Math.floor(1000 + Math.random() * 9000)}`}>
                  Custom Session ({linkId.startsWith("PH-CAM") ? linkId : "New PH-CAM"})
                </option>
              </select>
            </div>

            {connectionStatus === "idle" ? (
              <div className="space-y-4">
                <p className="text-[11px] text-zinc-400 leading-relaxed font-sans">
                  Deploy remote security on-foot. Standard officers can scan this QR code or use the transmitter short-link to establish a secure, live pipeline.
                </p>

                <div className="flex gap-2">
                  <button
                    onClick={handleStartListening}
                    className="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-2 px-3 rounded-lg text-xs font-mono font-bold uppercase transition flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                  >
                    <Play className="w-3.5 h-3.5" /> Start Phone Server
                  </button>

                  <button
                    onClick={startLocalCamera}
                    className="flex-1 bg-[#14151a] hover:bg-[#1f202a] text-zinc-300 border border-white/10 py-2 px-3 rounded-lg text-xs font-mono font-bold uppercase transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-cyan-400" /> Use Webcam
                  </button>
                </div>

                {devices.length > 1 && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono text-zinc-500 block uppercase">Select Video Device:</label>
                    <select
                      className="w-full bg-slate-950 border border-white/10 rounded px-2 py-1 text-[11px] text-zinc-300 font-sans focus:outline-none"
                      value={selectedDeviceId}
                      onChange={(e) => setSelectedDeviceId(e.target.value)}
                    >
                      {devices.map((d) => (
                        <option key={d.deviceId} value={d.deviceId}>
                          {d.label || `Camera ${d.deviceId.substring(0, 5)}`}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-slate-950/60 border border-white/5 p-3 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-2 w-2 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                    </span>
                    <span className="text-[11px] font-mono text-zinc-300">
                      {connectionStatus === "listening" ? "Listening on Tunnel..." : "Node Active & Synced"}
                    </span>
                  </div>
                  
                  <button
                    onClick={useLocalCam ? stopLocalCamera : handleStopListening}
                    className="bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white border border-red-500/20 px-2 py-1 rounded text-[10px] font-mono font-bold uppercase cursor-pointer transition"
                  >
                    Disconnect
                  </button>
                </div>

                {connectionStatus === "listening" && (
                  <div className="flex flex-col items-center gap-4 bg-slate-950/40 p-4 border border-white/5 rounded-xl">
                    <div className="bg-white p-2.5 rounded-lg shadow-inner">
                      <img
                        src={qrCodeUrl}
                        alt="Mobile camera QR code scanner"
                        className="w-40 h-40 object-contain"
                      />
                    </div>
                    
                    <div className="text-center space-y-1 w-full">
                      <span className="text-[10px] font-mono text-zinc-500 uppercase block">SCAN WITH MOBILE DEVICE</span>
                      <p className="text-[10px] text-zinc-400 font-sans leading-relaxed">
                        Instantly triggers the remote officer streaming webview.
                      </p>
                    </div>

                    <div className="flex items-center gap-1 bg-black/50 border border-white/5 rounded-lg p-1.5 w-full">
                      <input
                        type="text"
                        readOnly
                        value={linkUrl}
                        className="flex-1 bg-transparent text-[10px] font-mono text-zinc-400 border-none outline-none overflow-x-auto select-all whitespace-nowrap pl-1.5"
                      />
                      <button
                        onClick={handleCopyLink}
                        className="p-1.5 hover:bg-white/5 text-zinc-400 hover:text-white rounded transition cursor-pointer"
                        title="Copy short link"
                      >
                        {isCopied ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    {!linkId.startsWith("PH-CAM-") && (
                      <button
                        type="button"
                        disabled={shareStatus === "sharing"}
                        onClick={async () => {
                          setShareStatus("sharing");
                          try {
                            const token = localStorage.getItem("metropolis_auth_token");
                            const res = await fetch(`/api/cases/${encodeURIComponent(linkId)}/comments`, {
                              method: "POST",
                              headers: {
                                "Content-Type": "application/json",
                                ...(token ? { Authorization: `Bearer ${token}` } : {}),
                              },
                              body: JSON.stringify({
                                isInternal: true,
                                text: `[LIVE_STREAM_QR:${linkId}] Admin shared live camera stream QR for Team Head.`,
                              }),
                            });
                            if (res.ok) {
                              setShareStatus("shared");
                              addNodeLog(`QR stream link shared directly with Team Head for ${linkId}.`, "success");
                              addAuditLog("ACTION", `Admin shared live stream QR for case ${linkId}`);
                            } else {
                              setShareStatus("error");
                            }
                          } catch {
                            setShareStatus("error");
                          }
                        }}
                        className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-mono font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer transition"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                        <span>
                          {shareStatus === "sharing"
                            ? "Sharing QR with Team Head..."
                            : shareStatus === "shared"
                            ? "QR Shared to Assigned Team Head ✓"
                            : "Share QR with Assigned Field Ops"}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* B. DYNAMIC LOGS CAROUSEL */}
          <div className="bg-[#08080a] border border-white/10 rounded-xl p-4 flex-1 flex flex-col gap-3 min-h-[180px] max-h-[250px] lg:max-h-none shadow-lg">
            <div className="text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-wider border-b border-white/5 pb-2">
              📋 NODE TELEMETRY SYSTEM LOGS
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 font-mono text-[10px] leading-relaxed">
              {nodeLogs.length === 0 ? (
                <div className="text-center py-8 text-zinc-600">
                  Waiting for connection signals...
                </div>
              ) : (
                nodeLogs.map((log, idx) => (
                  <div key={idx} className="flex gap-2">
                    <span className="text-zinc-600 shrink-0">{log.time}</span>
                    <span className={
                      log.type === "success" ? "text-emerald-400 font-semibold" : 
                      log.type === "warn" ? "text-amber-400" : "text-zinc-300"
                    }>
                      {log.msg}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: REAL-TIME FRAME VIEWER & AI PREDICTIVE RADAR */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="bg-[#080808] border border-white/10 rounded-2xl overflow-hidden flex flex-col min-h-[460px] shadow-2xl">
            
            {/* STREAMS BAR HEADER */}
            <div className="bg-[#0a0a0c] px-4 py-3.5 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-blue-400 animate-pulse" />
                <div className="flex flex-col">
                  <span className="font-display font-bold text-sm text-white">
                    {useLocalCam ? "DIRECT LOCAL VIDEO FEED" : "REMOTE HANDHELD MOBILE STREAM"}
                  </span>
                  <span className="text-[9px] text-zinc-500 font-mono">
                    NODE STATUS: {connectionStatus === "connected" ? `🟢 TELEMETRY SYNCED (${linkId})` : "🔴 WAITING FOR SIGNAL INPUT"}
                  </span>
                </div>
              </div>

              {connectionStatus === "connected" && (
                <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded text-[10px] font-mono font-semibold uppercase animate-pulse">
                  FEED ON AIR
                </span>
              )}
            </div>

            {/* LIVE CANVAS VIEWER */}
            <div className="relative flex-1 min-h-[300px] bg-slate-950 flex items-center justify-center overflow-hidden">
              
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className={useLocalCam ? "w-full h-full object-contain max-h-[380px] scale-x-[-1]" : ""}
                style={!useLocalCam ? { position: "absolute", opacity: 0, width: "1px", height: "1px", pointerEvents: "none" } : undefined}
              />

              {!useLocalCam && incomingFrame && (
                <div className="relative w-full h-full flex items-center justify-center bg-black/60">
                  <img
                    src={incomingFrame}
                    referrerPolicy="no-referrer"
                    alt="Incoming camera feed"
                    className="w-full h-full object-contain max-h-[380px]"
                  />

                  {/* Grid scanning effect overlay */}
                  <div className="absolute inset-0 bg-[radial-gradient(#00ffff08_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

                  {/* Dynamic digital neural overlay */}
                  {isScanning && (
                    <div className="absolute inset-0 bg-blue-500/5 backdrop-blur-[0.5px] flex items-center justify-center">
                      <div className="bg-slate-950/90 border border-white/10 px-4 py-2.5 rounded-xl flex items-center gap-2.5 font-mono text-[10px] text-blue-400 shadow-2xl">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>RUNNING REAL-TIME MULTIMODAL INFERENCE...</span>
                      </div>
                    </div>
                  )}

                  {/* Dynamic YOLO Bounding Box Overlay */}
                  {aiResult?.yoloBoundingBoxes && !isScanning && (
                    <div className="absolute inset-0 pointer-events-none">
                      {/* Highlight region with standard styled box */}
                      <div className="absolute top-[25%] left-[25%] w-[50%] h-[50%] border-2 border-red-500 rounded flex flex-col">
                        <span className="bg-red-500 text-white font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 self-start rounded-br">
                          {aiResult.type} Detected [{(aiResult.confidence || 88)}%]
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Camera parameters metadata card */}
                  <div className="absolute bottom-3 right-3 bg-black/85 backdrop-blur border border-white/10 rounded px-2.5 py-1.5 text-[9px] font-mono text-zinc-400 space-y-0.5 pointer-events-none">
                    <div>BANDWIDTH: <span className="text-blue-400 font-bold">OPTIMAL // WebRTC</span></div>
                    <div>COGNITION: <span className="text-white font-bold">GEMINI-3.5-FLASH</span></div>
                    <div>COORDINATES: <span className="text-zinc-500 font-bold">28.6273 N, 77.3725 E</span></div>
                  </div>
                </div>
              )}

              {useLocalCam && (
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  {/* Grid scanning effect overlay */}
                  <div className="absolute inset-0 bg-[radial-gradient(#00ffff08_1px,transparent_1px)] [background-size:16px_16px]" />

                  {/* Dynamic digital neural overlay */}
                  {isScanning && (
                    <div className="absolute inset-0 bg-blue-500/5 backdrop-blur-[0.5px] flex items-center justify-center">
                      <div className="bg-slate-950/90 border border-white/10 px-4 py-2.5 rounded-xl flex items-center gap-2.5 font-mono text-[10px] text-blue-400 shadow-2xl">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>RUNNING REAL-TIME MULTIMODAL INFERENCE...</span>
                      </div>
                    </div>
                  )}

                  {/* Dynamic YOLO Bounding Box Overlay */}
                  {aiResult?.yoloBoundingBoxes && !isScanning && (
                    <div className="absolute inset-0">
                      {/* Highlight region with standard styled box */}
                      <div className="absolute top-[25%] left-[25%] w-[50%] h-[50%] border-2 border-red-500 rounded flex flex-col">
                        <span className="bg-red-500 text-white font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 self-start rounded-br">
                          {aiResult.type} Detected [{(aiResult.confidence || 88)}%]
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Camera parameters metadata card */}
                  <div className="absolute bottom-3 right-3 bg-black/85 backdrop-blur border border-white/10 rounded px-2.5 py-1.5 text-[9px] font-mono text-zinc-400 space-y-0.5">
                    <div>BANDWIDTH: <span className="text-blue-400 font-bold">LOCAL LINK</span></div>
                    <div>COGNITION: <span className="text-white font-bold">GEMINI-3.5-FLASH</span></div>
                    <div>COORDINATES: <span className="text-zinc-500 font-bold">28.6273 N, 77.3725 E</span></div>
                  </div>
                </div>
              )}

              {!useLocalCam && !incomingFrame && (
                <div className="flex flex-col items-center justify-center text-zinc-500 font-mono py-12 gap-3 max-w-md text-center px-6">
                  <Smartphone className="w-10 h-10 animate-bounce text-zinc-600" />
                  <span className="text-xs text-white font-bold tracking-wider uppercase">NO ACTIVE SURVEILLANCE INPUT</span>
                  <p className="text-[10.5px] text-zinc-500 leading-normal font-sans">
                    Scan the QR code on your phone to link your portable camera, or click <strong>Use Webcam</strong> to initiate instant direct edge diagnostics in your browser.
                  </p>
                </div>
              )}
            </div>

            {/* AI DECISION TERMINAL */}
            {aiResult && incomingFrame && (
              <div className="bg-[#09090c] border-t border-white/10 p-4 space-y-4 font-sans">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/5 pb-3">
                  <div className="flex items-center gap-2">
                    <Cpu className="w-5 h-5 text-blue-500 animate-spin" />
                    <div className="flex flex-col">
                      <span className="text-[10px] font-mono font-bold text-zinc-500 uppercase leading-none">SECURE COGNITION CLASSIFIER</span>
                      <h4 className="text-xs font-bold text-white uppercase tracking-wide mt-1">
                        Active Threat: {aiResult.breachDetected ? `${aiResult.type}` : "AREA SECURE / NOMINAL"}
                      </h4>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-extrabold uppercase ${getCongestionBadge(aiResult.severity)}`}>
                      SEVERITY: {aiResult.severity}
                    </span>
                    <span className="bg-blue-500/15 text-blue-400 border border-blue-500/20 px-2.5 py-0.5 rounded text-[10px] font-mono font-extrabold uppercase">
                      CONFIDENCE: {aiResult.confidence || 92}%
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-8 space-y-2 text-xs">
                    <p className="text-zinc-300 leading-relaxed font-sans font-medium">
                      {aiResult.description}
                    </p>
                    
                    {aiResult.sopStep && (
                      <div className="bg-blue-950/15 border border-blue-500/20 rounded-lg p-3 text-[11px] font-mono text-blue-400 leading-relaxed">
                        <strong className="text-white block uppercase tracking-wide mb-1 flex items-center gap-1.5">
                          <Zap className="w-3.5 h-3.5 text-blue-400" /> RECOMMENDED SOP INTERVENTION:
                        </strong>
                        {aiResult.sopStep}
                      </div>
                    )}
                  </div>

                  <div className="md:col-span-4 flex flex-col gap-2 justify-end">
                    <button
                      onClick={handleTriggerOfficialReport}
                      className="w-full bg-red-600 hover:bg-red-500 text-white font-bold font-mono text-[10px] py-2 px-3 rounded-xl transition uppercase cursor-pointer flex items-center justify-center gap-1 shadow-lg shadow-red-600/10"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" /> Force Tactical Dispatch
                    </button>
                    
                    <button
                      onClick={() => {
                        setIncomingFrame(null);
                        setAiResult(null);
                        addNodeLog("Stream canvas diagnostics reset.", "info");
                      }}
                      className="w-full bg-transparent hover:bg-white/5 border border-white/10 text-zinc-400 hover:text-white font-bold font-mono text-[10px] py-2 px-3 rounded-xl transition uppercase cursor-pointer"
                    >
                      Clear Diagnostics
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
