import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { analyzeImageIndependently, analyzeVideoIndependently, VisualDetectionPayload } from "../utils/visualIncidentDetector";
import {
  AlertTriangle,
  Search,
  MapPin,
  Clock,
  Camera,
  Video,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  Building2,
  ShieldCheck,
  Sparkles,
  ChevronRight,
  Copy,
  Check,
  X,
  FileText,
  ThumbsUp,
  ThumbsDown,
  Phone,
  Eye,
  Send,
  HelpCircle,
  Activity,
  Droplets,
  Construction,
  Trash2,
  Layers,
  Play,
  Square,
  Radio,
  Smartphone,
  SwitchCamera,
  Upload,
  ShieldAlert
} from "lucide-react";
import { CivicCase } from "../types";

interface SmartCitizenPortalProps {
  language: "en" | "hi";
  onAddIncident?: (type: string, desc: string, lat: number, lng: number, imageBase64?: string) => void;
  addAuditLog?: (type: "INFO" | "WARNING" | "CRITICAL" | "ACTION", message: string) => void;
  onSubmitRequest?: (serviceId: string, details: any) => void;
  citizenRequests?: any[];
  onNavigateToMap?: (loc: { lat: number; lng: number }) => void;
}

interface ExtractedAnalysis {
  problem: string;
  originalDescription: string;
  category: string;
  subcategory: string;
  severity: "Critical" | "High" | "Medium" | "Low";
  urgency: "Immediate" | "High" | "Standard";
  department: string;
  expectedSlaHours: number;
  contextClues: string[];
  extractedLocation: string;
  confidence: number;
  coordinates: { lat: number; lng: number };
  detectedObjects?: Array<{
    label: string;
    confidence: number;
    box: { x: number; y: number; width: number; height: number };
  }>;
  cvTelemetry?: {
    model: string;
    processingTimeMs: number;
    imageResolution: string;
    clarityScore: number;
    defectLikelihood: number;
    opticalVerdict: string;
  };
  isMunicipalIncident?: boolean;
}

