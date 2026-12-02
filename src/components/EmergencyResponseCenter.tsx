import React, { useState, useEffect } from "react";
import {
  CivicCase,
  EmergencyType,
  EmergencyThreatLevel,
  EmergencyCaseStatus,
  EmergencyDispatchedUnit,
  EmergencySitrep,
  EmergencyPostIncidentReview,
  Location
} from "../types";
import {
  AlertTriangle,
  Flame,
  Shield,
  Siren,
  Radio,
  Clock,
  MapPin,
  Send,
  CheckCircle2,
  Users,
  Activity,
  FileText,
  Navigation,
  ExternalLink,
  ChevronRight,
  Code,
  Zap,
  Building2,
  Phone,
  Truck,
  Droplets,
  Award,
  Maximize2,
  RefreshCw,
  X,
  Volume2,
  Sliders,
  Crosshair,
  Sparkles
} from "lucide-react";

interface EmergencyResponseCenterProps {
  onNavigateToMap?: (location: Location) => void;
  currentUserRole?: string;
  currentUsername?: string;
}

const EMERGENCY_STAGES: { id: EmergencyCaseStatus; label: string; step: number; desc: string }[] = [
  { id: "DETECTED", label: "Detected", step: 1, desc: "Autonomous AI/Sensor trigger or high-urgency SOS" },
  { id: "TRIAGED", label: "Triaged", step: 2, desc: "Hazard perimeter & SOP recommendation confirmed" },
  { id: "DISPATCHED", label: "Dispatched", step: 3, desc: "Transmitted via OASIS CAP-1.2 Dispatch Adapter" },
  { id: "RESPONDING", label: "Responding", step: 4, desc: "Emergency squads en-route with live telemetry" },
  { id: "ON_SCENE", label: "On Scene", step: 5, desc: "Command established & physical arrival recorded" },
  { id: "CONTAINED", label: "Contained", step: 6, desc: "Perimeter secured & active hazard neutralized" },
  { id: "RESOLVED", label: "Resolved", step: 7, desc: "All-clear sign-off & secondary hazards mitigated" },
  { id: "POST_INCIDENT_REVIEW", label: "Post-Incident Review", step: 8, desc: "After-action debriefing & response latency audit" },
];

