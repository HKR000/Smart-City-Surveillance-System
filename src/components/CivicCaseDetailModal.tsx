import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  CivicCase,
  CivicCaseStatus,
  CivicAuditEvent,
  CivicEvidence
} from "../types";
import {
  X,
  Clock,
  MapPin,
  Building2,
  User,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  FileText,
  Camera,
  Sparkles,
  Check,
  Copy,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
  Navigation,
  MessageSquare,
  Maximize2,
  AlertOctagon,
  Shield,
  ChevronRight,
  Wrench,
  HardHat,
  Layers,
  Send,
  Truck,
  ExternalLink
} from "lucide-react";

interface CivicCaseDetailModalProps {
  civicCase: CivicCase;
  onClose: () => void;
  onRefresh: () => void;
  currentUserRole?: string;
  currentUsername?: string;
  onNavigateToMap?: (loc: { lat: number; lng: number }) => void;
}

// 6 Human Story Milestones
interface TimelineStep {
  id: string;
  label: string;
  sublabel: string;
  isCompleted: boolean;
  isActive: boolean;
  timestamp?: string;
}

export default function CivicCaseDetailModal({
  civicCase,
  onClose,
  onRefresh,
  currentUserRole = "citizen",
  currentUsername = "user",
  onNavigateToMap,
}: CivicCaseDetailModalProps) {
  const normalizedRole = (currentUserRole || "").toLowerCase();
  const isCitizen = normalizedRole === "citizen";
  const isFieldWorker = normalizedRole.includes("field");
  const isAuthority = normalizedRole === "admin" || normalizedRole.includes("operator") || normalizedRole.includes("supervisor");

  // Local state for actions
  const [copiedId, setCopiedId] = useState(false);
  const [activeEvidenceLightbox, setActiveEvidenceLightbox] = useState<string | null>(null);
  const [relatedCases, setRelatedCases] = useState<CivicCase[]>([]);
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);

  // Field Worker Action States
  const [proofPhotoInput, setProofPhotoInput] = useState<string | null>(null);
  const [fieldNotes, setFieldNotes] = useState("");

  // Citizen Verification States
  const [verifyRating, setVerifyRating] = useState(5);
  const [verifyFeedback, setVerifyFeedback] = useState("");
  const [verifyDone, setVerifyDone] = useState(false);

  // Authority Admin States
  const [adminNotes, setAdminNotes] = useState("");
  const [showAuditDrawer, setShowAuditDrawer] = useState(false);
  const [departments, setDepartments] = useState<string[]>([]);
  const [fieldWorkers, setFieldWorkers] = useState<any[]>([]);
  const [selectedDept, setSelectedDept] = useState<string>(civicCase.department || "Noida Jal Board");
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>("");
  const [dispatchInstructions, setDispatchInstructions] = useState<string>("");
  const [dispatchSuccessMsg, setDispatchSuccessMsg] = useState<string>("");

  // Fetch departments and field workers for dispatch routing
  useEffect(() => {
    fetch("/api/auth/departments")
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) setDepartments(data);
      })
      .catch(() => { });

    fetch("/api/auth/field-workers")
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setFieldWorkers(data);
          const match = data.find((w: any) => w.department === civicCase.department);
          if (match) setSelectedWorkerId(match.id || match.username);
          else if (data[0]) setSelectedWorkerId(data[0].id || data[0].username);
        }
      })
      .catch(() => { });
  }, [civicCase.department]);

  // Fetch related neighborhood cases in Sector 62
  useEffect(() => {
    fetch("/api/cases?limit=6")
      .then(res => res.json())
      .then(data => {
        const list = Array.isArray(data) ? data : data.cases || [];
        const filtered = list.filter((c: CivicCase) => c.id !== civicCase.id).slice(0, 3);
        setRelatedCases(filtered);
      })
      .catch(err => console.warn("Failed to load related cases:", err));
  }, [civicCase.id]);

  // Copy Case ID helper
  const handleCopyId = () => {
    navigator.clipboard.writeText(civicCase.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  // 1. Calculate Human Milestone Progress (1 to 6)
  const status = civicCase.status;
  const getStepState = (): TimelineStep[] => {
    const isStep1Done = true; // Reported is always completed
    const isStep2Done = status !== "REPORTED" && status !== "RECEIVED";
    const isStep3Done = isStep2Done && status !== "VALIDATING" && status !== "VALIDATED" && status !== "TRIAGED";
    const isStep4Done = isStep3Done && status !== "ASSIGNED" && status !== "ACKNOWLEDGED";
    const isStep5Done = status === "RESOLVED" || status === "AWAITING_VERIFICATION" || status === "VERIFIED" || status === "CLOSED";
    const isStep6Done = status === "VERIFIED" || status === "CLOSED";

    return [
      {
        id: "reported",
        label: "1. Reported",
        sublabel: "Filing logged with geotag",
        isCompleted: isStep1Done,
        isActive: status === "REPORTED" || status === "RECEIVED",
        timestamp: civicCase.createdAt ? new Date(civicCase.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "Initial"
      },
      {
        id: "reviewed",
        label: "2. Reviewed",
        sublabel: "Triage & duplicate check",
        isCompleted: isStep2Done,
        isActive: status === "VALIDATING" || status === "VALIDATED" || status === "TRIAGED",
      },
      {
        id: "assigned",
        label: "3. Dispatched",
        sublabel: civicCase.assignedTeam ? `${civicCase.assignedTeam} (En Route)` : (civicCase.department || "Agency queue"),
        isCompleted: isStep3Done,
        isActive: status === "ASSIGNED" || status === "DISPATCHED" || status === "ACKNOWLEDGED",
      },
      {
        id: "work_started",
        label: "4. Work Started",
        sublabel: "Crew active on site",
        isCompleted: isStep4Done,
        isActive: status === "IN_PROGRESS",
      },
      {
        id: "resolved",
        label: "5. Resolved",
        sublabel: "Proof photo uploaded",
        isCompleted: isStep5Done,
        isActive: status === "RESOLVED" || status === "AWAITING_VERIFICATION",
      },
      {
        id: "verified",
        label: "6. Verified",
        sublabel: "Citizen sign-off & closed",
        isCompleted: isStep6Done,
        isActive: status === "VERIFIED" || status === "CLOSED",
      },
    ];
  };

  const steps = getStepState();

  // Determine "WHAT HAPPENS NEXT" Narrative
  const getWhatHappensNext = () => {
    switch (status) {
      case "REPORTED":
      case "RECEIVED":
        return {
          title: "Intake Triage & Agency Routing",
          desc: `The municipal control room validates the defect coordinates and routes the work order directly to ${civicCase.department}.`,
          eta: "Within 1 hour"
        };
      case "DISPATCHED":
        return {
          title: "Field Squad Dispatched & Live Tracking",
          desc: `${civicCase.assignedTeam || "Field Response Crew"} has been mobilized and dispatched by Command Authority. Responder ${civicCase.assignedAuthority || "Field Crew"} is en route to site.`,
          eta: "Crew en route to site"
        };
      case "VALIDATING":
      case "VALIDATED":
      case "TRIAGED":
      case "ASSIGNED":
        return {
          title: "Field Crew Dispatch & Mobilization",
          desc: `${civicCase.assignedTeam || "Field Repair Gang"} is assigned with required tooling. Crew will mobilize to ${civicCase.location?.address || "site"}.`,
          eta: "Inspection underway shortly"
        };
      case "IN_PROGRESS":
        return {
          title: "Field Repair Completion & Evidence Upload",
          desc: "Repair crew completes physical remediation on street and must upload mandatory geo-tagged 'After-Repair' photo proof before status can advance.",
          eta: `Target completion within SLA deadline (${civicCase.sla?.targetResolutionHours || 24}h)`
        };
      case "RESOLVED":
      case "AWAITING_VERIFICATION":
        return {
          title: "Citizen Verification & Quality Inspection",
          desc: "The citizen inspects the contractor's repair photo. If satisfied, citizen approves final closure. If incomplete, citizen disputes it for supervisor escalation.",
          eta: "Awaiting your sign-off"
        };
      case "VERIFIED":
      case "CLOSED":
        return {
          title: "Archived in Municipal Audit Ledger",
          desc: "Work completed, verified by citizen, and permanently recorded in official Noida civic archives with SLA compliance recorded.",
          eta: "Case Closed"
        };
      default:
        return {
          title: "Operational Investigation",
          desc: "Supervisor reviewing operational parameters.",
          eta: "Standard SLA"
        };
    }
  };

  const nextStep = getWhatHappensNext();

  // Citizen Verification Action
  const handleVerify = async (satisfied: boolean) => {
    setIsSubmittingAction(true);
    try {
      const res = await fetch(`/api/cases/${civicCase.id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          satisfied,
          rating: verifyRating,
          feedback: verifyFeedback || (satisfied ? "Citizen approved resolution." : "Citizen disputed repair quality."),
          verifiedBy: currentUsername || "Citizen"
        })
      });
      if (res.ok) {
        setVerifyDone(true);
        onRefresh();
      }
    } catch (e) {
      console.error("Verification failed:", e);
    } finally {
      setIsSubmittingAction(false);
    }
  };

  // Field Worker State Transition
  const handleFieldWorkerTransition = async (targetStatus: CivicCaseStatus) => {
    setIsSubmittingAction(true);
    try {
      const res = await fetch(`/api/cases/${civicCase.id}/transition`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newStatus: targetStatus,
          justification: fieldNotes || `Field squad updated status to ${targetStatus}`,
          proofPhotoUrl: proofPhotoInput || undefined,
          actorName: currentUsername || "Field Crew Lead",
          actorRole: "Field_Worker"
        })
      });
      if (res.ok) {
        onRefresh();
        alert(`Status updated to ${targetStatus}!`);
      }
    } catch (e: any) {
      alert("Error updating status: " + e.message);
    } finally {
      setIsSubmittingAction(false);
    }
  };

  // Authority Admin Dispatch & Field Ops Routing Handler
  const handleAdminDispatch = async () => {
    setIsSubmittingAction(true);
    setDispatchSuccessMsg("");
    try {
      const worker = fieldWorkers.find((w: any) => w.id === selectedWorkerId || w.username === selectedWorkerId);
      const teamName = worker?.team || worker?.name || "Rapid Response Squad Alpha";
      const teamHeadUsername = worker?.username || "field1";
      const officerName = worker?.name || teamHeadUsername;

      const res = await fetch(`/api/cases/${civicCase.id}/transition`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newStatus: "DISPATCHED",
          department: selectedDept,
          assignedTeam: teamName,
          assignedAuthority: teamHeadUsername,
          justification: `Command Authority (${currentUsername}) dispatched ${officerName} [${teamName}] under ${selectedDept}. Directives: ${dispatchInstructions || "Immediate site remediation mandated."}`,
          actorName: currentUsername || "Admin Dispatcher",
          actorRole: "Admin",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to dispatch field unit.");
      }

      setDispatchSuccessMsg(`Field Unit ${teamName} (${officerName}) successfully dispatched!`);
      if (onRefresh) onRefresh();
    } catch (err: any) {
      alert("Dispatch error: " + err.message);
    } finally {
      setIsSubmittingAction(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto bg-black/75 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="relative w-full max-w-4xl bg-[#080d19] border border-white/[0.12] rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col font-sans text-slate-100"
      >

        {/* ========================================================= */}
        {/* 1. CINEMATIC STORY HEADER                                 */}
        {/* ========================================================= */}
        <div className="bg-[#0b1222] border-b border-white/[0.08] p-5 sm:p-6 shrink-0 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                {/* Case Reference Token */}
                <button
                  type="button"
                  onClick={handleCopyId}
                  className="px-2.5 py-1 bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.10] rounded-lg text-white font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Click to copy case ID"
                >
                  <span>{civicCase.id}</span>
                  {copiedId ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-zinc-400" />}
                </button>

                <span className="text-zinc-600">·</span>
                <span className="text-zinc-300 font-sans font-medium">{civicCase.department}</span>
                <span className="text-zinc-600">·</span>
                <span className="text-zinc-400">{civicCase.wardZone || "Ward 14 - Sector 62"}</span>
              </div>

              {/* Case Title */}
              <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight leading-snug">
                {civicCase.title}
              </h1>
            </div>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-zinc-400 hover:text-white transition-colors cursor-pointer shrink-0"
              title="Close story modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Key Metrics Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 font-mono text-xs">
            <div className="flex items-center gap-2">
              {/* Status Badge */}
              <span className={`px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${status === "VERIFIED" || status === "CLOSED"
                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                : status === "RESOLVED" || status === "AWAITING_VERIFICATION"
                  ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/30"
                  : status === "IN_PROGRESS"
                    ? "bg-blue-500/15 text-blue-400 border border-blue-500/30 animate-pulse"
                    : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                }`}>
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                <span>{String(status || "REPORTED").replace(/_/g, " ")}</span>
              </span>

              {/* Severity Pill */}
              <span className={`px-2.5 py-1 rounded-lg border ${civicCase.severity === "Critical"
                ? "bg-rose-500/10 text-rose-300 border-rose-500/30"
                : civicCase.severity === "High"
                  ? "bg-amber-500/10 text-amber-300 border-amber-500/30"
                  : "bg-blue-500/10 text-blue-300 border-blue-500/30"
                }`}>
                {civicCase.severity} Priority
              </span>
            </div>

            {/* SLA Clock */}
            <div className="flex items-center gap-1.5 bg-black/40 px-3 py-1 rounded-lg border border-white/[0.08] text-zinc-300">
              <Clock className="w-3.5 h-3.5 text-blue-400" />
              <span>Target: <strong>{civicCase.sla?.targetResolutionHours || 24}h SLA</strong></span>
              {civicCase.sla?.deadline && (
                <span className="text-zinc-500 hidden sm:inline">
                  (Due {new Date(civicCase.sla.deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* 2. THE STORY BODY (SCROLLABLE NARRATIVE)                   */}
        {/* ========================================================= */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-8 scrollbar-hide">

          {/* CHAPTER 1: VISUAL TIMELINE STORY */}
          <div className="space-y-3">
            <span className="text-xs font-mono text-blue-400 font-bold uppercase tracking-wider block">
              Resolution Storyline
            </span>

            {/* 6 Connected Steps */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 font-mono text-xs">
              {steps.map((step) => (
                <div
                  key={step.id}
                  className={`p-3 rounded-xl border flex flex-col justify-between space-y-1.5 transition-all ${step.isActive
                    ? "bg-blue-600/15 border-blue-500/50 shadow-md shadow-blue-500/10"
                    : step.isCompleted
                      ? "bg-emerald-500/10 border-emerald-500/25 text-zinc-200"
                      : "bg-black/30 border-white/[0.06] text-zinc-500 opacity-60"
                    }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`font-bold text-[11px] ${step.isActive ? "text-blue-400" : step.isCompleted ? "text-emerald-400" : "text-zinc-500"}`}>
                      {step.label}
                    </span>
                    {step.isCompleted ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : step.isActive ? (
                      <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />
                    ) : null}
                  </div>
                  <div className="text-[10px] truncate text-zinc-400 font-sans">{step.sublabel}</div>
                  {step.timestamp && (
                    <div className="text-[9px] text-zinc-500">{step.timestamp}</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* CHAPTER 2: WHAT HAPPENED & EVIDENCE */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* Left: What Happened Narrative */}
            <div className="lg:col-span-7 space-y-4">
              <span className="text-xs font-mono text-zinc-400 font-bold uppercase tracking-wider block">
                What Happened
              </span>
              <div className="bg-[#0b101c] p-5 rounded-2xl border border-white/[0.08] space-y-3">
                <p className="text-sm text-zinc-200 leading-relaxed font-sans">
                  {civicCase.description}
                </p>

                {/* Extracted Context Amplifiers */}
                <div className="flex flex-wrap gap-2 pt-2 border-t border-white/[0.06]">
                  <span className="text-[11px] font-mono text-zinc-400 flex items-center gap-1 bg-black/40 px-2.5 py-1 rounded-lg border border-white/[0.08]">
                    <span>Category:</span>
                    <strong className="text-white">{civicCase.category}</strong>
                  </span>
                  {civicCase.subcategory && (
                    <span className="text-[11px] font-mono text-zinc-400 flex items-center gap-1 bg-black/40 px-2.5 py-1 rounded-lg border border-white/[0.08]">
                      <span>Subtype:</span>
                      <strong className="text-zinc-200">{civicCase.subcategory}</strong>
                    </span>
                  )}
                </div>
              </div>

              {/* Photographic Evidence Gallery */}
              <div className="space-y-2 pt-1">
                <span className="text-xs font-mono text-zinc-400 font-bold uppercase tracking-wider block">
                  Photographic Proof (Before & After)
                </span>

                {civicCase.evidence && civicCase.evidence.length > 0 ? (
                  <div className="flex flex-wrap gap-3">
                    {civicCase.evidence.map((ev, idx) => (
                      <div
                        key={idx}
                        onClick={() => setActiveEvidenceLightbox(ev.url)}
                        className="group relative w-36 h-28 rounded-xl overflow-hidden border border-white/[0.12] hover:border-blue-400 cursor-pointer transition-all"
                      >
                        <img src={ev.url} alt={ev.caption || "Evidence"} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <Maximize2 className="w-4 h-4 text-white" />
                        </div>
                        <span className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-black/80 rounded text-[9px] font-mono text-white">
                          {ev.caption || "Proof Photo"}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 bg-black/30 rounded-xl border border-white/[0.06] text-xs font-mono text-zinc-500 flex items-center gap-2">
                    <Camera className="w-4 h-4 text-zinc-600" />
                    <span>No initial photo uploaded by reporter. On-site inspection photo pending.</span>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Where & When */}
            <div className="lg:col-span-5 space-y-4">
              <span className="text-xs font-mono text-zinc-400 font-bold uppercase tracking-wider block">
                Where & When
              </span>

              <div className="bg-[#0b101c] p-5 rounded-2xl border border-white/[0.08] space-y-4">
                {/* Location Card */}
                <div className="space-y-1">
                  <div className="text-[11px] font-mono text-zinc-400 uppercase">Exact Street Address:</div>
                  <div className="text-sm font-bold text-white flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{civicCase.location?.address || "Sector 62 Spine Road, Noida"}</span>
                  </div>
                  <div className="text-xs font-mono text-zinc-500 pt-1">
                    Coordinates: [{civicCase.location?.lat != null ? civicCase.location.lat.toFixed(4) : "28.6270"}, {civicCase.location?.lng != null ? civicCase.location.lng.toFixed(4) : "77.3720"}]
                  </div>
                </div>

                {/* 1-Click Map Jump & Google Maps Turn-by-Turn Navigation */}
                <div className="space-y-2 pt-1">
                  {onNavigateToMap && civicCase.location && (
                    <button
                      type="button"
                      onClick={() => {
                        onNavigateToMap(civicCase.location);
                        onClose();
                      }}
                      className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 border border-white/[0.10] hover:border-white/20 rounded-xl text-xs font-mono font-bold text-blue-400 hover:text-white transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Focus on Spatial GIS Map</span>
                    </button>
                  )}
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${civicCase.location?.lat ?? 28.627},${civicCase.location?.lng ?? 77.372}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 border border-emerald-400/30 rounded-xl text-xs font-mono font-bold text-white transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-950/40 text-center"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Navigate to Spot via Google Maps</span>
                  </a>
                </div>

                {/* Reported Timing */}
                <div className="pt-3 border-t border-white/[0.06] space-y-1">
                  <div className="text-[11px] font-mono text-zinc-400 uppercase">Logged In Record:</div>
                  <div className="text-xs text-zinc-200">
                    {civicCase.createdAt ? new Date(civicCase.createdAt).toLocaleString() : "Recently filed"}
                  </div>
                  <div className="text-[11px] text-zinc-500 font-mono">
                    Reporter: <strong className="text-zinc-400">{civicCase.reporter?.anonymous ? "Anonymous Citizen" : civicCase.reporter?.name || "Local Citizen"}</strong>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* CHAPTER 3: WHAT IS BEING DONE & WHAT HAPPENS NEXT */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* What is Being Done */}
            <div className="bg-[#0b101c] p-5 rounded-2xl border border-white/[0.08] space-y-3">
              <span className="text-xs font-mono text-blue-400 font-bold uppercase tracking-wider block">
                What Is Being Done
              </span>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-center bg-black/40 p-3 rounded-xl border border-white/[0.06]">
                  <span className="text-zinc-400 font-mono">Responsible Agency:</span>
                  <span className="text-white font-bold">{civicCase.department}</span>
                </div>
                <div className="flex justify-between items-center bg-black/40 p-3 rounded-xl border border-white/[0.06]">
                  <span className="text-zinc-400 font-mono">Assigned Field Crew:</span>
                  <span className="text-emerald-400 font-bold">{civicCase.assignedTeam || "Rapid Response Squad Alpha"}</span>
                </div>
              </div>

              <p className="text-xs text-zinc-300 font-sans leading-relaxed pt-1">
                {status === "IN_PROGRESS"
                  ? "Repair crew is physically on-site with required machinery and material. Asphalt/pipe work is actively underway."
                  : status === "RESOLVED"
                    ? "Field repair has been completed. Proof photo submitted to the municipal verification desk."
                    : "Work order has been generated and queued for nearest municipal maintenance squad."}
              </p>
            </div>

            {/* What Happens Next */}
            <div className="bg-blue-950/20 p-5 rounded-2xl border border-blue-500/25 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-emerald-400 font-bold uppercase tracking-wider block">
                  What Happens Next
                </span>
                <span className="text-[10px] font-mono text-zinc-400 bg-black/50 px-2 py-0.5 rounded">
                  ETA: {nextStep.eta}
                </span>
              </div>

              <h4 className="text-sm font-bold text-white font-sans">
                {nextStep.title}
              </h4>
              <p className="text-xs text-zinc-300 font-sans leading-relaxed">
                {nextStep.desc}
              </p>
            </div>

          </div>

          {/* ========================================================= */}
          {/* 3. ROLE-AWARE ACTION SECTIONS                             */}
          {/* ========================================================= */}

          {/* CITIZEN VERIFICATION GATE (Approve or Dispute) */}
          {isCitizen && (status === "RESOLVED" || status === "AWAITING_VERIFICATION") && !verifyDone && (
            <div className="p-6 bg-emerald-950/20 border border-emerald-500/40 rounded-3xl space-y-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-6 h-6 text-emerald-400" />
                <div>
                  <h3 className="text-base font-bold text-white">Citizen Quality Sign-Off</h3>
                  <p className="text-xs text-zinc-300 font-sans">
                    The municipal crew has marked this repair resolved. Please review the completed work before closure.
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <textarea
                  rows={2}
                  value={verifyFeedback}
                  onChange={(e) => setVerifyFeedback(e.target.value)}
                  placeholder="Optional remarks (e.g. Clean work, pothole fully leveled)..."
                  className="w-full bg-slate-950 border border-white/[0.10] rounded-xl p-3 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
                />

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <button
                    type="button"
                    disabled={isSubmittingAction}
                    onClick={() => handleVerify(true)}
                    className="w-full sm:flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs font-mono uppercase transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ThumbsUp className="w-4 h-4" />
                    <span>Approve & Accept Resolution</span>
                  </button>

                  <button
                    type="button"
                    disabled={isSubmittingAction}
                    onClick={() => handleVerify(false)}
                    className="w-full sm:flex-1 py-3 bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/30 font-bold rounded-xl text-xs font-mono uppercase transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ThumbsDown className="w-4 h-4" />
                    <span>Dispute Closure (Re-Open)</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {verifyDone && (
            <div className="p-4 bg-emerald-500/15 border border-emerald-500/30 rounded-2xl text-xs text-emerald-300 font-mono flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>Your citizen quality verification has been permanently recorded in the municipal audit ledger.</span>
            </div>
          )}

          {/* FIELD WORKER WORK ORDER DESK */}
          {isFieldWorker && (
            <div className="p-6 bg-amber-950/20 border border-amber-500/40 rounded-3xl space-y-4">
              <div className="flex items-center gap-2 text-xs font-mono text-amber-400 font-bold uppercase tracking-wider">
                <HardHat className="w-5 h-5" />
                <span>Field Squad Execution Desk</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono text-zinc-400 mb-1">Upload "After-Repair" Photo Proof URL:</label>
                  <input
                    type="text"
                    value={proofPhotoInput || ""}
                    onChange={(e) => setProofPhotoInput(e.target.value)}
                    placeholder="https://images.unsplash.com/... or data:image"
                    className="w-full bg-slate-950 border border-white/[0.10] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-zinc-400 mb-1">Technician Work Notes:</label>
                  <input
                    type="text"
                    value={fieldNotes}
                    onChange={(e) => setFieldNotes(e.target.value)}
                    placeholder="Applied 40kg cold mix, roller compaction completed..."
                    className="w-full bg-slate-950 border border-white/[0.10] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {status !== "IN_PROGRESS" && (
                  <button
                    type="button"
                    disabled={isSubmittingAction}
                    onClick={() => handleFieldWorkerTransition("IN_PROGRESS")}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>Check In: Start Work On-Site</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isSubmittingAction}
                  onClick={() => handleFieldWorkerTransition("RESOLVED")}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Submit Proof & Mark Resolved</span>
                </button>
              </div>
            </div>
          )}

          {/* AUTHORITY DISPATCH & SUPERVISOR DESK */}
          {isAuthority && (() => {
            const existingQrEntry =
              civicCase.comments?.find((cm) => cm.text?.includes("[LIVE_STREAM_QR:")) ||
              civicCase.internalNotes?.find((cm) => cm.text?.includes("[LIVE_STREAM_QR:"));
            const qrStreamUrl = `${window.location.origin}?phone-camera-mode=client&linkId=${encodeURIComponent(civicCase.id)}`;
            const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(qrStreamUrl)}&bgcolor=ffffff&color=020617`;

            return (
              <div className="p-5 bg-slate-900/60 border border-white/[0.10] rounded-2xl space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-mono text-zinc-400 uppercase font-bold flex items-center gap-2">
                    <Shield className="w-4 h-4 text-blue-400" />
                    <span>Authority Operational Governance</span>
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={isSubmittingAction}
                      onClick={async () => {
                        setIsSubmittingAction(true);
                        try {
                          const token = localStorage.getItem("metropolis_auth_token");
                          const res = await fetch(`/api/cases/${encodeURIComponent(civicCase.id)}/comments`, {
                            method: "POST",
                            headers: {
                              "Content-Type": "application/json",
                              ...(token ? { Authorization: `Bearer ${token}` } : {}),
                            },
                            body: JSON.stringify({
                              isInternal: true,
                              text: `[LIVE_STREAM_QR:${civicCase.id}] Admin shared live camera stream QR for Team Head.`,
                            }),
                          });
                          if (res.ok) {
                            onRefresh();
                          }
                        } finally {
                          setIsSubmittingAction(false);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-mono font-bold text-[11px] flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{existingQrEntry ? "Live Stream QR Shared ✓" : "Share Live Stream QR to Team Head"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAuditDrawer(!showAuditDrawer)}
                      className="text-xs font-mono text-blue-400 hover:text-white underline cursor-pointer"
                    >
                      {showAuditDrawer ? "Hide Audit History" : "View Audit History"}
                    </button>
                  </div>
                </div>

                {existingQrEntry && (
                  <div className="p-3 bg-emerald-950/25 border border-emerald-500/30 rounded-xl flex items-center gap-3 text-xs">
                    <div className="bg-white p-1 rounded shrink-0">
                      <img src={qrImgUrl} alt="Shared Live Stream QR" className="w-14 h-14 object-contain" />
                    </div>
                    <div className="space-y-0.5">
                      <div className="font-mono font-bold text-emerald-400 text-[11px]">
                        LIVE STREAM QR SHARED WITH ASSIGNED TEAM HEAD
                      </div>
                      <div className="text-zinc-300 text-[11px]">
                        Visible inside Field Operations Team Head Console for case <span className="font-mono text-white">{civicCase.id}</span>.
                      </div>
                    </div>
                  </div>
                )}

                {/* Audit History Drawer */}
                {showAuditDrawer && (
                  <div className="pt-3 border-t border-white/[0.08] space-y-2 font-mono text-xs">
                    {civicCase.auditHistory && civicCase.auditHistory.length > 0 ? (
                      civicCase.auditHistory.map((log, idx) => (
                        <div key={idx} className="p-2.5 bg-black/40 rounded-lg border border-white/[0.06] flex items-center justify-between text-[11px]">
                          <div>
                            <strong className="text-white">{log.action}</strong> by <span className="text-zinc-300">{log.actor?.name || "System"}</span>
                            <span className="text-zinc-500 block text-[10px]">{log.justification}</span>
                          </div>
                          <span className="text-zinc-500 text-[10px] shrink-0">{new Date(log.timestamp).toLocaleTimeString()}</span>
                        </div>
                      ))
                    ) : (
                      <div className="text-zinc-500 text-xs py-2">No audit entries found.</div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* CHAPTER 4: RELATED NEIGHBORHOOD CASES */}
          {relatedCases.length > 0 && (
            <div className="space-y-3 pt-2">
              <span className="text-xs font-mono text-zinc-400 font-bold uppercase tracking-wider block">
                Related Cases Nearby in Sector 62
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {relatedCases.map((rc) => (
                  <div
                    key={rc.id}
                    className="p-3.5 bg-[#0b101c] hover:bg-[#0f1525] border border-white/[0.08] rounded-xl space-y-1.5 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-blue-400 font-bold">{rc.id}</span>
                      <span className="text-zinc-400">{rc.department}</span>
                    </div>
                    <h5 className="text-xs font-bold text-white line-clamp-1">{rc.title}</h5>
                    <p className="text-[11px] text-zinc-500 line-clamp-1">{rc.location?.address || "Sector 62"}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* ========================================================= */}
        {/* 4. FOOTER STATUS BAR                                      */}
        {/* ========================================================= */}
        <div className="bg-[#0b1222] border-t border-white/[0.08] px-6 py-4 shrink-0 flex items-center justify-between font-mono text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Public Civic Record · Statutory Citizen Charter Protection</span>
          </div>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-white font-semibold transition-colors cursor-pointer"
          >
            Close Story
          </button>
        </div>

      </motion.div>

      {/* LIGHTBOX FOR EVIDENCE PHOTO ZOOM */}
      {activeEvidenceLightbox && (
        <div
          onClick={() => setActiveEvidenceLightbox(null)}
          className="fixed inset-0 z-60 bg-black/90 flex items-center justify-center p-4 cursor-pointer"
        >
          <div className="relative max-w-3xl max-h-[85vh] rounded-2xl overflow-hidden border border-white/20">
            <img src={activeEvidenceLightbox} alt="Proof Zoom" className="w-full h-full object-contain" />
            <button
              onClick={() => setActiveEvidenceLightbox(null)}
              className="absolute top-3 right-3 p-2 bg-black/70 rounded-full text-white hover:bg-red-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
