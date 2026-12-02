import React, { useState, useEffect, useMemo } from "react";
import { CivicCase } from "../types";
import SlaBadge from "./SlaBadge";
import {
  MapPin,
  Navigation,
  CheckCircle2,
  Camera,
  Shield,
  RefreshCw,
  Wifi,
  WifiOff,
  Phone,
  Truck,
  HardHat,
  Play,
  FileText,
  X,
  AlertTriangle,
} from "lucide-react";

interface FieldOperationsPortalProps {
  currentUsername?: string;
  currentUserRole?: string;
  onNavigateToMap?: (loc: { lat: number; lng: number }) => void;
}

export default function FieldOperationsPortal({
  currentUsername = "field1",
  currentUserRole = "Field_Worker",
  onNavigateToMap,
}: FieldOperationsPortalProps) {
  const [cases, setCases] = useState<CivicCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"ACTIVE" | "COMPLETED">("ACTIVE");
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // Action states (streamlined 2-step flow: Accept -> Resolve)
  const [workSummary, setWorkSummary] = useState("");
  const [proofPhotoUrl, setProofPhotoUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Reassignment modal state
  const [showReassignModal, setShowReassignModal] = useState(false);
  const [reassignDept, setReassignDept] = useState("Public Works Department (PWD Roads)");
  const [reassignReason, setReassignReason] = useState("");

  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  const fetchAssignedCases = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("metropolis_auth_token");
      const res = await fetch("/api/cases", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const data: CivicCase[] = await res.json();
        setCases(data);
        if (data.length > 0 && (!selectedCaseId || !data.some((c) => c.id === selectedCaseId))) {
          setSelectedCaseId(data[0].id);
        }
      }
    } catch (err) {
      console.error("Failed to load assigned tasks:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignedCases();
  }, [currentUsername]);

  const filteredCases = useMemo(() => {
    return cases.filter((c) => {
      const isDone = c.status === "RESOLVED" || c.status === "VERIFIED" || c.status === "CLOSED";
      return statusFilter === "ACTIVE" ? !isDone : isDone;
    });
  }, [cases, statusFilter]);

  const activeCase = useMemo(() => {
    return cases.find((c) => c.id === selectedCaseId) || filteredCases[0] || null;
  }, [cases, filteredCases, selectedCaseId]);

  const authHeaders = () => {
    const token = localStorage.getItem("metropolis_auth_token");
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  // Step 1: Accept Task & Start Work (1-click transition to IN_PROGRESS)
  const handleAcceptAndStart = async () => {
    if (!activeCase || submitting) return;
    setSubmitting(true);
    setFeedbackMsg(null);
    try {
      const res = await fetch(`/api/cases/${activeCase.id}/transition`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          newStatus: "IN_PROGRESS",
          justification: `Team Head (${currentUsername}) accepted task and started field resolution.`,
          actor: { id: currentUsername, name: currentUsername, role: currentUserRole },
        }),
      });
      if (res.ok) {
        setFeedbackMsg({ type: "success", text: "Task accepted! Status is now IN PROGRESS." });
        await fetchAssignedCases();
      } else {
        const err = await res.json();
        setFeedbackMsg({ type: "error", text: err.error || "Failed to accept task." });
      }
    } catch (e: any) {
      setFeedbackMsg({ type: "error", text: e.message || "Network error." });
    } finally {
      setSubmitting(false);
    }
  };

  // Step 2: Submit Resolution & Proof Photo (1-click transition to RESOLVED)
  const handleResolveCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase || submitting) return;
    if (!workSummary.trim() || workSummary.trim().length < 5) {
      setFeedbackMsg({ type: "error", text: "Please enter a brief work summary (at least 5 characters)." });
      return;
    }

    setSubmitting(true);
    setFeedbackMsg(null);
    try {
      if (proofPhotoUrl.trim()) {
        await fetch(`/api/cases/${activeCase.id}/evidence`, {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({
            type: "photo",
            url: proofPhotoUrl.trim(),
            caption: `Resolution proof uploaded by Team Head (${currentUsername})`,
            uploader: currentUsername,
          }),
        });
      }

      const res = await fetch(`/api/cases/${activeCase.id}/transition`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          newStatus: "RESOLVED",
          justification: workSummary.trim(),
          resolutionSummary: workSummary.trim(),
          proofPhotoUrl: proofPhotoUrl.trim() || undefined,
          actor: { id: currentUsername, name: currentUsername, role: currentUserRole },
        }),
      });

      if (res.ok) {
        setFeedbackMsg({ type: "success", text: "Case marked RESOLVED and reported to Admin & Citizen!" });
        setWorkSummary("");
        setProofPhotoUrl("");
        await fetchAssignedCases();
      } else {
        const err = await res.json();
        setFeedbackMsg({ type: "error", text: err.error || "Failed to resolve case." });
      }
    } catch (e: any) {
      setFeedbackMsg({ type: "error", text: e.message || "Network error." });
    } finally {
      setSubmitting(false);
    }
  };

  // Optional: Request Reassignment if sent to wrong team
  const handleRequestReassignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase || !reassignReason.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/cases/${activeCase.id}/reassign`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          targetDepartment: reassignDept,
          reason: reassignReason.trim(),
          requestedBy: currentUsername,
        }),
      });
      if (res.ok) {
        setShowReassignModal(false);
        setReassignReason("");
        setFeedbackMsg({ type: "success", text: `Reassignment requested to ${reassignDept}.` });
        await fetchAssignedCases();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setProofPhotoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const activeCount = cases.filter((c) => c.status !== "RESOLVED" && c.status !== "VERIFIED" && c.status !== "CLOSED").length;

  return (
    <div className="space-y-5 font-sans text-slate-100">
      {/* HEADER */}
      <div className="bg-slate-900/50 border border-white/10 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
            <HardHat className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold font-display text-white">
              Field Operations — Team Head Console
            </h2>
            <p className="text-xs font-mono text-zinc-400">
              Team Head ID: <span className="text-amber-400 font-bold">{currentUsername}</span> • Showing only tasks assigned directly to you
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 font-mono text-xs">
          <span
            className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 ${
              isOnline
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                : "bg-red-500/10 border-red-500/30 text-red-400"
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {isOnline ? "ONLINE" : "OFFLINE"}
          </span>
          <button
            type="button"
            onClick={fetchAssignedCases}
            className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 flex items-center gap-1.5 cursor-pointer transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-amber-400" : ""}`} />
            <span>Sync ({activeCount})</span>
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-mono flex items-center justify-between ${
            feedbackMsg.type === "success"
              ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
              : "bg-red-500/15 border-red-500/40 text-red-300"
          }`}
        >
          <span>{feedbackMsg.text}</span>
          <button onClick={() => setFeedbackMsg(null)} className="text-zinc-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* MAIN 2-COLUMN WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT: ASSIGNED TASKS LIST */}
        <div className="lg:col-span-4 bg-slate-900/40 border border-white/10 rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex bg-black/40 p-1 rounded-xl border border-white/10 text-xs font-mono">
            <button
              type="button"
              onClick={() => setStatusFilter("ACTIVE")}
              className={`flex-1 py-1.5 rounded-lg font-bold cursor-pointer transition ${
                statusFilter === "ACTIVE" ? "bg-amber-500 text-black" : "text-zinc-400 hover:text-white"
              }`}
            >
              Assigned ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("COMPLETED")}
              className={`flex-1 py-1.5 rounded-lg font-bold cursor-pointer transition ${
                statusFilter === "COMPLETED" ? "bg-emerald-600 text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              Resolved ({cases.length - activeCount})
            </button>
          </div>

          <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
            {loading ? (
              <div className="py-10 text-center text-xs font-mono text-zinc-500">Loading assigned tasks...</div>
            ) : filteredCases.length === 0 ? (
              <div className="py-10 text-center text-xs font-mono text-zinc-500 bg-black/30 rounded-xl border border-white/5 px-4">
                No {statusFilter.toLowerCase()} tasks assigned to Team Head <strong>{currentUsername}</strong>.
              </div>
            ) : (
              filteredCases.map((c) => {
                const isSelected = activeCase?.id === c.id;
                return (
                  <div
                    key={c.id}
                    onClick={() => setSelectedCaseId(c.id)}
                    className={`p-3 rounded-xl border cursor-pointer transition space-y-1.5 ${
                      isSelected
                        ? "bg-amber-500/10 border-amber-500/60"
                        : "bg-black/40 border-white/5 hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <span className="text-amber-400 font-bold">{c.id}</span>
                      <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 uppercase">{c.status}</span>
                    </div>
                    <div className="text-xs font-bold text-white line-clamp-1">{c.title}</div>
                    <div className="text-[11px] text-zinc-400 flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                      {c.location?.address || c.wardZone || "Sector 62"}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT: TASK BRIEF & STREAMLINED ACTIONS */}
        <div className="lg:col-span-8 bg-slate-900/40 border border-white/10 rounded-2xl p-5">
          {!activeCase ? (
            <div className="h-full min-h-[360px] flex flex-col items-center justify-center text-center text-zinc-500 space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500/50" />
              <div className="text-sm font-bold text-zinc-300">No Task Selected</div>
              <p className="text-xs max-w-sm">
                Tasks routed and approved by the Admin specifically for your team head ID ({currentUsername}) will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Task Title & Status */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
                    <span className="text-amber-400 font-bold">{activeCase.id}</span>
                    <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-200 uppercase font-bold">
                      {activeCase.status.replace(/_/g, " ")}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded uppercase font-bold ${
                        activeCase.severity === "Critical"
                          ? "bg-red-500/20 text-red-400"
                          : activeCase.severity === "High"
                          ? "bg-amber-500/20 text-amber-400"
                          : "bg-cyan-500/20 text-cyan-300"
                      }`}
                    >
                      {activeCase.severity}
                    </span>
                    <SlaBadge caseItem={activeCase} />
                  </div>
                  <h3 className="text-base font-bold text-white">{activeCase.title}</h3>
                  <p className="text-xs text-zinc-300 leading-relaxed">{activeCase.description}</p>
                </div>

                {activeCase.location && (
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${activeCase.location.lat},${activeCase.location.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-mono font-bold text-xs flex items-center gap-1.5 shrink-0 transition"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Navigate</span>
                  </a>
                )}
              </div>

              {/* Admin-Shared Live Stream QR (Visible ONLY when Admin shares QR for this routed case) */}
              {(() => {
                const qrTextSource =
                  activeCase.comments?.find((cm) => cm.text?.includes("[LIVE_STREAM_QR:"))?.text ||
                  activeCase.internalNotes?.find((cm) => cm.text?.includes("[LIVE_STREAM_QR:"))?.text ||
                  activeCase.auditHistory?.find((log) => log.justification?.includes("[LIVE_STREAM_QR:"))?.justification;
                if (!qrTextSource) return null;
                const match = qrTextSource.match(/\[LIVE_STREAM_QR:([^\]]+)\]/);
                const sharedLinkId = match ? match[1] : activeCase.id;
                const streamUrl = `${window.location.origin}?phone-camera-mode=client&linkId=${encodeURIComponent(sharedLinkId)}`;
                const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(streamUrl)}&bgcolor=ffffff&color=020617`;

                return (
                  <div className="bg-emerald-950/25 border border-emerald-500/35 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-white p-1.5 rounded-lg shrink-0">
                        <img src={qrImg} alt="Admin Live Stream QR" className="w-20 h-20 object-contain" />
                      </div>
                      <div className="space-y-1">
                        <div className="text-xs font-mono font-bold text-emerald-400 uppercase">
                          Admin Requested Live Site Stream
                        </div>
                        <p className="text-xs text-zinc-300">
                          Scan this QR with your mobile phone or click the button to stream live on-site video to Command Admin.
                        </p>
                      </div>
                    </div>
                    <a
                      href={streamUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-mono font-bold text-xs flex items-center gap-1.5 shrink-0 transition"
                    >
                      <Camera className="w-4 h-4" />
                      <span>Go Live (Stream to Admin)</span>
                    </a>
                  </div>
                );
              })()}

              {/* Essential Technical Info & Privacy-Shielded Reporter */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="bg-black/40 border border-white/10 rounded-xl p-3.5 space-y-2">
                  <div className="text-[10px] font-mono text-zinc-400 uppercase font-bold flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-cyan-400" /> Location & SOP
                  </div>
                  <div className="text-zinc-200 font-medium">
                    {activeCase.location?.address || activeCase.wardZone}
                  </div>
                  <div className="text-[11px] font-mono text-zinc-500">
                    GPS: {activeCase.location?.lat?.toFixed(4)}, {activeCase.location?.lng?.toFixed(4)}
                  </div>
                  {(activeCase.sopStep || activeCase.aiRecommendations?.sopReference) && (
                    <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg p-2">
                      <strong>SOP:</strong> {activeCase.sopStep || activeCase.aiRecommendations?.sopReference}
                    </div>
                  )}
                </div>

                <div className="bg-black/40 border border-emerald-500/20 rounded-xl p-3.5 space-y-2">
                  <div className="text-[10px] font-mono text-emerald-400 uppercase font-bold flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" /> Citizen Reporter (Privacy Shielded)
                  </div>
                  <div className="font-bold text-white">
                    {activeCase.reporter?.name || "Citizen Reporter (Verified)"}
                  </div>
                  <div className="text-[11px] font-mono text-zinc-400">
                    Phone: {activeCase.reporter?.phone || "Protected (Contact Dispatcher)"}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      alert(
                        "Victim Secrecy Protocol: Direct calling is restricted. Contact Central Dispatch at 0120-2422000 for citizen coordination."
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 font-mono text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Phone className="w-3 h-3" /> Dispatch Bridge
                  </button>
                </div>
              </div>

              {/* Citizen Hazard Photo (if any) */}
              {activeCase.imageUrl && (
                <div className="bg-black/40 border border-white/10 rounded-xl p-3 space-y-2">
                  <div className="text-[10px] font-mono text-zinc-400 uppercase font-bold">
                    Submitted Hazard Evidence
                  </div>
                  <img
                    src={activeCase.imageUrl}
                    alt="Hazard evidence"
                    className="max-h-52 rounded-lg object-cover border border-white/10"
                  />
                </div>
              )}

              {/* STEP 1: ACCEPT & START WORK */}
              {activeCase.status !== "IN_PROGRESS" &&
                activeCase.status !== "ACKNOWLEDGED" &&
                activeCase.status !== "RESOLVED" &&
                activeCase.status !== "VERIFIED" &&
                activeCase.status !== "CLOSED" && (
                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-amber-300 uppercase font-mono">
                        Step 1: Accept Assigned Task
                      </div>
                      <p className="text-xs text-zinc-300 mt-0.5">
                        Accept this assignment to begin on-site resolution immediately.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setShowReassignModal(true)}
                        className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs font-mono cursor-pointer"
                      >
                        Wrong Team?
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleAcceptAndStart}
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-mono font-bold text-xs flex items-center gap-1.5 cursor-pointer transition"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>{submitting ? "Accepting..." : "Accept & Start Work"}</span>
                      </button>
                    </div>
                  </div>
                )}

              {/* STEP 2: ACT & RESOLVE */}
              {(activeCase.status === "IN_PROGRESS" || activeCase.status === "ACKNOWLEDGED") && (
                <form
                  onSubmit={handleResolveCase}
                  className="bg-emerald-950/20 border border-emerald-500/30 rounded-xl p-4 space-y-3"
                >
                  <div className="text-xs font-bold text-emerald-400 uppercase font-mono flex items-center gap-1.5">
                    <FileText className="w-4 h-4" /> Step 2: Action Taken &amp; Mark Resolved
                  </div>

                  <textarea
                    rows={3}
                    required
                    value={workSummary}
                    onChange={(e) => setWorkSummary(e.target.value)}
                    placeholder="Describe the repair/action completed on site..."
                    className="w-full bg-black/50 border border-white/15 rounded-xl p-3 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
                  />

                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <label className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-mono text-zinc-200 flex items-center gap-1.5 cursor-pointer shrink-0">
                      <Camera className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{proofPhotoUrl ? "Proof Photo Attached ✓" : "Upload Proof Photo"}</span>
                      <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                    </label>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-mono font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{submitting ? "Submitting..." : "Mark Case Resolved"}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* COMPLETED STATE */}
              {(activeCase.status === "RESOLVED" || activeCase.status === "VERIFIED" || activeCase.status === "CLOSED") && (
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                  <div className="text-xs">
                    <div className="font-bold text-emerald-300">
                      Work Completed ({activeCase.status})
                    </div>
                    <div className="text-zinc-400 mt-0.5">
                      {activeCase.resolution?.summary || "Resolution submitted and logged for Admin & Citizen verification."}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* REASSIGNMENT MODAL */}
      {showReassignModal && activeCase && (
        <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleRequestReassignment}
            className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 w-full max-w-md space-y-4"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="font-bold text-white text-sm flex items-center gap-2">
                <Truck className="w-4 h-4 text-amber-400" /> Request Reassignment
              </div>
              <button type="button" onClick={() => setShowReassignModal(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <label className="text-zinc-400 font-mono uppercase text-[10px]">Target Department</label>
              <select
                value={reassignDept}
                onChange={(e) => setReassignDept(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-2 text-white"
              >
                <option value="Noida Jal Board">Noida Jal Board</option>
                <option value="Public Works Department (PWD Roads)">Public Works Department (PWD Roads)</option>
                <option value="Power Discom (PVVNL)">Power Discom (PVVNL)</option>
                <option value="Noida Traffic Police & Transport Dept">Noida Traffic Police &amp; Transport Dept</option>
                <option value="Noida Health & Sanitation">Noida Health &amp; Sanitation</option>
                <option value="Fire & Emergency Disaster Response">Fire &amp; Emergency Disaster Response</option>
              </select>
              <label className="text-zinc-400 font-mono uppercase text-[10px] block pt-1">Reason</label>
              <textarea
                rows={3}
                required
                value={reassignReason}
                onChange={(e) => setReassignReason(e.target.value)}
                placeholder="Explain why this case belongs to another team..."
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-2 text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowReassignModal(false)}
                className="px-3 py-1.5 rounded-lg bg-zinc-800 text-zinc-300 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-1.5 rounded-lg bg-amber-500 text-black font-bold text-xs cursor-pointer"
              >
                Submit Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
