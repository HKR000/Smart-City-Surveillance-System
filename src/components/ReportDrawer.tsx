import React, { useState, useRef, DragEvent } from "react";
import { Upload, AlertOctagon, HelpCircle, FileText, CheckCircle, Flame, Eye, Info, X } from "lucide-react";
import { Location } from "../types";

interface ReportDrawerProps {
  onSuccess: () => void;
  spatialQueryCenter: Location | null;
}

export default function ReportDrawer({ onSuccess, spatialQueryCenter }: ReportDrawerProps) {
  const [showInfo, setShowInfo] = useState(false);
  const [type, setType] = useState("Traffic Accident");
  const [severity, setSeverity] = useState("Medium");
  const [description, setDescription] = useState("");
  const [lat, setLat] = useState("28.6273");
  const [lng, setLng] = useState("77.3725");
  
  // File upload states
  const [dragActive, setDragActive] = useState(false);
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync coordinates if map was clicked
  const setCoordsFromMap = () => {
    if (spatialQueryCenter) {
      setLat(spatialQueryCenter.lat.toFixed(5));
      setLng(spatialQueryCenter.lng.toFixed(5));
    }
  };

  // Convert uploaded file to base64
  const processFile = (file: File) => {
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onloadend = () => {
      setFileBase64(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const triggerUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description) return;

    setLoading(true);
    setResult(null);

    try {
      const response = await fetch("/api/city/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          severity,
          description,
          location: { lat: parseFloat(lat), lng: parseFloat(lng) },
          base64Image: fileBase64,
          reportingSource: "Citizen SOS",
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setResult(data);
        onSuccess();
        // Clear fields on successful report
        setDescription("");
        setFileBase64(null);
        setFileName(null);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#080808] border border-white/10 rounded-xl overflow-hidden font-sans">
      {/* Header */}
      <div className="bg-[#0a0a0a] px-4 py-3 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertOctagon className="w-4 h-4 text-cyan-400" />
          <span className="font-display font-medium tracking-wide text-white text-sm">
            Citizen SOS Portal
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
        <span className="text-[10px] bg-red-500/10 text-red-400 font-mono border border-red-500/20 px-1.5 py-0.5 rounded">
          Priority Line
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
            <AlertOctagon className="w-3.5 h-3.5 text-cyan-400" />
            Citizen SOS & Multimodal Triage
          </div>
          <p className="mb-2">
            Allows operators to simulate active hazard submission from citizens or on-field CCTV feeds.
          </p>
          <ul className="space-y-1.5 list-disc list-inside text-slate-400 pl-1">
            <li><strong className="text-slate-200">Map Integration:</strong> Click any point on the main 2D GIS Map to capture custom latitude/longitude coordinates instantly.</li>
            <li><strong className="text-slate-200">Image Classification:</strong> Drag-and-drop or browse an image of a hazard (accident, road-damage, etc.).</li>
            <li><strong className="text-slate-200">YOLOv11:</strong> Simulates bounding box segmentation and triggers direct Standard Operating Procedures (SOPs).</li>
          </ul>
        </div>
      )}

      <div className="p-4 space-y-4 max-h-[380px] overflow-y-auto">
        <p className="text-[10px] text-slate-400 leading-relaxed font-sans">
          Simulate a citizen submitting a hazard report with GPS coordinate positioning. Upload an image to trigger the multimodal Gemini classifier with simulated YOLOv11 bounding box analysis.
        </p>

        {spatialQueryCenter && (
          <div className="p-2.5 rounded bg-cyan-500/10 border border-cyan-500/30 flex justify-between items-center">
            <div className="text-[10px] text-cyan-400 font-mono">
              MAP CLICK DETECTED: {spatialQueryCenter.lat.toFixed(4)}, {spatialQueryCenter.lng.toFixed(4)}
            </div>
            <button
              onClick={setCoordsFromMap}
              className="bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-[9px] px-2 py-0.5 rounded transition cursor-pointer"
            >
              APPLY COORDS
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Row 1: Type and Severity */}
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1 text-[10px] font-mono text-slate-400">
              <label>HAZARD CATEGORY</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="bg-[#050505] border border-white/10 rounded px-2 py-1 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 cursor-pointer"
              >
                <option value="Traffic Accident">Traffic Accident</option>
                <option value="Fire">Fire / Smoke</option>
                <option value="Crowd Surge">Crowd Surge</option>
                <option value="Security Threat">Security Threat</option>
                <option value="Medical Emergency">Medical Emergency</option>
                <option value="Weather Hazard">Weather Hazard</option>
              </select>
            </div>

            <div className="flex flex-col gap-1 text-[10px] font-mono text-slate-400">
              <label>SEVERITY LEVEL</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="bg-[#050505] border border-white/10 rounded px-2 py-1 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 cursor-pointer"
              >
                <option value="Low">Low (P4)</option>
                <option value="Medium">Medium (P3)</option>
                <option value="High">High (P2)</option>
                <option value="Critical">Critical (P1)</option>
              </select>
            </div>
          </div>

          {/* Row 2: Location coords */}
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1 text-[10px] font-mono text-slate-400">
              <label>LATITUDE COORDINATES</label>
              <input
                type="text"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                className="bg-[#050505] border border-white/10 rounded px-2 py-1 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 font-mono"
              />
            </div>
            <div className="flex flex-col gap-1 text-[10px] font-mono text-slate-400">
              <label>LONGITUDE COORDINATES</label>
              <input
                type="text"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                className="bg-[#050505] border border-white/10 rounded px-2 py-1 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 font-mono"
              />
            </div>
          </div>

          {/* Row 3: Description */}
          <div className="flex flex-col gap-1 text-[10px] font-mono text-slate-400">
            <label>REPORT DETAIL (DESCRIPTION)</label>
            <textarea
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide exact details of incident, e.g., Fire near Sector 62 Station exit under strong winds..."
              className="bg-[#050505] border border-white/10 rounded px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500 font-sans"
            />
          </div>

          {/* Row 4: Drag & Drop File Upload */}
          <div className="flex flex-col gap-1 text-[10px] font-mono text-slate-400">
            <label>ON-SPOT EVIDENCE SNAPSHOT / CITIZEN CAMERA (IMAGE)</label>
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={triggerUploadClick}
              className={`border border-dashed rounded-lg p-4 flex flex-col items-center justify-center text-center cursor-pointer transition ${
                dragActive ? "border-cyan-500 bg-cyan-500/5" : "border-white/5 hover:border-white/10 bg-black/40"
              }`}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                className="hidden"
              />
              <Upload className="w-5 h-5 text-slate-500 mb-1.5" />
              <span className="text-[10px] font-sans text-slate-300 font-medium">
                {fileName ? fileName : "Drag & drop image here or click to browse"}
              </span>
              <span className="text-[9px] text-slate-650 mt-1 font-mono">JPG, PNG up to 5MB</span>
            </div>
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={loading || !description}
            className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:bg-white/5 disabled:text-slate-650 text-white py-2 rounded text-xs font-display font-semibold tracking-wide transition cursor-pointer"
          >
            {loading ? "Analyzing image with Multimodal AI..." : "Submit Citizen SOS & Run Triage"}
          </button>
        </form>

        {/* Dynamic computer vision result */}
        {result && (
          <div className="p-3 bg-[#050505] rounded-lg border border-white/10 flex flex-col gap-2.5 font-sans">
            <div className="flex items-center gap-1.5 text-cyan-400 text-xs font-bold border-b border-white/5 pb-2">
              <CheckCircle className="w-4 h-4" /> AI CLASSIFICATION SUCCESSFUL
            </div>

            <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-slate-400">
              <div>
                CONFIDENCE RATIO: <span className="text-white font-bold">{result.confidence}%</span>
              </div>
              <div>
                HAZARD ID: <span className="text-white font-bold">{result.id}</span>
              </div>
            </div>

            {/* Displaying uploaded snapshot with bounding boxes overlaid */}
            {result.imageUrl && (
              <div className="relative border border-white/10 rounded bg-[#0a0a0a] overflow-hidden flex items-center justify-center h-44">
                <img
                  src={result.imageUrl}
                  alt="Triage upload"
                  className="w-full h-full object-cover opacity-60"
                  referrerPolicy="no-referrer"
                />

                {/* Simulated Computer Vision YOLO Bounding Box Overlay */}
                <div className="absolute inset-0 p-4 pointer-events-none">
                  {/* Bounding Box Card */}
                  <div className="absolute top-1/4 left-1/4 border-2 border-red-500 rounded p-1 flex flex-col gap-0.5 bg-red-500/10">
                    <span className="text-[8px] font-mono bg-red-500 text-white font-bold px-1 rounded uppercase tracking-wide">
                      {result.type} ({result.confidence}%)
                    </span>
                    <span className="text-[7px] font-mono text-zinc-200">
                      {result.yoloBoundingBoxes || "YOLOv11: Region identified"}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="text-[10.5px] leading-relaxed text-slate-300">
              <strong className="text-slate-200">SOP Triggered:</strong> {result.sopStep}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