export default function EmergencyResponseCenter({
  onNavigateToMap,
  currentUserRole = "admin",
  currentUsername = "Emergency Duty Officer",
}: EmergencyResponseCenterProps) {
  const [emergencyCases, setEmergencyCases] = useState<CivicCase[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [adapterStatus, setAdapterStatus] = useState<any>(null);

  // Modals & Panels
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showTriageModal, setShowTriageModal] = useState(false);
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [showContainmentModal, setShowContainmentModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showCapXmlModal, setShowCapXmlModal] = useState(false);

  // Rapid Quick SOS creation state
  const [newEmergencyType, setNewEmergencyType] = useState<EmergencyType>("FIRE");
  const [newThreatLevel, setNewThreatLevel] = useState<EmergencyThreatLevel>("CRITICAL_LIFE_SAFETY");
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newLocationLat, setNewLocationLat] = useState(28.6273);
  const [newLocationLng, setNewLocationLng] = useState(77.3725);
  const [newPerimeter, setNewPerimeter] = useState(500);

  // Triage state
  const [triageThreat, setTriageThreat] = useState<EmergencyThreatLevel>("CRITICAL_LIFE_SAFETY");
  const [triagePerimeter, setTriagePerimeter] = useState(500);
  const [triageEvacuation, setTriageEvacuation] = useState(true);
  const [triageCommander, setTriageCommander] = useState("Commander V. K. Saxena (EOC)");
  const [triageNotes, setTriageNotes] = useState("");

  // Dispatch state
  const [selectedAgencies, setSelectedAgencies] = useState<Array<"POLICE_112" | "FIRE_101" | "AMBULANCE_108" | "NDRF_DISASTER" | "MUNICIPAL_RAPID">>([
    "FIRE_101",
    "POLICE_112",
    "AMBULANCE_108",
  ]);

  // SITREP quick input
  const [sitrepText, setSitrepText] = useState("");
  const [sitrepContainment, setSitrepContainment] = useState(50);

  // Post Incident Review state
  const [reviewRootCause, setReviewRootCause] = useState("");
  const [reviewLessons, setReviewLessons] = useState("1. Establish 500m upwind safety corridor immediately.\n2. Ensure dedicated radio frequency allocated to Hazmat team.\n3. Accelerate municipal valve isolation protocol.");
  const [reviewActions, setReviewActions] = useState("1. Install redundant gas telemetry sensors on NH-24 pipeline.\n2. Conduct joint multi-agency drill with Fire & Ambulance fleets quarterly.");
  const [reviewCommanderSignOff, setReviewCommanderSignOff] = useState("Director of Public Safety & Disaster Management");

  // Fetch Emergencies & Adapter Info
  const fetchEmergencies = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/emergency/cases");
      if (res.ok) {
        const data = await res.json();
        setEmergencyCases(data.cases || []);
        if (data.cases && data.cases.length > 0 && !selectedCaseId) {
          setSelectedCaseId(data.cases[0].id);
        }
      }
    } catch (err) {
      console.warn("Failed to fetch emergency cases", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAdapterStatus = async () => {
    try {
      const res = await fetch("/api/emergency/dispatch-adapter/status");
      if (res.ok) {
        const data = await res.json();
        setAdapterStatus(data.adapter);
      }
    } catch (err) {
      console.warn("Could not fetch adapter status", err);
    }
  };

  useEffect(() => {
    fetchEmergencies();
    fetchAdapterStatus();
    const interval = setInterval(fetchEmergencies, 8000);
    return () => clearInterval(interval);
  }, []);

  const activeCase = emergencyCases.find((c) => c.id === selectedCaseId) || emergencyCases[0];

  // Handler: 1-Tap Quick SOS Intake
  const handleCreateEmergency = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/emergency/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle || `Critical ${String(newEmergencyType || "EMERGENCY").replace(/_/g, " ")} Incident`,
          emergencyType: newEmergencyType,
          threatLevel: newThreatLevel,
          description: newDescription || `Emergency SOS reported at Sector 62 grid. Immediate dispatch authorized.`,
          location: { lat: newLocationLat, lng: newLocationLng, address: "Sector 62 Noida Main Corridor" },
          wardZone: "Ward 14 (Sector 62 Central)",
          hazardPerimeterMeters: Number(newPerimeter),
          evacuationRequired: newThreatLevel === "CRITICAL_LIFE_SAFETY",
          reporterName: currentUsername,
          reporterRole: "Operator",
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setShowCreateModal(false);
        await fetchEmergencies();
        setSelectedCaseId(data.case.id);
      }
    } catch (err) {
      alert("Failed to report emergency.");
    }
  };

  // Handler: Authorize Triage
  const handleTriageSubmit = async () => {
    if (!activeCase) return;
    try {
      const res = await fetch(`/api/emergency/${activeCase.id}/triage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          threatLevel: triageThreat,
          hazardPerimeterMeters: Number(triagePerimeter),
          evacuationRequired: triageEvacuation,
          incidentCommander: triageCommander,
          tacticalNotes: triageNotes || "Triage verified. Threat level validated against sensor feeds.",
          actorName: currentUsername,
          actorRole: currentUserRole,
        }),
      });

      if (res.ok) {
        setShowTriageModal(false);
        await fetchEmergencies();
      }
    } catch (err) {
      alert("Triage authorization failed.");
    }
  };

  // Handler: Trigger Dispatch via Adapter
  const handleDispatchSubmit = async () => {
    if (!activeCase) return;
    try {
      const res = await fetch(`/api/emergency/${activeCase.id}/dispatch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agencyTypes: selectedAgencies,
          actorName: currentUsername,
          actorRole: currentUserRole,
        }),
      });

      if (res.ok) {
        setShowDispatchModal(false);
        await fetchEmergencies();
      }
    } catch (err) {
      alert("Dispatch failed.");
    }
  };

  // Handler: Advance Lifecycle Stage
  const handleAdvanceStage = async (targetStatus: EmergencyCaseStatus, notes?: string, containment?: number) => {
    if (!activeCase) return;
    try {
      const res = await fetch(`/api/emergency/${activeCase.id}/transition`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetStatus,
          actorName: currentUsername,
          actorRole: currentUserRole,
          notes: notes || `Advanced emergency workflow to ${targetStatus}`,
          containmentPercentage: containment,
        }),
      });

      if (res.ok) {
        await fetchEmergencies();
      } else {
        const data = await res.json();
        alert(data.error || "Stage transition blocked.");
      }
    } catch (err) {
      alert("Stage transition failed.");
    }
  };

  // Handler: Send SITREP
  const handleSendSitrep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase || !sitrepText.trim()) return;
    try {
      const res = await fetch(`/api/emergency/${activeCase.id}/sitrep`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author: currentUsername,
          role: currentUserRole,
          situationReport: sitrepText,
          containmentPercentage: sitrepContainment,
        }),
      });

      if (res.ok) {
        setSitrepText("");
        await fetchEmergencies();
      }
    } catch (err) {
      alert("Failed to log SITREP.");
    }
  };

  // Handler: Submit Post-Incident Review
  const handleReviewSubmit = async () => {
    if (!activeCase) return;
    try {
      const res = await fetch(`/api/emergency/${activeCase.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reviewedBy: currentUsername,
          commanderSignOff: reviewCommanderSignOff,
          rootCauseAnalysis: reviewRootCause || "Equipment structural stress coupled with high thermal threshold.",
          lessonsLearned: reviewLessons.split("\n").filter(Boolean),
          preventiveActionItems: reviewActions.split("\n").filter(Boolean),
          agencyPerformanceRating: { FIRE_101: 5, AMBULANCE_108: 5, POLICE_112: 4, MUNICIPAL_RAPID: 5 },
        }),
      });

      if (res.ok) {
        setShowReviewModal(false);
        await fetchEmergencies();
      } else {
        const data = await res.json();
        alert(data.error || "Review submission failed.");
      }
    } catch (err) {
      alert("Post-incident review submission failed.");
    }
  };

  const currentStage = activeCase?.emergencyProfile?.emergencyStatus || "DETECTED";
  const currentStageIndex = EMERGENCY_STAGES.findIndex((s) => s.id === currentStage);

  return (
    <div className="w-full flex-1 flex flex-col gap-4 font-sans text-slate-100 select-none">
      {/* 1. TOP EMERGENCY COMMAND BAR / DEFCON 1 HUD */}
      <div className="bg-gradient-to-r from-rose-950/80 via-slate-950 to-slate-950 border-2 border-rose-500/40 rounded-2xl p-4 md:p-5 shadow-[0_0_40px_rgba(244,63,94,0.15)] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-rose-600/20 border border-rose-500/50 flex items-center justify-center text-rose-400 shadow-lg shadow-rose-500/20 animate-pulse">
            <Siren className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[9px] font-mono font-extrabold bg-rose-600 text-white tracking-widest uppercase">
                DEFCON 1 ACTIVE
              </span>
              <span className="text-[11px] font-mono text-zinc-400">
                LIFE-SAFETY TACTICAL COMMAND
              </span>
            </div>
            <h1 className="text-lg md:text-xl font-display font-extrabold text-white uppercase tracking-wide">
              Emergency Response Operations Center
            </h1>
          </div>
        </div>

        {/* Tactical Vitals & Quick SOS Trigger */}
        <div className="flex items-center gap-3 font-mono text-xs">
          <div className="hidden lg:flex items-center gap-3 bg-black/50 border border-white/10 px-3.5 py-2 rounded-xl">
            <div className="flex items-center gap-1.5 text-rose-400 font-bold">
              <Flame className="w-4 h-4" />
              <span>{emergencyCases.filter((c) => c.emergencyProfile?.emergencyStatus !== "RESOLVED" && c.emergencyProfile?.emergencyStatus !== "POST_INCIDENT_REVIEW").length} CRITICAL</span>
            </div>
            <span className="text-zinc-600">|</span>
            <div className="flex items-center gap-1.5 text-amber-400">
              <Truck className="w-4 h-4" />
              <span>{activeCase?.emergencyProfile?.assignedUnits?.length || 0} CREWS EN ROUTE</span>
            </div>
            <span className="text-zinc-600">|</span>
            <div className="flex items-center gap-1.5 text-cyan-400">
              <Radio className="w-4 h-4" />
              <span>TAC-CH-04</span>
            </div>
          </div>

          {/* Quick SOS Trigger Button */}
          <button
            onClick={() => {
              setNewTitle("");
              setNewDescription("");
              setShowCreateModal(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs tracking-wider flex items-center gap-2 cursor-pointer shadow-lg shadow-rose-600/30 transition-transform active:scale-95 uppercase"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>New Emergency SOS</span>
          </button>
        </div>
      </div>

      {/* 2. ADAPTER STATUS & INTEGRATION ATTRIBUTION BANNER */}
      <div className="bg-slate-900/60 border border-white/10 rounded-xl px-4 py-2 text-xs font-mono flex flex-wrap items-center justify-between gap-3 text-zinc-300">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span className="text-zinc-400">DISPATCH ADAPTER MODE:</span>
          <span className="text-emerald-400 font-bold">
            {adapterStatus?.mode || "ADAPTER_SIMULATION_READY"} (OASIS CAP v1.2 Payload Engine)
          </span>
          <span className="text-zinc-500 text-[10px] hidden md:inline">
            // Non-live payloads generated with cryptographic audit hashes
          </span>
        </div>

        {activeCase?.emergencyProfile?.dispatchManifest && (
          <button
            onClick={() => setShowCapXmlModal(true)}
            className="text-cyan-400 hover:text-cyan-300 underline text-[11px] flex items-center gap-1 cursor-pointer"
          >
            <Code className="w-3.5 h-3.5" />
            <span>Inspect CAP-1.2 XML Payload</span>
          </button>
        )}
      </div>

      {/* 3. 8-STAGE EMERGENCY LIFECYCLE STEPPER */}
      {activeCase && (
        <div className="bg-slate-950/90 border border-white/10 rounded-2xl p-4 md:p-5 shadow-xl space-y-3 font-mono">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="text-zinc-500 uppercase font-bold">Operational Lifecycle:</span>
              <span className="text-white font-extrabold text-sm">{activeCase.title}</span>
            </div>
            <span className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold bg-rose-500/20 text-rose-300 border border-rose-500/40 uppercase">
              ACTIVE STAGE: {currentStage}
            </span>
          </div>

          {/* Stepper Track */}
          <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
            {EMERGENCY_STAGES.map((st, idx) => {
              const isPast = idx < currentStageIndex;
              const isCurrent = idx === currentStageIndex;
              return (
                <div
                  key={st.id}
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    isCurrent
                      ? "bg-rose-600/30 border-rose-500 text-white shadow-lg shadow-rose-600/20 scale-[1.02]"
                      : isPast
                      ? "bg-emerald-600/10 border-emerald-500/40 text-emerald-300"
                      : "bg-white/5 border-white/5 text-zinc-600 opacity-60"
                  }`}
                >
                  <div className="text-[10px] font-bold text-zinc-400 flex items-center justify-center gap-1">
                    <span>0{st.step}</span>
                    {isPast && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                    {isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />}
                  </div>
                  <div className="text-[11px] font-extrabold mt-1 uppercase truncate">{st.label}</div>
                </div>
              );
            })}
          </div>

          {/* Contextual Rapid Action Bar Based on Stage */}
          <div className="border-t border-white/10 pt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-zinc-400 text-[11px]">
              {currentStage === "DETECTED" && "Incident detected. Rapid triage required to define hazard perimeter & authorized commander."}
              {currentStage === "TRIAGED" && "Triage complete. Authorize multi-agency dispatch via OASIS CAP v1.2 Adapter."}
              {currentStage === "DISPATCHED" && "Dispatch manifest broadcast. Response units are currently en route."}
              {currentStage === "RESPONDING" && "Squads are en-route. Record physical arrival once first unit enters scene."}
              {currentStage === "ON_SCENE" && "Incident Commander on scene. Establish containment cordon and isolate utilities."}
              {currentStage === "CONTAINED" && "Perimeter secured. Finalize structural mitigation and confirm all-clear."}
              {currentStage === "RESOLVED" && "Emergency resolved. Conduct mandatory Post-Incident Review & response latency debriefing."}
              {currentStage === "POST_INCIDENT_REVIEW" && "Post-Incident Review completed and archived. After-action report signed off."}
            </div>

            <div className="flex items-center gap-2">
              {currentStage === "DETECTED" && (
                <button
                  onClick={() => setShowTriageModal(true)}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold uppercase flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/20"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Authorize Triage</span>
                </button>
              )}

              {currentStage === "TRIAGED" && (
                <button
                  onClick={() => setShowDispatchModal(true)}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold uppercase flex items-center gap-1.5 cursor-pointer shadow-lg shadow-rose-600/20"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Trigger Multi-Agency Dispatch</span>
                </button>
              )}

              {currentStage === "DISPATCHED" && (
                <button
                  onClick={() => handleAdvanceStage("RESPONDING", "Squads acknowledged and responding en-route")}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>Confirm Responding</span>
                </button>
              )}

              {currentStage === "RESPONDING" && (
                <button
                  onClick={() => handleAdvanceStage("ON_SCENE", "First responder unit arrived and established on-scene command")}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Record On-Scene Arrival</span>
                </button>
              )}

              {currentStage === "ON_SCENE" && (
                <button
                  onClick={() => setShowContainmentModal(true)}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold uppercase flex items-center gap-1.5 cursor-pointer shadow-lg shadow-indigo-600/20"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Establish Containment</span>
                </button>
              )}

              {currentStage === "CONTAINED" && (
                <button
                  onClick={() => handleAdvanceStage("RESOLVED", "All secondary hazards eliminated. 100% all-clear declared.", 100)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold uppercase flex items-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-600/20"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Declare All-Clear (Resolved)</span>
                </button>
              )}

              {currentStage === "RESOLVED" && (
                <button
                  onClick={() => setShowReviewModal(true)}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-extrabold uppercase flex items-center gap-1.5 cursor-pointer shadow-lg shadow-purple-600/20"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>Conduct Post-Incident Review</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. WORKSPACE COCKPIT (3-Column Layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column: Emergency Queue & Selection (4 cols) */}
        <div className="lg:col-span-4 bg-slate-950/80 border border-white/10 rounded-2xl p-4 flex flex-col gap-3 font-mono">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <span className="text-xs text-zinc-400 font-bold uppercase">Active Emergency Queue</span>
            <span className="px-2 py-0.5 rounded text-[10px] bg-rose-600/30 text-rose-300 font-extrabold">
              {emergencyCases.length} Cases
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 max-h-[640px] pr-1">
            {emergencyCases.length === 0 ? (
              <div className="text-center py-12 text-zinc-500 text-xs">
                No active emergency cases. System is running under normal civic conditions.
              </div>
            ) : (
              emergencyCases.map((c) => {
                const isSelected = c.id === selectedCaseId;
                const status = c.emergencyProfile?.emergencyStatus || "DETECTED";
                const threat = c.emergencyProfile?.threatLevel || "CRITICAL_LIFE_SAFETY";
                return (
                  <div
                    key={c.id}
                    onClick={() => setSelectedCaseId(c.id)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-2 ${
                      isSelected
                        ? "bg-rose-950/40 border-rose-500 shadow-lg shadow-rose-950/40"
                        : "bg-white/5 border-white/5 hover:bg-white/10"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-zinc-400 font-extrabold">{c.id}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                          status === "DETECTED"
                            ? "bg-rose-600 text-white animate-pulse"
                            : status === "RESOLVED" || status === "POST_INCIDENT_REVIEW"
                            ? "bg-emerald-600/30 text-emerald-300"
                            : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        {status}
                      </span>
                    </div>

                    <h4 className="text-xs font-sans font-bold text-white leading-snug line-clamp-1">
                      {c.title}
                    </h4>

                    <div className="flex items-center justify-between text-[10px] text-zinc-400 pt-1 border-t border-white/5">
                      <span>{c.emergencyProfile?.emergencyType || "EMERGENCY"}</span>
                      <span className="text-rose-400 font-bold">{String(threat || "ELEVATED").replace(/_/g, " ")}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Middle Column: Tactical Command, Location Intelligence & SITREP (5 cols) */}
        {activeCase ? (
          <div className="lg:col-span-5 flex flex-col gap-4 font-mono">
            {/* Location Intelligence & Hazard Perimeter Card */}
            <div className="bg-slate-950/80 border border-white/10 rounded-2xl p-4 md:p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-cyan-400">
                  <Crosshair className="w-4 h-4" />
                  <span>LOCATION INTELLIGENCE & EVACUATION PERIMETER</span>
                </div>
                {onNavigateToMap && (
                  <button
                    onClick={() => onNavigateToMap(activeCase.location)}
                    className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 cursor-pointer"
                  >
                    <span>View on Map</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-white/5 p-2.5 rounded-xl">
                  <div className="text-zinc-500 text-[9px] uppercase">GPS Coordinates</div>
                  <div className="text-white font-bold">{activeCase.location.lat.toFixed(4)}, {activeCase.location.lng.toFixed(4)}</div>
                </div>
                <div className="bg-white/5 p-2.5 rounded-xl">
                  <div className="text-zinc-500 text-[9px] uppercase">Hazard Perimeter</div>
                  <div className="text-rose-400 font-bold">{activeCase.emergencyProfile?.hazardPerimeterMeters || 400}m Radius</div>
                </div>
                <div className="bg-white/5 p-2.5 rounded-xl">
                  <div className="text-zinc-500 text-[9px] uppercase">Evacuation Mandate</div>
                  <div className="text-amber-400 font-bold">{activeCase.emergencyProfile?.evacuationRequired ? "MANDATORY" : "SHELTER IN PLACE"}</div>
                </div>
                <div className="bg-white/5 p-2.5 rounded-xl">
                  <div className="text-zinc-500 text-[9px] uppercase">Est. Affected Population</div>
                  <div className="text-white font-bold">{activeCase.emergencyProfile?.estimatedAffectedPopulation || 250} Persons</div>
                </div>
              </div>

              {/* Nearest Critical Facilities */}
              <div className="bg-black/40 border border-white/5 p-3 rounded-xl space-y-2 text-[11px]">
                <div className="text-zinc-400 font-bold text-[10px] uppercase">Nearest Medical & Public Safety Hubs:</div>
                <div className="flex items-center justify-between text-zinc-300">
                  <span>🏥 Fortis Hospital Trauma Center</span>
                  <span className="text-emerald-400 font-bold">1.2 km (8 Free Beds)</span>
                </div>
                <div className="flex items-center justify-between text-zinc-300">
                  <span>🚒 Sector 62 Fire Station HQ</span>
                  <span className="text-emerald-400 font-bold">0.8 km (5 Tenders Ready)</span>
                </div>
              </div>
            </div>

            {/* SITREP Feed (Situation Reports Timeline) */}
            <div className="bg-slate-950/80 border border-white/10 rounded-2xl p-4 md:p-5 space-y-3 flex-1">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5 text-xs">
                <div className="flex items-center gap-2 font-bold text-white">
                  <Activity className="w-4 h-4 text-rose-400" />
                  <span>LIVE SITUATION REPORTS (SITREP)</span>
                </div>
                <span className="text-[10px] text-zinc-500">
                  Containment: <strong className="text-emerald-400">{activeCase.emergencyProfile?.sitrepFeed[activeCase.emergencyProfile.sitrepFeed.length - 1]?.containmentPercentage || 0}%</strong>
                </span>
              </div>

              {/* Scrollable SITREP Feed */}
              <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1 text-xs">
                {activeCase.emergencyProfile?.sitrepFeed.map((s) => (
                  <div key={s.id} className="p-2.5 rounded-xl bg-white/5 border border-white/5 space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-zinc-500">
                      <span className="text-cyan-400 font-bold">{s.author} ({s.role})</span>
                      <span>{new Date(s.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <p className="font-sans text-zinc-200 text-xs leading-relaxed">{s.situationReport}</p>
                  </div>
                ))}
              </div>

              {/* 1-Tap Quick SITREP Input */}
              <form onSubmit={handleSendSitrep} className="pt-2 border-t border-white/10 space-y-2">
                <div className="flex items-center gap-2 overflow-x-auto pb-1 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setSitrepText("500m safety cordon established. Traffic diverted away from affected sector.")}
                    className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 shrink-0 cursor-pointer"
                  >
                    + Perimeter Cordon
                  </button>
                  <button
                    type="button"
                    onClick={() => setSitrepText("Utility valves & electrical substation breakers isolated.")}
                    className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 shrink-0 cursor-pointer"
                  >
                    + Utilities Isolated
                  </button>
                  <button
                    type="button"
                    onClick={() => setSitrepText("Evacuation of adjacent commercial blocks 100% complete. Zero casualties.")}
                    className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 shrink-0 cursor-pointer"
                  >
                    + Evacuation Complete
                  </button>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={sitrepText}
                    onChange={(e) => setSitrepText(e.target.value)}
                    placeholder="Log tactical SITREP update..."
                    className="flex-1 bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-rose-500/50"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-5 bg-slate-950/80 rounded-2xl border border-white/10 p-12 text-center text-zinc-500 text-xs">
            Select an emergency from the queue to view tactical intelligence.
          </div>
        )}

        {/* Right Column: Radio Coordination & Assigned Squads (3 cols) */}
        {activeCase && (
          <div className="lg:col-span-3 flex flex-col gap-4 font-mono">
            {/* Coordination Radio Channel */}
            <div className="bg-slate-950/80 border border-white/10 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-white/10 pb-2 text-xs">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <Radio className="w-4 h-4 text-cyan-400" />
                  <span>TACTICAL COMMS</span>
                </span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              </div>
              <div className="bg-black/50 p-2.5 rounded-xl border border-white/5 text-[11px] space-y-1">
                <div className="text-zinc-500 text-[9px]">RADIO CHANNEL</div>
                <div className="text-cyan-400 font-bold">{activeCase.emergencyProfile?.coordinationRadioChannel}</div>
              </div>
              <div className="bg-black/50 p-2.5 rounded-xl border border-white/5 text-[11px] space-y-1">
                <div className="text-zinc-500 text-[9px]">INCIDENT COMMANDER</div>
                <div className="text-white font-bold">{activeCase.emergencyProfile?.incidentCommander || "Duty Commander (EOC)"}</div>
              </div>
            </div>

            {/* Dispatched Units Telemetry */}
            <div className="bg-slate-950/80 border border-white/10 rounded-2xl p-4 space-y-3 flex-1">
              <div className="flex items-center justify-between border-b border-white/10 pb-2 text-xs">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-amber-400" />
                  <span>ASSIGNED UNITS ({activeCase.emergencyProfile?.assignedUnits?.length || 0})</span>
                </span>
              </div>

              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 text-xs">
                {activeCase.emergencyProfile?.assignedUnits && activeCase.emergencyProfile.assignedUnits.length > 0 ? (
                  activeCase.emergencyProfile.assignedUnits.map((u) => (
                    <div key={u.id} className="p-2.5 rounded-xl bg-white/5 border border-white/5 space-y-1">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-white font-bold truncate">{u.unitCallsign}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${u.status === "ON_SCENE" ? "bg-emerald-600 text-white" : "bg-amber-500 text-black"}`}>
                          {u.status}
                        </span>
                      </div>
                      <div className="text-[10px] text-zinc-400">{u.commander} • {u.contactNumber}</div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 text-zinc-500 text-[11px]">
                    No responder units dispatched yet. Awaiting dispatch authorization.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: 1-TAP QUICK SOS INTAKE */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-950 border-2 border-rose-500/50 rounded-2xl max-w-lg w-full p-5 md:p-6 shadow-2xl space-y-4 font-mono text-xs animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
                <Siren className="w-5 h-5" />
                <span>RAPID EMERGENCY SOS INTAKE</span>
              </div>
              <button onClick={() => setShowCreateModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateEmergency} className="space-y-3.5">
              <div>
                <label className="text-zinc-400 block mb-1 uppercase font-bold text-[10px]">Emergency Category</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: "FIRE", label: "🔥 Fire Hazard" },
                    { id: "GAS_LEAK", label: "⚠️ Gas Pipeline Leak" },
                    { id: "MAJOR_ACCIDENT", label: "💥 Major Highway Crash" },
                    { id: "FLOODING", label: "🌊 Flood / Drain Breach" },
                    { id: "BUILDING_COLLAPSE", label: "🏗️ Structural Collapse" },
                    { id: "MASSIVE_INFRASTRUCTURE_FAILURE", label: "⚡ 33kV Grid Failure" },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setNewEmergencyType(cat.id as any)}
                      className={`p-2 rounded-xl border text-left font-bold transition cursor-pointer ${
                        newEmergencyType === cat.id
                          ? "bg-rose-600/30 border-rose-500 text-white"
                          : "bg-white/5 border-white/5 text-zinc-400 hover:text-white"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1 uppercase font-bold text-[10px]">Threat Level</label>
                <select
                  value={newThreatLevel}
                  onChange={(e) => setNewThreatLevel(e.target.value as any)}
                  className="w-full bg-slate-900 border border-white/15 text-white px-3 py-2 rounded-xl outline-none font-sans"
                >
                  <option value="CRITICAL_LIFE_SAFETY">CRITICAL_LIFE_SAFETY (Immediate Evacuation)</option>
                  <option value="HIGH_ENVIRONMENTAL">HIGH_ENVIRONMENTAL (Hazardous Material / Pollution)</option>
                  <option value="MASS_DISRUPTION">MASS_DISRUPTION (Major Arterial Gridlock)</option>
                </select>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1 uppercase font-bold text-[10px]">Emergency Title</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. 400mm Feeder Line Rupture & Chemical Odor"
                  className="w-full bg-slate-900 border border-white/15 text-white px-3 py-2 rounded-xl outline-none font-sans"
                />
              </div>

              <div>
                <label className="text-zinc-400 block mb-1 uppercase font-bold text-[10px]">Description & Immediate Observations</label>
                <textarea
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  rows={2}
                  placeholder="Describe active hazard conditions and immediate safety risks..."
                  className="w-full bg-slate-900 border border-white/15 text-white px-3 py-2 rounded-xl outline-none font-sans"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-zinc-400 block mb-1 uppercase font-bold text-[10px]">Hazard Perimeter</label>
                  <select
                    value={newPerimeter}
                    onChange={(e) => setNewPerimeter(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-white/15 text-white px-3 py-2 rounded-xl outline-none"
                  >
                    <option value={300}>300 Meters</option>
                    <option value={500}>500 Meters (Recommended)</option>
                    <option value={1000}>1000 Meters (Severe Gas/Explosion)</option>
                  </select>
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1 uppercase font-bold text-[10px]">Sector Zone</label>
                  <input
                    type="text"
                    disabled
                    value="Sector 62 (Noida Central Grid)"
                    className="w-full bg-black/40 border border-white/10 text-zinc-400 px-3 py-2 rounded-xl outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-extrabold rounded-xl cursor-pointer uppercase shadow-lg shadow-rose-600/30"
                >
                  Trigger Emergency
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: AUTHORIZE TRIAGE */}
      {showTriageModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-950 border-2 border-amber-500/50 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4 font-mono text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="font-bold text-amber-400 text-sm flex items-center gap-1.5">
                <Sliders className="w-4 h-4" />
                <span>STAGE 2: AUTHORIZE TRIAGE</span>
              </span>
              <button onClick={() => setShowTriageModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-zinc-400 block mb-1 font-bold text-[10px] uppercase">Incident Commander</label>
                <input
                  type="text"
                  value={triageCommander}
                  onChange={(e) => setTriageCommander(e.target.value)}
                  className="w-full bg-slate-900 border border-white/15 text-white px-3 py-2 rounded-xl outline-none"
                />
              </div>

              <div>
                <label className="text-zinc-400 block mb-1 font-bold text-[10px] uppercase">Hazard Safety Cordon</label>
                <select
                  value={triagePerimeter}
                  onChange={(e) => setTriagePerimeter(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-white/15 text-white px-3 py-2 rounded-xl outline-none"
                >
                  <option value={300}>300 Meters Cordon</option>
                  <option value={500}>500 Meters Cordon</option>
                  <option value={800}>800 Meters Cordon</option>
                </select>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1 font-bold text-[10px] uppercase">Triage Justification Notes</label>
                <textarea
                  value={triageNotes}
                  onChange={(e) => setTriageNotes(e.target.value)}
                  rows={2}
                  placeholder="Verify threat, prioritize life safety, confirm containment strategy..."
                  className="w-full bg-slate-900 border border-white/15 text-white px-3 py-2 rounded-xl outline-none font-sans"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button onClick={() => setShowTriageModal(false)} className="px-4 py-2 bg-white/10 text-white rounded-xl">
                Cancel
              </button>
              <button
                onClick={handleTriageSubmit}
                className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-black font-extrabold rounded-xl uppercase"
              >
                Confirm Triage
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: TRIGGER MULTI-AGENCY DISPATCH (ADAPTER) */}
      {showDispatchModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-950 border-2 border-rose-500/50 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4 font-mono text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="font-bold text-rose-400 text-sm flex items-center gap-1.5">
                <Send className="w-4 h-4" />
                <span>STAGE 3: MULTI-AGENCY DISPATCH</span>
              </span>
              <button onClick={() => setShowDispatchModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-black/50 border border-white/10 space-y-1 text-[11px]">
              <div className="text-zinc-400">DISPATCH ADAPTER PROTOCOL:</div>
              <div className="text-emerald-400 font-bold">OASIS Common Alerting Protocol (CAP-1.2)</div>
              <div className="text-zinc-500 text-[10px]">
                Payloads automatically routed with cryptographic audit verification receipt.
              </div>
            </div>

            <div>
              <label className="text-zinc-400 block mb-1.5 font-bold text-[10px] uppercase">Select Emergency Fleets</label>
              <div className="space-y-1.5">
                {[
                  { id: "FIRE_101", label: "🚒 UP Fire Service CAD (101)", desc: "High-Pressure Foam Tender + Ladder" },
                  { id: "POLICE_112", label: "🚓 Dial 112 ERSS Police", desc: "Perimeter Cordon & Traffic Diversion" },
                  { id: "AMBULANCE_108", label: "🚑 108 Emergency Medical Services", desc: "Advanced Life Support (ALS) Unit" },
                  { id: "NDRF_DISASTER", label: "🛡️ NDRF 8th Battalion", desc: "Heavy Collapse & Hazmat Search" },
                  { id: "MUNICIPAL_RAPID", label: "⚙️ Noida Authority Rapid Works", desc: "Heavy Valve / Pump Gang" },
                ].map((agency) => {
                  const isChecked = selectedAgencies.includes(agency.id as any);
                  return (
                    <label
                      key={agency.id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 hover:bg-white/10 cursor-pointer border border-white/5"
                    >
                      <div>
                        <div className="text-white font-bold">{agency.label}</div>
                        <div className="text-[10px] text-zinc-500">{agency.desc}</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedAgencies([...selectedAgencies, agency.id as any]);
                          } else {
                            setSelectedAgencies(selectedAgencies.filter((a) => a !== agency.id));
                          }
                        }}
                        className="accent-rose-500 w-4 h-4"
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button onClick={() => setShowDispatchModal(false)} className="px-4 py-2 bg-white/10 text-white rounded-xl">
                Cancel
              </button>
              <button
                onClick={handleDispatchSubmit}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-extrabold rounded-xl uppercase shadow-lg shadow-rose-600/30"
              >
                Broadcast CAP-1.2 Dispatch
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: ESTABLISH CONTAINMENT */}
      {showContainmentModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-950 border-2 border-indigo-500/50 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4 font-mono text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="font-bold text-indigo-400 text-sm flex items-center gap-1.5">
                <Shield className="w-4 h-4" />
                <span>STAGE 6: VERIFY CONTAINMENT</span>
              </span>
              <button onClick={() => setShowContainmentModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-zinc-400 block mb-1 font-bold text-[10px] uppercase">Containment Rating (%)</label>
                <input
                  type="range"
                  min={50}
                  max={100}
                  value={sitrepContainment}
                  onChange={(e) => setSitrepContainment(Number(e.target.value))}
                  className="w-full accent-indigo-500"
                />
                <div className="text-right text-indigo-400 font-bold">{sitrepContainment}% Contained</div>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1 font-bold text-[10px] uppercase">Perimeter Verification Notes</label>
                <textarea
                  value={sitrepText}
                  onChange={(e) => setSitrepText(e.target.value)}
                  rows={3}
                  placeholder="Confirm fire knocked down, gas plume neutralized, or flow stopped..."
                  className="w-full bg-slate-900 border border-white/15 text-white px-3 py-2 rounded-xl outline-none font-sans"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button onClick={() => setShowContainmentModal(false)} className="px-4 py-2 bg-white/10 text-white rounded-xl">
                Cancel
              </button>
              <button
                onClick={() => {
                  handleAdvanceStage("CONTAINED", sitrepText || "Containment perimeter confirmed. Flammable hazard isolated.", sitrepContainment);
                  setShowContainmentModal(false);
                }}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold rounded-xl uppercase"
              >
                Confirm Containment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: POST-INCIDENT REVIEW & DEBRIEFING */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-950 border-2 border-purple-500/50 rounded-2xl max-w-lg w-full p-5 md:p-6 shadow-2xl space-y-4 font-mono text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="font-bold text-purple-400 text-sm flex items-center gap-1.5">
                <Award className="w-5 h-5" />
                <span>STAGE 8: POST-INCIDENT REVIEW (AFTER-ACTION DEBRIEF)</span>
              </span>
              <button onClick={() => setShowReviewModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-zinc-400 block mb-1 font-bold text-[10px] uppercase">Root Cause Analysis</label>
                <textarea
                  value={reviewRootCause}
                  onChange={(e) => setReviewRootCause(e.target.value)}
                  rows={2}
                  placeholder="Root technical cause (e.g. pressure surge, insulation breakdown, vehicular impact)..."
                  className="w-full bg-slate-900 border border-white/15 text-white px-3 py-2 rounded-xl outline-none font-sans"
                />
              </div>

              <div>
                <label className="text-zinc-400 block mb-1 font-bold text-[10px] uppercase">Lessons Learned</label>
                <textarea
                  value={reviewLessons}
                  onChange={(e) => setReviewLessons(e.target.value)}
                  rows={3}
                  className="w-full bg-slate-900 border border-white/15 text-white px-3 py-2 rounded-xl outline-none font-sans"
                />
              </div>

              <div>
                <label className="text-zinc-400 block mb-1 font-bold text-[10px] uppercase">Preventive Action Items</label>
                <textarea
                  value={reviewActions}
                  onChange={(e) => setReviewActions(e.target.value)}
                  rows={2}
                  className="w-full bg-slate-900 border border-white/15 text-white px-3 py-2 rounded-xl outline-none font-sans"
                />
              </div>

              <div>
                <label className="text-zinc-400 block mb-1 font-bold text-[10px] uppercase">Incident Commander Sign-Off</label>
                <input
                  type="text"
                  value={reviewCommanderSignOff}
                  onChange={(e) => setReviewCommanderSignOff(e.target.value)}
                  className="w-full bg-slate-900 border border-white/15 text-white px-3 py-2 rounded-xl outline-none"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button onClick={() => setShowReviewModal(false)} className="px-4 py-2 bg-white/10 text-white rounded-xl">
                Cancel
              </button>
              <button
                onClick={handleReviewSubmit}
                className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white font-extrabold rounded-xl uppercase shadow-lg shadow-purple-600/30"
              >
                Sign Off & Archive Review
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: INSPECT OASIS CAP-1.2 XML PAYLOAD */}
      {showCapXmlModal && activeCase?.emergencyProfile?.dispatchManifest && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-950 border border-cyan-500/50 rounded-2xl max-w-2xl w-full p-5 space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="font-bold text-cyan-400">OASIS COMMON ALERTING PROTOCOL (CAP v1.2) MANIFEST</span>
              <button onClick={() => setShowCapXmlModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-[10px] text-zinc-400 flex items-center justify-between">
              <span>Transmission ID: {activeCase.emergencyProfile.dispatchManifest.transmissionId}</span>
              <span className="text-emerald-400 font-bold">{activeCase.emergencyProfile.dispatchManifest.acknowledgmentReceiptHash}</span>
            </div>
            <pre className="p-3 rounded-xl bg-black border border-white/10 text-emerald-300 font-mono text-[10px] overflow-x-auto max-h-[360px] select-text">
              {activeCase.emergencyProfile.dispatchManifest.capXmlPayload}
            </pre>
            <div className="text-right">
              <button
                onClick={() => setShowCapXmlModal(false)}
                className="px-4 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
