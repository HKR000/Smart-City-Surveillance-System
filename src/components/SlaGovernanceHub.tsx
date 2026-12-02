import React, { useState, useEffect } from "react";
import {
  Clock,
  AlertTriangle,
  Flame,
  ShieldAlert,
  CheckCircle2,
  Sliders,
  RefreshCw,
  Plus,
  ArrowUpRight,
  Building2,
  Users,
  Search,
  Filter,
  ToggleLeft,
  ToggleRight,
  TrendingUp,
  FileText,
  Sparkles,
  ChevronRight
} from "lucide-react";
import {
  SlaPolicy,
  SlaCitySummary,
  CivicCase,
  SlaBreachState,
  IncidentSeverity
} from "../types";
import { SlaBadge, SlaTimeline } from "./SlaBadge";

export const SlaGovernanceHub: React.FC<{ onSelectCase?: (caseItem: CivicCase) => void }> = ({
  onSelectCase
}) => {
  const [activeTab, setActiveTab] = useState<"radar" | "policies" | "compliance">("radar");
  const [loading, setLoading] = useState<boolean>(true);
  const [summary, setSummary] = useState<SlaCitySummary | null>(null);
  const [policies, setPolicies] = useState<SlaPolicy[]>([]);
  const [cases, setCases] = useState<CivicCase[]>([]);
  const [filterState, setFilterState] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [batchEvaluating, setBatchEvaluating] = useState<boolean>(false);
  const [batchResult, setBatchResult] = useState<string | null>(null);

  // Policy Modal State
  const [showAddPolicyModal, setShowAddPolicyModal] = useState<boolean>(false);
  const [newPolicy, setNewPolicy] = useState<Partial<SlaPolicy>>({
    name: "",
    description: "",
    enabled: true,
    departmentId: "*",
    category: "*",
    severity: "*",
    jurisdiction: "*",
    targetResolutionHours: 12,
    warningThresholdPct: 70,
    atRiskThresholdPct: 85,
    escalationTiers: [
      {
        tier: 1,
        triggerOffsetMinutes: 30,
        escalateToRole: "Section In-Charge",
        notificationChannels: ["IN_APP", "SMS"],
        requiresSupervisorAcknowledgment: true
      }
    ]
  });

  // Manual Escalation Dialog State
  const [escalateModalCase, setEscalateModalCase] = useState<CivicCase | null>(null);
  const [escalateReason, setEscalateReason] = useState<string>("");
  const [escalateRole, setEscalateRole] = useState<string>("");
  const [escalating, setEscalating] = useState<boolean>(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [sumRes, polRes, casesRes] = await Promise.all([
        fetch("/api/sla/summary"),
        fetch("/api/sla/policies"),
        fetch("/api/cases")
      ]);

      if (sumRes.ok) setSummary(await sumRes.json());
      if (polRes.ok) setPolicies(await polRes.json());
      if (casesRes.ok) setCases(await casesRes.json());
    } catch (err) {
      console.error("Failed to load SLA governance data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleTogglePolicy = async (id: string) => {
    try {
      const res = await fetch(`/api/sla/policies/${id}/toggle`, { method: "PATCH" });
      if (res.ok) {
        const data = await res.json();
        setPolicies(prev => prev.map(p => (p.id === id ? { ...p, enabled: data.enabled } : p)));
      }
    } catch (err) {
      console.error("Failed to toggle policy:", err);
    }
  };

  const handleRunBatchAudit = async () => {
    setBatchEvaluating(true);
    setBatchResult(null);
    try {
      const res = await fetch("/api/sla/evaluate-batch", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setBatchResult(`Batch audit evaluated ${data.evaluatedCount} cases. Triggered ${data.actionsCount} automated actions.`);
        fetchData();
      }
    } catch (err) {
      console.error("Batch audit failed:", err);
    } finally {
      setBatchEvaluating(false);
    }
  };

  const handleCreatePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPolicy.name) return;

    try {
      const res = await fetch("/api/sla/policies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPolicy)
      });
      if (res.ok) {
        setShowAddPolicyModal(false);
        fetchData();
      }
    } catch (err) {
      console.error("Failed to create policy:", err);
    }
  };

  const handleExecuteEscalation = async () => {
    if (!escalateModalCase || !escalateReason) return;
    setEscalating(true);
    try {
      const res = await fetch(`/api/sla/cases/${escalateModalCase.id}/escalate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: escalateReason,
          escalateToRole: escalateRole || undefined,
          actorName: "Municipal Sentinel Authority",
          actorRole: "Supervisor"
        })
      });

      if (res.ok) {
        setEscalateModalCase(null);
        setEscalateReason("");
        setEscalateRole("");
        fetchData();
      }
    } catch (err) {
      console.error("Manual escalation failed:", err);
    } finally {
      setEscalating(false);
    }
  };

  // Filter cases for the Radar View
  const filteredCases = cases.filter(c => {
    // Exclude resolved and closed from active radar
    const isFinished = c.status === "RESOLVED" || c.status === "VERIFIED" || c.status === "CLOSED";
    if (isFinished && filterState !== "RESOLVED") return false;
    if (!isFinished && filterState === "RESOLVED") return false;

    const state = c.slaCalculation?.breachState || "HEALTHY";
    if (filterState !== "ALL" && filterState !== "RESOLVED" && state !== filterState) return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        c.id.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.department?.toLowerCase().includes(q) ||
        c.category?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900/90 to-amber-950/40 border-b border-slate-800/80 px-6 py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 shadow-inner">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white">
                  SLA Management & Escalation Engine
                </h1>
                <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  REAL-TIME SENTINEL
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Exact Milestone Tracking (Reported → Closed) • Deterministic Calculations • Policy Matrix • Multi-Tier Escalations
              </p>
            </div>
          </div>
        </div>

        {/* Global Batch Action & Refresh */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleRunBatchAudit}
            disabled={batchEvaluating}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-semibold transition-colors"
            title="Scan all active cases against policies and trigger approaching breach alerts & auto-escalations"
          >
            <Sparkles className={`w-3.5 h-3.5 ${batchEvaluating ? "animate-spin" : ""}`} />
            {batchEvaluating ? "Evaluating City SLA..." : "Run Batch Audit"}
          </button>

          <button
            onClick={fetchData}
            disabled={loading}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 transition-colors"
            title="Refresh SLA Telemetry"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-amber-400" : ""}`} />
          </button>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 px-6 py-3 border-b border-slate-800 bg-slate-900/30 text-xs font-mono">
        <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
          <span className="text-slate-500 block text-[10px]">TOTAL ACTIVE</span>
          <span className="text-lg font-bold text-white">{summary?.totalActiveCases || 0}</span>
        </div>

        <div className="p-2.5 rounded-xl bg-emerald-950/20 border border-emerald-800/40">
          <span className="text-emerald-400 block text-[10px]">HEALTHY (&lt;70%)</span>
          <span className="text-lg font-bold text-emerald-300">{summary?.healthyCount || 0}</span>
        </div>

        <div className="p-2.5 rounded-xl bg-yellow-950/20 border border-yellow-800/40">
          <span className="text-yellow-400 block text-[10px]">WARNING (70-85%)</span>
          <span className="text-lg font-bold text-yellow-300">{summary?.warningCount || 0}</span>
        </div>

        <div className="p-2.5 rounded-xl bg-amber-950/20 border border-amber-800/40">
          <span className="text-amber-400 block text-[10px]">AT RISK (85-100%)</span>
          <span className="text-lg font-bold text-amber-300">{summary?.atRiskCount || 0}</span>
        </div>

        <div className="p-2.5 rounded-xl bg-rose-950/20 border border-rose-800/40">
          <span className="text-rose-400 block text-[10px]">BREACHED (&gt;100%)</span>
          <span className="text-lg font-bold text-rose-300">{summary?.breachedCount || 0}</span>
        </div>

        <div className="p-2.5 rounded-xl bg-purple-950/20 border border-purple-800/40">
          <span className="text-purple-400 block text-[10px]">ESCALATED TIERS</span>
          <span className="text-lg font-bold text-purple-300">{summary?.escalatedCount || 0}</span>
        </div>
      </div>

      {batchResult && (
        <div className="mx-6 mt-3 p-3 rounded-xl bg-amber-950/40 border border-amber-700/60 text-amber-200 text-xs flex items-center justify-between">
          <span>{batchResult}</span>
          <button onClick={() => setBatchResult(null)} className="text-amber-400 hover:text-white">✕</button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-800 bg-slate-900/40 text-sm">
        <button
          onClick={() => setActiveTab("radar")}
          className={`flex items-center gap-2 px-4 py-2.5 font-medium border-b-2 transition-colors ${
            activeTab === "radar"
              ? "border-amber-400 text-amber-400 bg-amber-500/5"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Live Breach Radar</span>
          <span className="px-1.5 py-0.5 text-[10px] rounded bg-rose-500/20 text-rose-300 font-mono">
            {summary ? summary.breachedCount + summary.atRiskCount : 0} Priority
          </span>
        </button>

        <button
          onClick={() => setActiveTab("policies")}
          className={`flex items-center gap-2 px-4 py-2.5 font-medium border-b-2 transition-colors ${
            activeTab === "policies"
              ? "border-amber-400 text-amber-400 bg-amber-500/5"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Configurable Policy Matrix</span>
          <span className="px-1.5 py-0.5 text-[10px] rounded bg-slate-800 text-slate-400 font-mono">
            {policies.length} Policies
          </span>
        </button>

        <button
          onClick={() => setActiveTab("compliance")}
          className={`flex items-center gap-2 px-4 py-2.5 font-medium border-b-2 transition-colors ${
            activeTab === "compliance"
              ? "border-amber-400 text-amber-400 bg-amber-500/5"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Department Compliance Rankings</span>
          <span className="px-1.5 py-0.5 text-[10px] rounded bg-emerald-500/20 text-emerald-300 font-mono">
            {summary?.averageCompliancePct || 100}% Avg
          </span>
        </button>
      </div>

      {/* Main Tab Area */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* ============================================================ */}
        {/* TAB 1: LIVE BREACH RADAR */}
        {/* ============================================================ */}
        {activeTab === "radar" && (
          <div className="space-y-4 max-w-7xl mx-auto">
            {/* Filter Controls */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 p-3 rounded-xl bg-slate-900/50 border border-slate-800 text-xs">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-slate-500 font-semibold uppercase text-[10px] mr-1">Filter State:</span>
                {(["ALL", "ESCALATED", "BREACHED", "AT_RISK", "WARNING", "HEALTHY"] as const).map(st => (
                  <button
                    key={st}
                    onClick={() => setFilterState(st)}
                    className={`px-2.5 py-1 rounded-lg font-mono text-[11px] transition-colors ${
                      filterState === st
                        ? "bg-amber-500 text-black font-bold"
                        : "bg-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {/* Search */}
              <div className="relative w-full md:w-64">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Filter by ID, category, dept..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500"
                />
              </div>
            </div>

            {/* Cases List */}
            {filteredCases.length === 0 ? (
              <div className="p-12 text-center text-slate-500 border border-dashed border-slate-800 rounded-2xl">
                No active cases matching filter <span className="font-mono text-amber-400">{filterState}</span>.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredCases.map(c => {
                  const calc = c.slaCalculation;
                  return (
                    <div
                      key={c.id}
                      className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-slate-700 transition-colors space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-cyan-400 text-xs">{c.id}</span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                              {c.category}
                            </span>
                            <span
                              className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded ${
                                c.severity === "Critical"
                                  ? "bg-rose-950/80 text-rose-400 border border-rose-800/60"
                                  : c.severity === "High"
                                  ? "bg-amber-950/80 text-amber-400 border border-amber-800/60"
                                  : "bg-slate-800 text-slate-300"
                              }`}
                            >
                              {c.severity}
                            </span>
                          </div>
                          <h3 className="font-bold text-white text-sm mt-1 leading-snug">{c.title}</h3>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          {c.slaCalculation?.breachState !== "ESCALATED" && (
                            <button
                              onClick={() => {
                                setEscalateModalCase(c);
                                setEscalateReason(`Approaching breach at ${c.slaCalculation?.percentageConsumed || 0}% SLA.`);
                              }}
                              className="px-2.5 py-1 rounded bg-purple-600/20 hover:bg-purple-600/40 border border-purple-500/40 text-purple-300 text-[11px] font-semibold transition-colors flex items-center gap-1"
                              title="Escalate to higher municipal tier"
                            >
                              <Flame className="w-3 h-3 text-purple-400" />
                              Escalate
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Unified Live SLA Badge Component */}
                      <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800/80">
                        <SlaBadge calculation={calc} />
                      </div>

                      {/* Metadata Grid */}
                      <div className="grid grid-cols-2 gap-2 text-xs font-mono text-slate-400 pt-1 border-t border-slate-800/60">
                        <div>
                          <span className="text-slate-500 text-[10px] block">DEPARTMENT</span>
                          <span className="text-slate-200">{c.department}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[10px] block">WARD / ZONE</span>
                          <span className="text-slate-200">{c.wardZone}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[10px] block">ASSIGNED TEAM</span>
                          <span className="text-blue-300">{c.assignedTeam || "Pending Dispatch"}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[10px] block">CURRENT STATUS</span>
                          <span className="text-cyan-400 uppercase font-bold">{c.status}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: CONFIGURABLE SLA POLICIES */}
        {/* ============================================================ */}
        {activeTab === "policies" && (
          <div className="space-y-4 max-w-7xl mx-auto">
            <div className="flex justify-between items-center p-4 rounded-xl bg-slate-900/60 border border-slate-800">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-amber-400" />
                  Configurable Municipal SLA Policy Matrix
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Policies define expected resolution duration, warning & at-risk thresholds, and multi-tier escalation authorities.
                </p>
              </div>
              <button
                onClick={() => setShowAddPolicyModal(true)}
                className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-black text-xs font-bold shadow-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Configurable Policy
              </button>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/40 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-slate-800/80 text-slate-400 uppercase font-semibold border-b border-slate-700/60">
                    <tr>
                      <th className="px-4 py-3">Policy ID & Name</th>
                      <th className="px-4 py-3">Matching Scope</th>
                      <th className="px-4 py-3">Target Duration</th>
                      <th className="px-4 py-3">Thresholds</th>
                      <th className="px-4 py-3">Escalation Tiers</th>
                      <th className="px-4 py-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {policies.map(pol => (
                      <tr key={pol.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="px-4 py-3 font-sans">
                          <div className="font-bold text-white text-sm">{pol.name}</div>
                          <div className="font-mono text-[10px] text-slate-400">{pol.id}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{pol.description}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="space-y-1">
                            <div>
                              Dept: <span className="text-cyan-400 font-bold">{pol.departmentId}</span>
                            </div>
                            <div>
                              Category: <span className="text-slate-300">{pol.category}</span>
                            </div>
                            <div>
                              Severity: <span className="text-amber-400">{pol.severity}</span>
                            </div>
                            <div>
                              Jurisdiction: <span className="text-slate-400">{pol.jurisdiction}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-1 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300 font-bold text-sm">
                            {pol.targetResolutionHours} hours
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="space-y-1">
                            <span className="block text-yellow-300 text-[11px]">
                              Warning: {pol.warningThresholdPct}%
                            </span>
                            <span className="block text-amber-400 text-[11px]">
                              At Risk: {pol.atRiskThresholdPct}%
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="space-y-1">
                            {pol.escalationTiers?.map(tier => (
                              <div key={tier.tier} className="text-[11px]">
                                <span className="text-purple-400 font-bold">Tier {tier.tier}</span> (+{tier.triggerOffsetMinutes}m) →{" "}
                                <span className="text-slate-300">{tier.escalateToRole}</span>
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => handleTogglePolicy(pol.id)}
                            className="inline-flex items-center gap-1 transition-colors"
                          >
                            {pol.enabled ? (
                              <span className="flex items-center gap-1 text-emerald-400 font-semibold text-[11px]">
                                <ToggleRight className="w-5 h-5 text-emerald-400" />
                                Active
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-slate-500 font-semibold text-[11px]">
                                <ToggleLeft className="w-5 h-5 text-slate-500" />
                                Disabled
                              </span>
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: DEPARTMENT COMPLIANCE RANKINGS */}
        {/* ============================================================ */}
        {activeTab === "compliance" && (
          <div className="space-y-4 max-w-7xl mx-auto">
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                Municipal Department SLA Compliance Rankings
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Official compliance index measured by percentage of resolved and on-schedule active tickets.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {summary?.departmentCompliance.map(d => {
                const isHighCompliance = d.compliancePct >= 85;
                const isMediumCompliance = d.compliancePct >= 70;
                return (
                  <div
                    key={d.departmentId}
                    className="p-5 rounded-xl bg-slate-900/50 border border-slate-800 space-y-3"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-cyan-400" />
                          <h3 className="font-bold text-white text-sm">{d.departmentName}</h3>
                        </div>
                        <span className="font-mono text-[10px] text-slate-400 block mt-0.5">{d.departmentId}</span>
                      </div>
                      <span
                        className={`font-mono text-base font-bold px-2 py-0.5 rounded-lg border ${
                          isHighCompliance
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                            : isMediumCompliance
                            ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                            : "bg-rose-500/10 text-rose-400 border-rose-500/30"
                        }`}
                      >
                        {d.compliancePct}%
                      </span>
                    </div>

                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isHighCompliance
                            ? "bg-emerald-500"
                            : isMediumCompliance
                            ? "bg-amber-400"
                            : "bg-rose-500"
                        }`}
                        style={{ width: `${Math.min(d.compliancePct, 100)}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs font-mono text-slate-400 pt-2 border-t border-slate-800">
                      <div>
                        <span className="text-slate-500 block text-[10px]">ACTIVE TICKETS</span>
                        <span className="font-bold text-white">{d.activeCases}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">BREACHED / AT RISK</span>
                        <span className="font-bold text-rose-400">{d.breachedCases}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* MODAL: MANUAL ESCALATION */}
      {escalateModalCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Flame className="w-4 h-4 text-purple-400" />
                Escalate Case: {escalateModalCase.id}
              </h3>
              <button onClick={() => setEscalateModalCase(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400 block mb-1 font-semibold">Incident Title:</span>
                <p className="text-slate-200 font-semibold">{escalateModalCase.title}</p>
              </div>

              <div>
                <span className="text-slate-400 block mb-1 font-semibold">Current SLA Status:</span>
                <SlaBadge calculation={escalateModalCase.slaCalculation} />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Target Escalation Role / Officer</label>
                <input
                  type="text"
                  placeholder="e.g. Chief Engineer / Municipal Commissioner"
                  value={escalateRole}
                  onChange={e => setEscalateRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Mandatory Operational Justification *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="State operational grounds for administrative escalation..."
                  value={escalateReason}
                  onChange={e => setEscalateReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-800">
                <button
                  onClick={() => setEscalateModalCase(null)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                >
                  Cancel
                </button>
                <button
                  onClick={handleExecuteEscalation}
                  disabled={escalating || !escalateReason}
                  className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold"
                >
                  {escalating ? "Escalating..." : "Confirm Escalation"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD CONFIGURABLE POLICY */}
      {showAddPolicyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Plus className="w-4 h-4 text-amber-400" />
                Add Configurable SLA Policy
              </h3>
              <button onClick={() => setShowAddPolicyModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleCreatePolicy} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Policy Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Express Corridor High-Pressure Water Burst SLA"
                  value={newPolicy.name}
                  onChange={e => setNewPolicy({ ...newPolicy, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Target Department</label>
                  <select
                    value={newPolicy.departmentId}
                    onChange={e => setNewPolicy({ ...newPolicy, departmentId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                  >
                    <option value="*">* All Municipal Departments</option>
                    <option value="DEPT-FIRE">DEPT-FIRE (Fire & Disaster)</option>
                    <option value="DEPT-WATER">DEPT-WATER (Noida Jal Board)</option>
                    <option value="DEPT-ELEC">DEPT-ELEC (Power & Lighting)</option>
                    <option value="DEPT-CIVIL">DEPT-CIVIL (Roads & Works)</option>
                    <option value="DEPT-SANIT">DEPT-SANIT (Solid Waste)</option>
                    <option value="DEPT-TRAFFIC">DEPT-TRAFFIC (Traffic Command)</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Severity Match</label>
                  <select
                    value={newPolicy.severity}
                    onChange={e => setNewPolicy({ ...newPolicy, severity: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                  >
                    <option value="*">* All Severities</option>
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Target (Hours)</label>
                  <input
                    type="number"
                    min={1}
                    value={newPolicy.targetResolutionHours}
                    onChange={e => setNewPolicy({ ...newPolicy, targetResolutionHours: parseInt(e.target.value) || 24 })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Warning (%)</label>
                  <input
                    type="number"
                    min={10}
                    max={90}
                    value={newPolicy.warningThresholdPct}
                    onChange={e => setNewPolicy({ ...newPolicy, warningThresholdPct: parseInt(e.target.value) || 70 })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">At Risk (%)</label>
                  <input
                    type="number"
                    min={20}
                    max={99}
                    value={newPolicy.atRiskThresholdPct}
                    onChange={e => setNewPolicy({ ...newPolicy, atRiskThresholdPct: parseInt(e.target.value) || 85 })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddPolicyModal(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-black font-bold"
                >
                  Save Policy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SlaGovernanceHub;
