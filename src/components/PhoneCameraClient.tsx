import React, { useState, useEffect, useRef } from "react";
import { Camera, Smartphone, RefreshCw, Radio, ShieldAlert, CheckCircle, Sliders, Play, Square, Bot, Zap, Flame, LogOut, Moon } from "lucide-react";

interface PhoneCameraClientProps {
  linkId: string;
}

export default function PhoneCameraClient({ linkId }: PhoneCameraClientProps) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [frameCount, setFrameCount] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFacingMode, setSelectedFacingMode] = useState<"environment" | "user">("environment");
  const [aiAlert, setAiAlert] = useState<{
    breachDetected: boolean;
    type: string;
    severity: string;
    description: string;
    sopStep: string;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const uploadIntervalRef = useRef<any>(null);

  // Auto-init camera stream on mount
  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, [selectedFacingMode]);

  const startCamera = async () => {
    try {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }

      const constraints = {
        video: {
          facingMode: selectedFacingMode,
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      };

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(mediaStream);
      setIsActive(true);

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play().catch((playErr) => {
          console.warn("Autoplay blocked or could not play client camera stream programmatically:", playErr);
        });
      }

      // Automatically register this phone connection with the server
      await fetch(`/api/phone-camera/connect/${linkId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      // Start capture and upload interval loop (every 2.5 seconds for remote phone client)
      let count = 0;
      if (uploadIntervalRef.current) clearInterval(uploadIntervalRef.current);
      
      uploadIntervalRef.current = setInterval(async () => {
        if (!videoRef.current) return;

        const video = videoRef.current;
        // Verify stream is ready and decoding before capturing frame
        if (video.readyState < 2) {
          console.log("Client camera stream is not ready for canvas grab yet.");
          return;
        }

        const canvas = document.createElement("canvas");
        canvas.width = 640;
        canvas.height = 480;
        const ctx = canvas.getContext("2d");
        
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const base64Image = canvas.toDataURL("image/jpeg", 0.55);
          
          setIsUploading(true);
          try {
            const uploadResponse = await fetch(`/api/phone-camera/upload/${linkId}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ base64Image }),
            });

            if (uploadResponse.ok) {
              const uploadData = await uploadResponse.json();
              count++;
              setFrameCount(count);

              if (uploadData.aiResult) {
                setAiAlert(uploadData.aiResult);
                
                // If a breach is detected, trigger phone vibration haptics!
                if (uploadData.aiResult.breachDetected && navigator.vibrate) {
                  navigator.vibrate([200, 100, 200]);
                }
              }
            }
          } catch (e) {
            console.error("Failed to upload frame:", e);
          } finally {
            setIsUploading(false);
          }
        }
      }, 2500);

    } catch (err) {
      console.error("Camera access denied:", err);
      alert("Could not access camera. Please allow camera permissions inside your mobile browser settings.");
    }
  };

  const stopCamera = () => {
    if (uploadIntervalRef.current) {
      clearInterval(uploadIntervalRef.current);
    }
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
    setStream(null);
    setIsActive(false);

    // Notify server we are disconnecting
    fetch(`/api/phone-camera/disconnect/${linkId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    }).catch(e => console.error(e));
  };

  const toggleFacingMode = () => {
    setSelectedFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
  };

  return (
    <div className="min-h-screen bg-[#030611] text-slate-100 flex flex-col font-sans select-none overflow-hidden" id="phone-transmitter-client">
      
      {/* MOBILE TRANSMITTER HEADER */}
      <header className="bg-slate-950 px-4 py-3.5 border-b border-white/10 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <div className="bg-blue-600 p-2 rounded-xl text-white">
            <Radio className="w-4 h-4 animate-pulse" />
          </div>
          <div className="flex flex-col">
            <span className="font-display font-extrabold text-xs tracking-wider uppercase text-white">METROPOLIS SHIELD</span>
            <span className="text-[9px] font-mono text-zinc-500">REMOTE AI NODE // {linkId}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="text-[9px] font-mono text-emerald-400 uppercase font-bold">TRANSMITTING</span>
        </div>
      </header>

      {/* FULL-STAGE LIVE PREVIEW */}
      <div className="flex-1 relative bg-black flex items-center justify-center overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
        />

        {/* Dynamic scan line effect overlay */}
        <div className="absolute top-0 left-0 w-full h-[1px] bg-blue-500/30 animate-bounce pointer-events-none" />

        {/* Dynamic overlay indicators */}
        <div className="absolute top-4 left-4 bg-black/80 backdrop-blur-md border border-white/10 rounded-xl px-3 py-2 text-[10px] font-mono text-slate-300 space-y-1">
          <div className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${isUploading ? "bg-blue-400 animate-ping" : "bg-zinc-500"}`} />
            <span>FRAME INGESTED: <strong>#{frameCount}</strong></span>
          </div>
          <div>LENS MODE: <span className="text-white font-bold">{selectedFacingMode === "environment" ? "REAR_PATROL" : "FRONT_FACING"}</span></div>
          <div>RESOLE INDEX: <span className="text-zinc-500">640x480 (MAPPED)</span></div>
        </div>

        {/* Active AI Breach Notification Banner Overlay */}
        {aiAlert?.breachDetected && (
          <div className="absolute bottom-20 left-4 right-4 bg-red-950/95 border-2 border-red-500 rounded-xl p-3 shadow-2xl space-y-1 text-xs animate-pulse">
            <div className="flex items-center gap-1.5 text-red-400 font-bold font-mono">
              <Flame className="w-4 h-4 animate-bounce" />
              <span>🚨 AI SYSTEM WARN: {aiAlert.type}</span>
            </div>
            <p className="text-zinc-300 leading-normal">{aiAlert.description}</p>
          </div>
        )}
      </div>

      {/* MOBILE CONTROL ACTUATORS BAR */}
      <footer className="bg-slate-950 border-t border-white/10 px-6 py-4 flex items-center justify-around shrink-0 gap-4">
        <button
          onClick={toggleFacingMode}
          className="bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-white/10 p-3 rounded-full transition cursor-pointer flex items-center justify-center"
          title="Toggle Front/Rear Camera"
        >
          <RefreshCw className="w-5 h-5" />
        </button>

        {isActive ? (
          <button
            onClick={stopCamera}
            className="bg-red-600 hover:bg-red-500 text-white p-4 rounded-full transition cursor-pointer shadow-lg shadow-red-600/20 flex items-center justify-center animate-pulse"
            title="Stop Transmission"
          >
            <Square className="w-6 h-6 fill-white" />
          </button>
        ) : (
          <button
            onClick={startCamera}
            className="bg-emerald-600 hover:bg-emerald-500 text-white p-4 rounded-full transition cursor-pointer shadow-lg shadow-emerald-600/20 flex items-center justify-center"
            title="Start Transmission"
          >
            <Play className="w-6 h-6 fill-white" />
          </button>
        )}

        <button
          onClick={() => {
            if (confirm("Disconnect remote terminal session?")) {
              stopCamera();
              window.location.search = ""; // Redirect back to normal desktop view
            }
          }}
          className="bg-red-950/30 hover:bg-red-900 border border-red-500/30 text-red-400 p-3 rounded-full transition cursor-pointer flex items-center justify-center"
          title="Terminate Link"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </footer>

    </div>
  );
}