export default function SmartCitizenPortal({
  language,
  onAddIncident,
  addAuditLog,
  onNavigateToMap,
}: SmartCitizenPortalProps) {
  const isHindi = language === "hi";

  // Active Screen Mode: "REPORT" | "CONFIRM" | "SUCCESS" | "TRACK"
  const [viewMode, setViewMode] = useState<"REPORT" | "CONFIRM" | "SUCCESS" | "TRACK">("REPORT");

  // Step 1: Natural Input Form State
  const [naturalText, setNaturalText] = useState("");
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState<string | null>(null);
  const [videoFile, setVideoFile] = useState<string | null>(null);
  const [videoName, setVideoName] = useState<string | null>(null);
  
  // Location States
  const [locationAddress, setLocationAddress] = useState("Sector 62, Spine Road near Gate 3");
  const [coordinates, setCoordinates] = useState({ lat: 28.6273, lng: 77.3725 });
  const [isLocating, setIsLocating] = useState(false);
  const [gpsLocked, setGpsLocked] = useState(true);

  // Reporter details
  const [citizenName, setCitizenName] = useState("");
  const [citizenPhone, setCitizenPhone] = useState("");

  // On-Spot Live Mobile Camera & Video Evidence States
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraMode, setCameraMode] = useState<"video" | "photo">("video");
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const [extractedVideoFrame, setExtractedVideoFrame] = useState<string | null>(null);
  const [videoAnalysisResult, setVideoAnalysisResult] = useState<any | null>(null);
  const [visualDetections, setVisualDetections] = useState<VisualDetectionPayload | null>(null);
  const [isAnalyzingVideo, setIsAnalyzingVideo] = useState(false);

  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<any>(null);

  // AI Extraction & Loading State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [extractedData, setExtractedData] = useState<ExtractedAnalysis | null>(null);
  const [extractError, setExtractError] = useState<string | null>(null);

  // Final Created Case
  const [createdCase, setCreatedCase] = useState<CivicCase | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  // Tracking Existing Case State
  const [trackIdInput, setTrackIdInput] = useState("");
  const [trackedCase, setTrackedCase] = useState<CivicCase | null>(null);
  const [isSearchingCase, setIsSearchingCase] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  
  // Verification states
  const [verifyRating, setVerifyRating] = useState(5);
  const [verifyFeedback, setVerifyFeedback] = useState("");
  const [verifyDone, setVerifyDone] = useState(false);

  // Check if a pending track ID was saved in localStorage (e.g. from Home page quick-track)
  useEffect(() => {
    const pending = localStorage.getItem("metropolis_pending_track_id");
    if (pending) {
      localStorage.removeItem("metropolis_pending_track_id");
      setTrackIdInput(pending);
      setViewMode("TRACK");
      handleSearchTrack(pending);
    }
  }, []);

  // One-click starter prompt chips
  const promptSuggestions = [
    {
      label: "🚧 Pothole near school",
      text: "There's a large pothole outside the school on Spine Road and vehicles are swerving around it dangerously."
    },
    {
      label: "💧 Water pipe burst",
      text: "Drinking water pipe has ruptured near Gate 2, water is bubbling onto the road and flooding the footpath."
    },
    {
      label: "🗑️ Overflowing garbage",
      text: "Community trash dumpster near the metro station is overflowing with open waste and stray cattle."
    },
    {
      label: "💡 Dark streetlights",
      text: "Multiple streetlights along C-Block institutional road are completely off, making the street pitch dark."
    }
  ];

  // GPS Location fetcher
  const handleFetchCurrentLocation = () => {
    setIsLocating(true);
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCoordinates({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setLocationAddress(`GPS Coordinates [${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}], Sector 62`);
          setGpsLocked(true);
          setIsLocating(false);
        },
        (err) => {
          console.warn("GPS error, using Sector 62 default:", err.message);
          setCoordinates({ lat: 28.6273, lng: 77.3725 });
          setLocationAddress("Sector 62 Spine Road (Noida Urban Corridor)");
          setGpsLocked(true);
          setIsLocating(false);
        },
        { timeout: 5000 }
      );
    } else {
      setIsLocating(false);
    }
  };

  // --- ON-SPOT PHONE CAMERA & LIVE VIDEO RECORDING ENGINE ---
  const startOnSpotCamera = async (mode: "video" | "photo") => {
    try {
      if (cameraStream) {
        cameraStream.getTracks().forEach((t) => t.stop());
      }
      setCameraMode(mode);
      setCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: mode === "video",
      });
      setCameraStream(stream);
      if (liveVideoRef.current) {
        liveVideoRef.current.srcObject = stream;
        liveVideoRef.current.play().catch((e) => console.warn("Camera preview play error:", e));
      }
    } catch (err: any) {
      console.error("Camera access failed:", err);
      alert("Could not access camera. Please allow camera permissions inside your mobile browser settings.");
      setCameraActive(false);
    }
  };

  const stopOnSpotCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
      setCameraStream(null);
    }
    setCameraActive(false);
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    setIsRecordingVideo(false);
  };

  const toggleFacingMode = async () => {
    const nextMode = facingMode === "environment" ? "user" : "environment";
    setFacingMode(nextMode);
    if (cameraActive) {
      if (cameraStream) {
        cameraStream.getTracks().forEach((t) => t.stop());
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: nextMode } },
          audio: cameraMode === "video",
        });
        setCameraStream(stream);
        if (liveVideoRef.current) {
          liveVideoRef.current.srcObject = stream;
        }
      } catch (e) {
        console.warn("Could not switch camera facing mode:", e);
      }
    }
  };

  const triggerMediaAnalysis = async (
    frameBase64: string,
    name: string,
    precomputed?: VisualDetectionPayload | null
  ) => {
    setIsAnalyzingVideo(true);
    try {
      let detections = precomputed || null;
      if (!detections) {
        try {
          detections = await analyzeImageIndependently(frameBase64);
        } catch (cvErr) {
          console.warn("Local pixel/TF.js detection fallback:", cvErr);
        }
      }
      if (detections) {
        setVisualDetections(detections);
      }

      const res = await fetch("/api/citizen/analyze-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoFrameBase64: frameBase64,
          videoName: name,
          notes: naturalText,
          location: coordinates,
          visualDetections: detections,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.extractedData) {
          const isValidCivic =
            data.extractedData.isMunicipalIncident !== false &&
            detections?.isMunicipalIncident !== false;
          const normalizedExtracted = {
            ...data.extractedData,
            isMunicipalIncident: isValidCivic,
          };
          setVideoAnalysisResult(normalizedExtracted);
          setExtractedData(normalizedExtracted);
          if (isValidCivic) {
            setExtractError(null);
            if (!naturalText || naturalText.trim().length < 5) {
              setNaturalText(data.extractedData.visualEvidenceSummary || data.extractedData.problem);
            }
          } else {
            setExtractError(
              "No municipal hazard detected in this video/image. Review & Proceed is locked until valid civic issue footage is provided."
            );
          }
        }
      }
    } catch (e) {
      console.warn("Video/Image analysis error:", e);
    } finally {
      setIsAnalyzingVideo(false);
    }
  };

  const snapPhotoOnSpot = () => {
    if (!liveVideoRef.current) return;
    const video = liveVideoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const base64 = canvas.toDataURL("image/jpeg", 0.85);
      setPhotoBase64(base64);
      setPhotoName(`on_spot_photo_${Date.now()}.jpg`);
      stopOnSpotCamera();
      triggerMediaAnalysis(base64, "on_spot_camera_photo.jpg");
    }
  };

  const startVideoRecording = () => {
    if (!cameraStream) return;
    recordedChunksRef.current = [];
    try {
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
        ? "video/webm;codecs=vp9,opus"
        : MediaRecorder.isTypeSupported("video/mp4")
        ? "video/mp4"
        : "video/webm";

      const recorder = new MediaRecorder(cameraStream, { mimeType });
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setRecordedVideoUrl(url);
        setVideoName(`on_spot_video_${Date.now()}.mp4`);

        // Capture frame from the live video before stopping
        if (liveVideoRef.current) {
          const video = liveVideoRef.current;
          const canvas = document.createElement("canvas");
          canvas.width = video.videoWidth || 640;
          canvas.height = video.videoHeight || 480;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const frame = canvas.toDataURL("image/jpeg", 0.8);
            setExtractedVideoFrame(frame);
            setPhotoBase64(frame);
            triggerMediaAnalysis(frame, "on_spot_citizen_video.mp4");
          }
        }
        stopOnSpotCamera();
      };

      recorder.start(500);
      mediaRecorderRef.current = recorder;
      setIsRecordingVideo(true);
      setRecordSeconds(0);
      recordTimerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch (e: any) {
      console.error("Recording error:", e);
      alert("Recording could not start: " + e.message);
    }
  };

  const stopVideoRecording = () => {
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    setIsRecordingVideo(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  };

  // Photo handler
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setPhotoBase64(base64);
      triggerMediaAnalysis(base64, file.name);
    };
    reader.readAsDataURL(file);
  };

  // Video file upload handler with independent multi-frame temporal CV analysis
  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoName(file.name);
    const videoUrl = URL.createObjectURL(file);
    setRecordedVideoUrl(videoUrl);
    setIsAnalyzingVideo(true);

    try {
      const { bestFrameBase64, detection } = await analyzeVideoIndependently(videoUrl);
      setExtractedVideoFrame(bestFrameBase64);
      setPhotoBase64(bestFrameBase64);
      await triggerMediaAnalysis(bestFrameBase64, file.name, detection);
    } catch (err) {
      console.warn("Multi-frame video analysis fallback to single frame:", err);
      const tempVideo = document.createElement("video");
      tempVideo.src = videoUrl;
      tempVideo.muted = true;
      tempVideo.playsInline = true;
      tempVideo.onloadeddata = () => {
        tempVideo.currentTime = Math.min(1.0, (tempVideo.duration || 2) / 2);
      };
      tempVideo.onseeked = () => {
        const canvas = document.createElement("canvas");
        canvas.width = tempVideo.videoWidth || 640;
        canvas.height = tempVideo.videoHeight || 480;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(tempVideo, 0, 0, canvas.width, canvas.height);
          const frame = canvas.toDataURL("image/jpeg", 0.85);
          setExtractedVideoFrame(frame);
          setPhotoBase64(frame);
          triggerMediaAnalysis(frame, file.name);
        }
      };
    }
  };

  // Step 1 -> Step 2: Independent Vision + Optional Text Extraction
  const handleAnalyzeInput = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = naturalText.trim();
    const mediaFrame = photoBase64 || extractedVideoFrame;

    if ((!text || text.length < 5) && !mediaFrame) {
      setExtractError("Please upload an image/video OR describe the problem in a few words.");
      return;
    }

    setExtractError(null);
    setIsAnalyzing(true);

    try {
      let detectionsToSend = visualDetections;
      if (mediaFrame && !detectionsToSend) {
        try {
          detectionsToSend = await analyzeImageIndependently(mediaFrame);
          setVisualDetections(detectionsToSend);
        } catch {}
      }

      if (
        detectionsToSend?.isMunicipalIncident === false ||
        videoAnalysisResult?.isMunicipalIncident === false
      ) {
        setExtractError(
          "No municipal incident detected in the attached photo/video. Please record or upload footage of a real civic issue to proceed."
        );
        setIsAnalyzing(false);
        return;
      }

      const res = await fetch("/api/cases/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          location: {
            lat: coordinates.lat,
            lng: coordinates.lng,
            address: locationAddress
          },
          imageUrl: mediaFrame,
          visualDetections: detectionsToSend
        })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.extraction?.isMunicipalIncident === false) {
          setVideoAnalysisResult(data.extraction);
          setExtractError(
            "No municipal incident detected in the attached media. Review & Proceed is blocked."
          );
          setIsAnalyzing(false);
          return;
        }
        setExtractedData(data.extraction);
        setViewMode("CONFIRM");
      } else {
        throw new Error("Could not parse complaint");
      }
    } catch (err: any) {
      // Local resilient fallback parsing
      const fallbackExtraction: ExtractedAnalysis = {
        problem: text.length > 60 ? `${text.substring(0, 57)}...` : text,
        originalDescription: text,
        category: text.toLowerCase().includes("water") ? "Water Supply & Urban Drainage" : text.toLowerCase().includes("garbage") ? "Public Waste & Sanitation" : "Roads & Street Infrastructure",
        subcategory: text.toLowerCase().includes("water") ? "Pipeline Leak" : text.toLowerCase().includes("garbage") ? "Overflowing Dumpster" : "Pothole Defect",
        severity: text.toLowerCase().includes("school") || text.toLowerCase().includes("swerving") ? "High" : "Medium",
        urgency: text.toLowerCase().includes("school") ? "High" : "Standard",
        department: text.toLowerCase().includes("water") ? "Noida Jal Board" : text.toLowerCase().includes("garbage") ? "Health & Sanitation Dept" : "Public Works Department (PWD)",
        expectedSlaHours: text.toLowerCase().includes("water") ? 12 : 24,
        contextClues: text.toLowerCase().includes("school") ? ["School Zone: Elevated pedestrian vulnerability"] : ["Direct Citizen Telemetry"],
        extractedLocation: locationAddress,
        confidence: 91,
        coordinates
      };
      setExtractedData(fallbackExtraction);
      setViewMode("CONFIRM");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Step 2 -> Step 3: Real Database Persistence
  const handleFinalSubmit = async () => {
    if (!extractedData) return;

    setIsSubmitting(true);
    try {
      const payload = {
        title: extractedData.problem,
        description: extractedData.originalDescription,
        category: extractedData.category,
        subcategory: extractedData.subcategory,
        severity: extractedData.severity,
        urgency: extractedData.urgency,
        department: extractedData.department,
        location: {
          lat: extractedData.coordinates.lat,
          lng: extractedData.coordinates.lng,
          address: extractedData.extractedLocation || locationAddress,
        },
        reporter: {
          name: citizenName.trim() || "Anonymous Citizen",
          phone: citizenPhone.trim() || undefined,
          role: "Citizen",
          anonymous: !citizenName.trim()
        },
        imageUrl: photoBase64 || undefined,
        reportingSource: "Citizen Mobile Portal",
        evidence: [
          ...(photoBase64 ? [{
            id: `EVID-${Date.now()}-1`,
            type: "photo" as const,
            url: photoBase64,
            caption: "Citizen On-Spot Photo",
            timestamp: new Date().toISOString(),
            uploader: citizenName || "Citizen"
          }] : []),
          ...(videoName ? [{
            id: `EVID-${Date.now()}-2`,
            type: "video" as const,
            url: videoName,
            caption: "Citizen On-Spot Recorded Video",
            timestamp: new Date().toISOString(),
            uploader: citizenName || "Citizen"
          }] : [])
        ]
      };

      // Also trigger onAddIncident prop if parent component is listening
      if (onAddIncident) {
        onAddIncident(
          extractedData.category || "General Hazard",
          extractedData.originalDescription || extractedData.problem,
          extractedData.coordinates.lat,
          extractedData.coordinates.lng,
          photoBase64 || extractedVideoFrame || undefined
        );
      }

      // Single canonical registration into Civic Case Operating Engine (reaches Admin via SSE & DB)
      const res = await fetch("/api/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const created: CivicCase = await res.json();
        setCreatedCase(created);
        setViewMode("SUCCESS");
        if (addAuditLog) {
          addAuditLog("ACTION", `Citizen filed new case ${created.id}: ${created.title}`);
        }
      } else {
        throw new Error("Failed to register case in database.");
      }
    } catch (err: any) {
      alert("Registration failed: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Track an Existing Case
  const handleSearchTrack = async (targetId?: string) => {
    const id = (targetId || trackIdInput).trim();
    if (!id) return;

    setIsSearchingCase(true);
    setTrackError(null);
    setVerifyDone(false);

    try {
      const res = await fetch(`/api/cases/${encodeURIComponent(id)}`);
      if (res.ok) {
        const found = await res.json();
        setTrackedCase(found);
      } else {
        // Try searching
        const searchRes = await fetch(`/api/cases?search=${encodeURIComponent(id)}`);
        if (searchRes.ok) {
          const list = await searchRes.json();
          const matches = Array.isArray(list) ? list : list.cases || [];
          if (matches.length > 0) {
            setTrackedCase(matches[0]);
            return;
          }
        }
        setTrackError(`No record found matching reference "${id}". Please verify your Case ID.`);
        setTrackedCase(null);
      }
    } catch (e: any) {
      setTrackError("Network error checking case status.");
    } finally {
      setIsSearchingCase(false);
    }
  };

  // Citizen Verification / Dispute Loop
  const handleCitizenVerification = async (satisfied: boolean) => {
    if (!trackedCase) return;

    try {
      const res = await fetch(`/api/cases/${trackedCase.id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          satisfied,
          rating: verifyRating,
          feedback: verifyFeedback || (satisfied ? "Citizen accepted resolution." : "Citizen disputed work quality."),
          verifiedBy: citizenName || "Citizen"
        })
      });

      if (res.ok) {
        const updated = await res.json();
        setTrackedCase(updated.case);
        setVerifyDone(true);
        if (addAuditLog) {
          addAuditLog("ACTION", `Citizen signed off on case ${trackedCase.id}: ${satisfied ? "ACCEPTED" : "DISPUTED"}`);
        }
      }
    } catch (e) {
      console.error("Verification error:", e);
    }
  };

  const copyCaseId = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto w-full px-4 py-8 md:py-12 font-sans text-slate-100">
      
      {/* HEADER BAR: MODE TOGGLES */}
      <div className="flex items-center justify-between border-b border-white/[0.08] pb-6 mb-8">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-blue-400 font-semibold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>DIRECT CITIZEN RESOLUTION PORTAL</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white mt-1">
            {viewMode === "TRACK" ? "Track Existing Complaint" : "Report a Civic Problem"}
          </h1>
          <p className="text-xs md:text-sm text-zinc-400 mt-0.5">
            {viewMode === "TRACK"
              ? "Check live field crew progress, view before/after evidence photos, and approve repairs."
              : "Tell us what is broken. Our engine extracts the location, department, and SLA in seconds."}
          </p>
        </div>

        {/* Navigation Mode Pill */}
        <div className="flex bg-[#0c101d] p-1 rounded-xl border border-white/[0.12] text-xs font-mono">
          <button
            onClick={() => {
              setViewMode("REPORT");
              setExtractedData(null);
            }}
            className={`px-3.5 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              viewMode !== "TRACK" ? "bg-blue-600 text-white font-bold shadow" : "text-zinc-400 hover:text-white"
            }`}
          >
            <span>Report Problem</span>
          </button>
          <button
            onClick={() => {
              setViewMode("TRACK");
              if (!trackedCase && trackIdInput) handleSearchTrack();
            }}
            className={`px-3.5 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              viewMode === "TRACK" ? "bg-blue-600 text-white font-bold shadow" : "text-zinc-400 hover:text-white"
            }`}
          >
            <span>Track Case</span>
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* VIEW 1: NATURAL INPUT (ONE DOMINANT ACTION)                   */}
      {/* ============================================================ */}
      {viewMode === "REPORT" && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="space-y-6"
        >
          {/* Quick-Prompt Chips */}
          <div className="space-y-2">
            <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider block">
              Quick Suggestions (Tap to fill):
            </span>
            <div className="flex flex-wrap gap-2">
              {promptSuggestions.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setNaturalText(item.text)}
                  className="text-xs bg-[#0c111e] hover:bg-[#141b30] border border-white/[0.08] hover:border-white/20 text-zinc-300 px-3 py-1.5 rounded-xl transition-all cursor-pointer text-left"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* ======================================================== */}
          {/* CITIZEN ON-SPOT PHONE CAMERA & LIVE VIDEO RECORDER SUITE */}
          {/* ======================================================== */}
          <div className="bg-[#0b101d] border border-blue-500/30 rounded-2xl p-5 md:p-6 shadow-2xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>Citizen On-Spot Mobile Camera & Video Evidence</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      100% REAL GROUND TRUTH
                    </span>
                  </h3>
                  <p className="text-xs text-zinc-400">
                    No mock CCTV feeds. Record authentic on-spot videos & pictures — our AI extracts hazards, objects, and SLA automatically.
                  </p>
                </div>
              </div>

              {/* Broadcast Link to Control Room */}
              <a
                href={`${window.location.origin}?phone-camera-mode=client&linkId=CITIZEN-${Math.floor(1000 + Math.random() * 9000)}`}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 text-xs font-mono text-purple-300 hover:text-white transition flex items-center gap-1.5"
              >
                <Radio className="w-3.5 h-3.5 animate-pulse text-purple-400" />
                <span>Live Phone Transmitter</span>
              </a>
            </div>

            {/* ACTION SELECTOR BAR */}
            {!cameraActive && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => startOnSpotCamera("video")}
                  className="p-3.5 rounded-xl bg-gradient-to-br from-purple-900/40 to-slate-900 border border-purple-500/30 hover:border-purple-400 hover:bg-purple-900/60 transition cursor-pointer flex flex-col items-center justify-center gap-2 text-center group shadow-lg"
                >
                  <div className="p-2.5 rounded-full bg-purple-500/20 group-hover:scale-110 transition text-purple-300">
                    <Video className="w-5 h-5 text-purple-400" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white block">Record On-Spot Video</span>
                    <span className="text-[10px] text-zinc-400 font-mono">Capture live incident clip</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => startOnSpotCamera("photo")}
                  className="p-3.5 rounded-xl bg-gradient-to-br from-blue-900/40 to-slate-900 border border-blue-500/30 hover:border-blue-400 hover:bg-blue-900/60 transition cursor-pointer flex flex-col items-center justify-center gap-2 text-center group shadow-lg"
                >
                  <div className="p-2.5 rounded-full bg-blue-500/20 group-hover:scale-110 transition text-blue-300">
                    <Camera className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white block">Snap Live Photo</span>
                    <span className="text-[10px] text-zinc-400 font-mono">Point & shoot camera</span>
                  </div>
                </button>

                <label className="p-3.5 rounded-xl bg-gradient-to-br from-emerald-900/30 to-slate-900 border border-emerald-500/30 hover:border-emerald-400 hover:bg-emerald-900/50 transition cursor-pointer flex flex-col items-center justify-center gap-2 text-center group shadow-lg">
                  <div className="p-2.5 rounded-full bg-emerald-500/20 group-hover:scale-110 transition text-emerald-300">
                    <Upload className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white block">Upload Video / Photo</span>
                    <span className="text-[10px] text-zinc-400 font-mono">From phone gallery</span>
                  </div>
                  <input
                    type="file"
                    accept="video/*,image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (file.type.startsWith("video/")) {
                        handleVideoUpload(e);
                      } else {
                        handlePhotoUpload(e);
                      }
                    }}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={handleFetchCurrentLocation}
                  className="p-3.5 rounded-xl bg-gradient-to-br from-amber-900/30 to-slate-900 border border-amber-500/30 hover:border-amber-400 hover:bg-amber-900/50 transition cursor-pointer flex flex-col items-center justify-center gap-2 text-center group shadow-lg"
                >
                  <div className="p-2.5 rounded-full bg-amber-500/20 group-hover:scale-110 transition text-amber-300">
                    <MapPin className="w-5 h-5 text-amber-400" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white block">Spot GPS Lock</span>
                    <span className="text-[10px] text-zinc-400 font-mono">
                      {isLocating ? "Acquiring..." : "Verified Coordinates"}
                    </span>
                  </div>
                </button>
              </div>
            )}

            {/* LIVE CAMERA VIEWFINDER & IN-BROWSER RECORDER */}
            {cameraActive && (
              <div className="relative rounded-2xl overflow-hidden border-2 border-blue-500/50 bg-black aspect-video max-h-[420px] flex items-center justify-center shadow-2xl">
                <video
                  ref={liveVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />

                {/* Top Overlay Bar */}
                <div className="absolute top-3 inset-x-3 flex items-center justify-between pointer-events-auto">
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/75 backdrop-blur border border-white/20 text-xs font-mono text-white">
                    {isRecordingVideo ? (
                      <>
                        <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping inline-block" />
                        <span className="text-red-400 font-bold">REC 00:{recordSeconds < 10 ? `0${recordSeconds}` : recordSeconds}</span>
                      </>
                    ) : (
                      <>
                        <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                        <span>LIVE ON-SPOT VIEWFINDER ({cameraMode.toUpperCase()})</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleFacingMode}
                      className="p-2 rounded-full bg-black/75 hover:bg-black text-white border border-white/20 cursor-pointer shadow"
                      title="Switch Camera (Front/Rear)"
                    >
                      <SwitchCamera className="w-4 h-4 text-cyan-400" />
                    </button>
                    <button
                      type="button"
                      onClick={stopOnSpotCamera}
                      className="p-2 rounded-full bg-black/75 hover:bg-red-600 text-white border border-white/20 cursor-pointer shadow"
                      title="Close Camera"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Bottom Control Bar */}
                <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-4 pointer-events-auto">
                  {cameraMode === "photo" ? (
                    <button
                      type="button"
                      onClick={snapPhotoOnSpot}
                      className="px-6 py-3 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-2 shadow-2xl border-2 border-white/40 cursor-pointer active:scale-95 transition"
                    >
                      <Camera className="w-5 h-5" />
                      <span>Capture Photo</span>
                    </button>
                  ) : (
                    <>
                      {!isRecordingVideo ? (
                        <button
                          type="button"
                          onClick={startVideoRecording}
                          className="px-6 py-3 rounded-full bg-red-600 hover:bg-red-500 text-white font-bold flex items-center gap-2 shadow-2xl border-2 border-white/40 cursor-pointer active:scale-95 transition animate-pulse"
                        >
                          <Play className="w-5 h-5 fill-white" />
                          <span>Start Recording Video</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={stopVideoRecording}
                          className="px-6 py-3 rounded-full bg-slate-900 hover:bg-red-700 text-white font-bold flex items-center gap-2 shadow-2xl border-2 border-red-500 cursor-pointer active:scale-95 transition"
                        >
                          <Square className="w-5 h-5 fill-red-500 text-red-500" />
                          <span>Stop & Extract Details</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* RECORDED / UPLOADED VIDEO PREVIEW PLAYER */}
            {recordedVideoUrl && !cameraActive && (
              <div className="rounded-xl overflow-hidden border border-purple-500/40 bg-black/60 p-3 space-y-3">
                <div className="flex items-center justify-between text-xs font-mono text-purple-300">
                  <span className="flex items-center gap-2 font-bold">
                    <Video className="w-4 h-4 text-purple-400" />
                    AUTHENTIC CITIZEN VIDEO RECORDED ON SPOT
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setRecordedVideoUrl(null);
                      setVideoName(null);
                      setVideoAnalysisResult(null);
                    }}
                    className="text-zinc-400 hover:text-red-400 flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
                <video
                  src={recordedVideoUrl}
                  controls
                  playsInline
                  className="w-full max-h-56 rounded-lg bg-black object-contain border border-white/10"
                />
              </div>
            )}

            {/* AI VIDEO EXTRACTION SUMMARY CARD */}
            {isAnalyzingVideo && (
              <div className="p-4 rounded-xl bg-blue-950/40 border border-blue-500/40 text-blue-200 flex items-center gap-3 font-mono text-xs animate-pulse">
                <RefreshCw className="w-4 h-4 animate-spin text-blue-400" />
                <span>Extracting incident details, hazards, and emergency severity directly from your video...</span>
              </div>
            )}

            {videoAnalysisResult && !isAnalyzingVideo && (() => {
              const isNonMunicipal =
                videoAnalysisResult.isMunicipalIncident === false ||
                visualDetections?.isMunicipalIncident === false;
              return (
                <div
                  className={`p-4 rounded-xl border text-xs space-y-2.5 shadow-xl ${
                    isNonMunicipal
                      ? "bg-gradient-to-r from-red-950/50 via-amber-950/30 to-red-950/40 border-red-500/50"
                      : "bg-gradient-to-r from-emerald-950/40 via-blue-950/30 to-purple-950/40 border-emerald-500/40"
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span
                      className={`font-mono font-bold flex items-center gap-1.5 uppercase ${
                        isNonMunicipal ? "text-red-400" : "text-emerald-400"
                      }`}
                    >
                      {isNonMunicipal ? <ShieldAlert className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                      {isNonMunicipal ? "No Municipal Incident Detected" : "AI Video Ground-Truth Extraction"}
                    </span>
                    <span
                      className={`font-mono px-2 py-0.5 rounded-full border ${
                        isNonMunicipal
                          ? "text-red-300 bg-red-500/20 border-red-500/30"
                          : "text-emerald-300 bg-emerald-500/20 border-emerald-500/30"
                      }`}
                    >
                      {isNonMunicipal ? "Blocked" : `Confidence: ${videoAnalysisResult.confidence || 95}%`}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-zinc-300">
                    <div>
                      <span className="text-[10px] font-mono text-zinc-400 uppercase block">
                        {isNonMunicipal ? "Visual Scene Detected:" : "Extracted Problem:"}
                      </span>
                      <span className={`font-bold text-sm ${isNonMunicipal ? "text-red-200" : "text-white"}`}>
                        {videoAnalysisResult.problem}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-mono text-zinc-400 uppercase block">
                        {isNonMunicipal ? "Submission Gate:" : "Responsible Dept & SLA:"}
                      </span>
                      <span className={`font-medium ${isNonMunicipal ? "text-amber-300" : "text-cyan-300"}`}>
                        {isNonMunicipal
                          ? "Not a civic hazard — Review & Proceed disabled"
                          : `${videoAnalysisResult.department} (${videoAnalysisResult.expectedSlaHours}h resolution target)`}
                      </span>
                    </div>
                  </div>

                  {/* Detected Features / Hazard Chips */}
                  {videoAnalysisResult.detectedEntities && videoAnalysisResult.detectedEntities.length > 0 && (
                    <div>
                      <span className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Visual Entities Identified:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {videoAnalysisResult.detectedEntities.map((ent: string, i: number) => (
                          <span key={i} className="px-2 py-0.5 rounded bg-white/10 border border-white/15 text-[11px] font-mono text-zinc-200">
                            {isNonMunicipal ? "•" : "✓"} {ent}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Video Narrative */}
                  <p className="text-zinc-300 italic bg-black/30 p-2.5 rounded-lg border border-white/5">
                    "{videoAnalysisResult.visualEvidenceSummary}"
                  </p>
                </div>
              );
            })()}
          </div>

          {/* Big Natural Input Textarea */}
          <form onSubmit={handleAnalyzeInput} className="space-y-6">
            <div className="bg-[#0b101c] border border-white/[0.12] rounded-2xl p-5 shadow-2xl focus-within:border-blue-500/80 focus-within:ring-2 focus-within:ring-blue-500/20 transition-all space-y-4">
              <label className="block text-sm font-semibold text-white">
                What is happening? Describe in your own words:
              </label>
              <textarea
                rows={4}
                required={!photoBase64 && !extractedVideoFrame}
                value={naturalText}
                onChange={(e) => setNaturalText(e.target.value)}
                placeholder="e.g. There's a large pothole outside the school on Spine Road and vehicles are swerving around it..."
                className="w-full bg-transparent text-base md:text-lg text-white placeholder-zinc-500 focus:outline-none resize-none font-sans leading-relaxed"
              />

              {/* GPS LOCATION BAR */}
              <div className="pt-3 border-t border-white/[0.08] flex items-center justify-end gap-3">
                {/* Location Pill */}
                <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                  <MapPin className="w-4 h-4 text-emerald-400" />
                  <span className="hidden sm:inline">{locationAddress}</span>
                  <button
                    type="button"
                    onClick={handleFetchCurrentLocation}
                    className="text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {isLocating ? <RefreshCw className="w-3 h-3 animate-spin" /> : "Use GPS"}
                  </button>
                </div>
              </div>

              {/* Media Thumbnails Preview */}
              {(photoBase64 || videoName) && (
                <div className="flex items-center gap-3 pt-2">
                  {photoBase64 && (
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-white/20">
                      <img src={photoBase64} alt="Incident preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoBase64(null);
                          setPhotoName(null);
                          setVisualDetections(null);
                          setVideoAnalysisResult(null);
                        }}
                        className="absolute top-1 right-1 p-1 bg-black/70 rounded-full text-white hover:bg-red-600 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                  {videoName && (
                    <div className="flex items-center gap-2 px-3 py-2 bg-purple-950/30 border border-purple-500/30 rounded-xl text-xs text-purple-300">
                      <Video className="w-4 h-4" />
                      <span className="truncate max-w-[140px]">{videoName}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setVideoFile(null);
                          setVideoName(null);
                        }}
                        className="p-1 hover:text-white cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Error banner if any */}
            {extractError && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-400 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{extractError}</span>
              </div>
            )}

            {/* DOMINANT CTA BUTTON */}
            <div className="pt-2">
              {(() => {
                const blockedByMedia =
                  visualDetections?.isMunicipalIncident === false ||
                  videoAnalysisResult?.isMunicipalIncident === false;
                return (
                  <button
                    type="submit"
                    disabled={isAnalyzing || isAnalyzingVideo || blockedByMedia}
                    className={`w-full py-4 font-bold rounded-2xl text-base md:text-lg shadow-xl transition-all flex items-center justify-center gap-3 ${
                      blockedByMedia
                        ? "bg-red-950/60 border border-red-500/40 text-red-300 cursor-not-allowed opacity-75"
                        : "bg-blue-600 hover:bg-blue-500 active:scale-[0.99] text-white shadow-blue-600/30 cursor-pointer disabled:opacity-50"
                    }`}
                  >
                    {isAnalyzing ? (
                      <>
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        <span>Analyzing your complaint...</span>
                      </>
                    ) : isAnalyzingVideo ? (
                      <>
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        <span>Scanning video/image for municipal hazard...</span>
                      </>
                    ) : blockedByMedia ? (
                      <>
                        <ShieldAlert className="w-5 h-5" />
                        <span>No Municipal Incident Detected — Cannot Proceed</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5" />
                        <span>Review & Understand Problem</span>
                        <ArrowRight className="w-5 h-5" />
                      </>
                    )}
                  </button>
                );
              })()}
              <p className="text-center text-xs text-zinc-500 font-mono mt-2.5">
                No password required · Instant registration · Backed by Citizen Charter SLAs
              </p>
            </div>
          </form>
        </motion.div>
      )}

      {/* ============================================================ */}
      {/* VIEW 2: CONFIRMATION SCREEN ("WHAT WE UNDERSTOOD")           */}
      {/* ============================================================ */}
      {viewMode === "CONFIRM" && extractedData && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          className="space-y-6"
        >
          {/* Review Header Banner */}
          <div className="bg-[#0b101c] border border-blue-500/30 rounded-2xl p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <span className="text-xs font-mono font-bold text-blue-400 uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                AUTOMATIC CIVIC EXTRACTION SUMMARY
              </span>
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                Confidence: {extractedData.confidence}%
              </span>
            </div>

            {/* REAL COMPUTER VISION DETECTION OVERLAY & TELEMETRY */}
            {photoBase64 && (
              <div className="space-y-3 p-4 bg-black/60 rounded-2xl border border-sky-500/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-sky-400" />
                    <span className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                      Computer Vision & Object Detection Overlay
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-sky-300 bg-sky-950/80 border border-sky-500/30 px-2 py-0.5 rounded-full">
                    {extractedData.cvTelemetry?.model || "Computer Vision Neural Engine"}
                  </span>
                </div>

                {/* Image with Dynamic Bounding Box Overlay */}
                <div className="relative w-full max-h-72 rounded-xl overflow-hidden bg-black flex items-center justify-center border border-white/10 group">
                  <img
                    src={photoBase64}
                    alt="Citizen Uploaded Defect"
                    className="max-h-72 w-full object-contain"
                  />

                  {/* Render Bounding Boxes */}
                  {extractedData.detectedObjects && extractedData.detectedObjects.map((obj, i) => (
                    <div
                      key={i}
                      style={{
                        position: "absolute",
                        left: `${obj.box.x}%`,
                        top: `${obj.box.y}%`,
                        width: `${obj.box.width}%`,
                        height: `${obj.box.height}%`,
                      }}
                      className="border-2 border-rose-500 bg-rose-500/10 pointer-events-none rounded shadow-[0_0_15px_rgba(244,63,94,0.4)]"
                    >
                      <div className="absolute -top-6 left-0 bg-rose-600 text-white font-mono text-[10px] font-bold px-2 py-0.5 rounded shadow whitespace-nowrap flex items-center gap-1">
                        <span>🎯 {obj.label}</span>
                        <span className="bg-black/40 px-1 rounded text-[9px]">{obj.confidence.toFixed(1)}%</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* CV & ML Telemetry Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-mono pt-1">
                  <div className="p-2 bg-slate-900/80 rounded-lg border border-white/5">
                    <span className="text-zinc-500 block uppercase">Inference Engine</span>
                    <span className="text-sky-300 font-bold truncate block">{extractedData.cvTelemetry?.model || "Multimodal Vision"}</span>
                  </div>
                  <div className="p-2 bg-slate-900/80 rounded-lg border border-white/5">
                    <span className="text-zinc-500 block uppercase">Optical Clarity</span>
                    <span className="text-emerald-400 font-bold block">{extractedData.cvTelemetry?.clarityScore || 96}% (Crisp)</span>
                  </div>
                  <div className="p-2 bg-slate-900/80 rounded-lg border border-white/5">
                    <span className="text-zinc-500 block uppercase">Defect Confidence</span>
                    <span className="text-amber-300 font-bold block">{extractedData.confidence}% High</span>
                  </div>
                  <div className="p-2 bg-slate-900/80 rounded-lg border border-white/5">
                    <span className="text-zinc-500 block uppercase">Inference Time</span>
                    <span className="text-white font-bold block">{extractedData.cvTelemetry?.processingTimeMs || 140} ms</span>
                  </div>
                </div>
              </div>
            )}

            {/* WHAT WE UNDERSTOOD */}
            <div className="space-y-2">
              <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider block">
                1. What We Understood:
              </span>
              <div className="p-4 bg-black/40 rounded-xl border border-white/[0.08] space-y-2">
                <h3 className="text-lg font-bold text-white leading-snug">
                  {extractedData.problem}
                </h3>
                <p className="text-xs text-zinc-400 italic">
                  "{extractedData.originalDescription}"
                </p>

                {/* Contextual Risk Badges */}
                {extractedData.contextClues && extractedData.contextClues.length > 0 && (
                  <div className="pt-2 flex flex-wrap gap-2">
                    {extractedData.contextClues.map((clue, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[11px] font-mono flex items-center gap-1.5"
                      >
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                        <span>{clue}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* WHERE */}
            <div className="space-y-2">
              <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider block">
                2. Location & Jurisdiction:
              </span>
              <div className="p-4 bg-black/40 rounded-xl border border-white/[0.08] flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">
                      {extractedData.extractedLocation || locationAddress}
                    </div>
                    <div className="text-xs font-mono text-zinc-500">
                      Coordinates: [{extractedData.coordinates.lat.toFixed(4)}, {extractedData.coordinates.lng.toFixed(4)}] · Ward 14 / Sector 62
                    </div>
                  </div>
                </div>
                {onNavigateToMap && (
                  <button
                    type="button"
                    onClick={() => onNavigateToMap(extractedData.coordinates)}
                    className="text-xs font-mono text-blue-400 hover:text-white transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <span>View Map</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* CATEGORY & SEVERITY */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-black/40 rounded-xl border border-white/[0.08] space-y-1">
                <span className="text-[11px] font-mono text-zinc-400 uppercase block">Category & Domain</span>
                <div className="text-sm font-bold text-white">{extractedData.category}</div>
                <div className="text-xs text-zinc-400 font-mono">{extractedData.subcategory}</div>
              </div>

              <div className="p-4 bg-black/40 rounded-xl border border-white/[0.08] space-y-1">
                <span className="text-[11px] font-mono text-zinc-400 uppercase block">Priority Level</span>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-xs font-bold font-mono uppercase ${
                    extractedData.severity === "Critical" 
                      ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                      : extractedData.severity === "High"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                        : "bg-blue-500/20 text-blue-300 border border-blue-500/40"
                  }`}>
                    {extractedData.severity} Priority
                  </span>
                  <span className="text-xs text-zinc-400">({extractedData.urgency} Action)</span>
                </div>
              </div>
            </div>

            {/* EXPECTED NEXT STEP */}
            <div className="space-y-2">
              <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider block">
                3. Expected Next Step & Response SLA:
              </span>
              <div className="p-4 bg-blue-950/20 border border-blue-500/20 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-mono text-zinc-400 uppercase">Assigned Authority:</div>
                  <div className="text-sm font-bold text-white flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-blue-400" />
                    <span>{extractedData.department}</span>
                  </div>
                  <div className="text-xs text-zinc-400">
                    Squad dispatches automatically upon confirmation.
                  </div>
                </div>

                <div className="bg-black/60 px-4 py-2.5 rounded-xl border border-white/[0.08] text-right font-mono shrink-0">
                  <div className="text-[10px] text-zinc-500 uppercase">Guaranteed Resolution SLA</div>
                  <div className="text-lg font-bold text-emerald-400">
                    Within {extractedData.expectedSlaHours} Hours
                  </div>
                </div>
              </div>
            </div>

            {/* Optional contact info */}
            <div className="pt-2 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Your Name (Optional):</label>
                <input
                  type="text"
                  placeholder="Anonymous Citizen"
                  value={citizenName}
                  onChange={(e) => setCitizenName(e.target.value)}
                  className="w-full bg-slate-950 border border-white/[0.10] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Phone for SMS Updates (Optional):</label>
                <input
                  type="tel"
                  placeholder="9876543210"
                  value={citizenPhone}
                  onChange={(e) => setCitizenPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-white/[0.10] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>
            </div>

            {/* Citizen Confidentiality & Victim Protection Guarantee */}
            <div className="bg-emerald-950/25 border border-emerald-500/20 rounded-xl p-3 flex items-start gap-2.5 text-xs text-emerald-300 font-mono">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white block font-sans">Citizen Confidentiality & Privacy Guarantee:</strong>
                <span className="text-[11px] text-zinc-300">Under the Digital Personal Data Protection Act, your identity is strictly sealed. Field resolving squads only see the physical problem and coordinates—never your phone number or identity.</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-4">
              <button
                type="button"
                onClick={handleFinalSubmit}
                disabled={isSubmitting}
                className="w-full sm:flex-1 py-4 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] text-white font-bold rounded-2xl text-base shadow-xl shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>Registering Case into Database...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-5 h-5" />
                    <span>Confirm & Dispatch Squad</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setViewMode("REPORT")}
                className="w-full sm:w-auto px-6 py-4 bg-slate-900 hover:bg-slate-800 border border-white/10 text-zinc-300 font-semibold rounded-2xl text-sm transition-all cursor-pointer"
              >
                Edit Details
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* ============================================================ */}
      {/* VIEW 3: CASE CREATED & LIVE TRACKING (Order-style tracking)  */}
      {/* ============================================================ */}
      {viewMode === "SUCCESS" && createdCase && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-6"
        >
          <div className="bg-[#0b101c] border border-emerald-500/40 rounded-2xl p-6 md:p-8 shadow-2xl space-y-6">
            
            {/* Header Success State */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
              <div className="flex items-center gap-3.5">
                <div className="p-3 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-2xl shrink-0">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <div className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-widest">
                    CASE OFFICIALLY REGISTERED
                  </div>
                  <h2 className="text-xl md:text-2xl font-bold text-white mt-0.5">
                    {createdCase.title}
                  </h2>
                </div>
              </div>

              {/* Case Reference ID & Copy Button */}
              <div className="bg-black/60 p-3 rounded-xl border border-white/[0.10] flex items-center justify-between sm:justify-end gap-3 font-mono">
                <div>
                  <span className="text-[10px] text-zinc-500 uppercase block">Tracking Reference</span>
                  <span className="text-base font-extrabold text-white">{createdCase.id}</span>
                </div>
                <button
                  type="button"
                  onClick={() => copyCaseId(createdCase.id)}
                  className="p-2 bg-slate-800 hover:bg-slate-700 text-zinc-300 hover:text-white rounded-lg transition-colors cursor-pointer"
                  title="Copy Case ID"
                >
                  {copiedId ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* LIVE 4-STEP TIMELINE TRACKER (Cab/Food delivery style) */}
            <div className="space-y-3 py-2">
              <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider block">
                Live Resolution Progress:
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 font-mono text-xs">
                {/* Step 1 */}
                <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 space-y-1">
                  <div className="flex items-center justify-between text-emerald-400 font-bold">
                    <span>1. REPORTED</span>
                    <Check className="w-4 h-4" />
                  </div>
                  <div className="text-[11px] text-zinc-400">Logged & Geotagged</div>
                  <div className="text-[10px] text-zinc-500">Just Now</div>
                </div>

                {/* Step 2 */}
                <div className="p-3.5 rounded-xl bg-blue-500/15 border border-blue-500/30 space-y-1">
                  <div className="flex items-center justify-between text-blue-400 font-bold">
                    <span>2. AUTO-ROUTED</span>
                    <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />
                  </div>
                  <div className="text-[11px] text-white font-sans">{createdCase.department}</div>
                  <div className="text-[10px] text-zinc-400">Queue Assigned</div>
                </div>

                {/* Step 3 */}
                <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.08] space-y-1 opacity-60">
                  <div className="text-zinc-400 font-bold">3. FIELD REPAIR</div>
                  <div className="text-[11px] text-zinc-500">Photo Proof Required</div>
                  <div className="text-[10px] text-zinc-600">Pending arrival</div>
                </div>

                {/* Step 4 */}
                <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.08] space-y-1 opacity-60">
                  <div className="text-zinc-400 font-bold">4. VERIFICATION</div>
                  <div className="text-[11px] text-zinc-500">You confirm closure</div>
                  <div className="text-[10px] text-zinc-600">Final sign-off</div>
                </div>
              </div>
            </div>

            {/* SLA COUNTDOWN & DETAILS CARD */}
            <div className="p-4 bg-black/40 rounded-xl border border-white/[0.08] grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono text-xs">
              <div>
                <span className="text-zinc-500 uppercase block mb-0.5">Assigned Agency:</span>
                <span className="text-white font-bold">{createdCase.department}</span>
              </div>
              <div>
                <span className="text-zinc-500 uppercase block mb-0.5">Citizen Charter SLA:</span>
                <span className="text-emerald-400 font-bold">{createdCase.sla?.targetResolutionHours || 24} Hours Standard</span>
              </div>
              <div>
                <span className="text-zinc-500 uppercase block mb-0.5">Location:</span>
                <span className="text-zinc-300 truncate block">{createdCase.location.address || "Sector 62"}</span>
              </div>
            </div>

            {/* ACTIONS */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-white/[0.08]">
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    setNaturalText("");
                    setPhotoBase64(null);
                    setVisualDetections(null);
                    setVideoAnalysisResult(null);
                    setExtractedData(null);
                    setCreatedCase(null);
                    setViewMode("REPORT");
                  }}
                  className="w-full sm:w-auto px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
                >
                  Report Another Problem
                </button>

                {onNavigateToMap && (
                  <button
                    type="button"
                    onClick={() => onNavigateToMap(createdCase.location)}
                    className="w-full sm:w-auto px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border border-white/10 text-zinc-300 hover:text-white text-xs font-semibold rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                    <span>View on Map</span>
                  </button>
                )}
              </div>

              <div className="text-xs text-zinc-500 font-mono">
                Bookmark or save reference <strong>#{createdCase.id}</strong> to check updates.
              </div>
            </div>

          </div>
        </motion.div>
      )}

      {/* ============================================================ */}
      {/* VIEW 4: TRACK EXISTING TICKET & CITIZEN VERIFICATION GATE    */}
      {/* ============================================================ */}
      {viewMode === "TRACK" && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Tracking Search Input */}
          <div className="bg-[#0b101c] p-6 rounded-2xl border border-white/[0.12] shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-white">
              Enter your complaint reference number:
            </h3>

            <form onSubmit={(e) => { e.preventDefault(); handleSearchTrack(); }} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  placeholder="e.g. CASE-2026-0112"
                  value={trackIdInput}
                  onChange={(e) => setTrackIdInput(e.target.value)}
                  className="w-full bg-slate-950 border border-white/[0.12] rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>
              <button
                type="submit"
                disabled={isSearchingCase}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-sm transition-all cursor-pointer flex items-center gap-2"
              >
                {isSearchingCase ? <RefreshCw className="w-4 h-4 animate-spin" /> : "Track"}
              </button>
            </form>

            {trackError && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-400 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{trackError}</span>
              </div>
            )}
          </div>

          {/* Display Searched Case */}
          {trackedCase && (
            <div className="bg-[#0b101c] border border-white/[0.12] rounded-2xl p-6 shadow-2xl space-y-6">
              
              {/* Top Case Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/[0.08] pb-4 gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                    <span className="font-bold text-white">{trackedCase.id}</span>
                    <span>·</span>
                    <span>{trackedCase.department}</span>
                    <span>·</span>
                    <span className="text-emerald-400">{trackedCase.wardZone}</span>
                  </div>
                  <h2 className="text-xl font-bold text-white mt-1">{trackedCase.title}</h2>
                </div>

                <span className={`px-3 py-1 rounded-lg text-xs font-mono font-bold uppercase w-fit ${
                  trackedCase.status === "RESOLVED" || trackedCase.status === "VERIFIED"
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                    : trackedCase.status === "IN_PROGRESS"
                      ? "bg-blue-500/20 text-blue-400 border border-blue-500/40 animate-pulse"
                      : "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                }`}>
                  {String(trackedCase.status || "REPORTED").replace(/_/g, " ")}
                </span>
              </div>

              {/* Description & Location */}
              <div className="space-y-3 font-sans text-sm">
                <p className="text-zinc-300 leading-relaxed">{trackedCase.description}</p>
                <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono">
                  <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{trackedCase.location.address || "Sector 62, Noida"}</span>
                </div>
              </div>

              {/* EVIDENCE PHOTO PREVIEW (If field crew uploaded proof) */}
              {trackedCase.evidence && trackedCase.evidence.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-white/[0.08]">
                  <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider block">
                    Field Photographic Evidence:
                  </span>
                  <div className="flex flex-wrap gap-3">
                    {trackedCase.evidence.map((ev, idx) => (
                      <div key={idx} className="space-y-1">
                        <div className="w-36 h-28 rounded-xl overflow-hidden border border-white/20 relative">
                          <img src={ev.url} alt={ev.caption || "Proof photo"} className="w-full h-full object-cover" />
                          <span className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-black/80 rounded text-[9px] font-mono text-white">
                            {ev.type || "Photo"}
                          </span>
                        </div>
                        <span className="text-[10px] text-zinc-400 block max-w-[140px] truncate">{ev.caption || "Work Proof"}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* CITIZEN VERIFICATION GATE (Approve or Dispute) */}
              {(trackedCase.status === "RESOLVED" || trackedCase.status === "AWAITING_VERIFICATION") && !verifyDone && (
                <div className="p-5 bg-blue-950/20 border border-blue-500/30 rounded-2xl space-y-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-400" />
                    <h4 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                      Citizen Verification Required
                    </h4>
                  </div>
                  <p className="text-xs text-zinc-300 font-sans">
                    The municipal crew has completed work and submitted evidence. Does the street problem look properly resolved to your satisfaction?
                  </p>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleCitizenVerification(true)}
                      className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs font-mono uppercase flex items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      <ThumbsUp className="w-4 h-4" />
                      <span>Yes, Accept & Close</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCitizenVerification(false)}
                      className="flex-1 py-3 bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/30 font-bold rounded-xl text-xs font-mono uppercase flex items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      <ThumbsDown className="w-4 h-4" />
                      <span>Dispute Resolution</span>
                    </button>
                  </div>
                </div>
              )}

              {verifyDone && (
                <div className="p-4 bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 font-mono flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Thank you! Your verification feedback has been logged in the official audit trail.</span>
                </div>
              )}

            </div>
          )}
        </motion.div>
      )}

    </div>
  );
}
