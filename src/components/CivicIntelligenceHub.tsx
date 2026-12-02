import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Brain,
  Sparkles,
  AlertTriangle,
  TrendingUp,
  Layers,
  MapPin,
  Clock,
  Building2,
  FileText,
  Shield,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Copy,
  Download,
  Flame,
  Activity,
  Zap,
  Droplets,
  Car
} from "lucide-react";
import {
  IncidentCluster,
  EmergingProblemAlert,
  RecurringInfrastructureHazard,
  PredictiveMaintenanceSignal,
  AuthorityBriefing
} from "../types";
import ProvenanceBadge from "./ProvenanceBadge";

export default function CivicIntelligenceHub() {
  const [activeTab, setActiveTab] = useState<"clusters" | "emerging" | "recurring" | "predictive" | "briefing">("emerging");
  const [loading, setLoading] = useState(false);

  // Macro Intelligence State
  const [clusters, setClusters] = useState<IncidentCluster[]>([]);
  const [emergingAlerts, setEmergingAlerts] = useState<EmergingProblemAlert[]>([]);
  const [recurringHazards, setRecurringHazards] = useState<RecurringInfrastructureHazard[]>([]);
  const [predictiveSignals, setPredictiveSignals] = useState<PredictiveMaintenanceSignal[]>([]);
  
  // Briefing State
  const [briefingRole, setBriefingRole] = useState<"Municipal Commissioner" | "Ward Councilor" | "Emergency Chief" | "Public Works Director">("Municipal Commissioner");
  const [briefingPeriod, setBriefingPeriod] = useState<string>("Past 24 Hours");
  const [briefing, setBriefing] = useState<AuthorityBriefing | null>(null);
  const [isGeneratingBriefing, setIsGeneratingBriefing] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchAllIntelligence = async () => {
    setLoading(true);
    try {
      const [clustersRes, emergingRes, recurringRes, predRes] = await Promise.all([
        fetch("/api/intelligence/clusters"),
        fetch("/api/intelligence/emerging-problems"),
        fetch("/api/intelligence/recurring-infrastructure"),
        fetch("/api/intelligence/predictive-maintenance"),
      ]);

      if (clustersRes.ok) setClusters(await clustersRes.json());
      if (emergingRes.ok) setEmergingAlerts(await emergingRes.json());
      if (recurringRes.ok) setRecurringHazards(await recurringRes.json());
      if (predRes.ok) setPredictiveSignals(await predRes.json());
    } catch (err) {
      console.error("Failed to load civic intelligence data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllIntelligence();
  }, []);

  const handleGenerateBriefing = async () => {
    setIsGeneratingBriefing(true);
    try {
      const res = await fetch("/api/intelligence/authority-briefing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: briefingRole, period: briefingPeriod }),
      });
      if (res.ok) {
        setBriefing(await res.json());
      }
    } catch (e) {
      console.error("Failed to generate authority briefing:", e);
    } finally {
      setIsGeneratingBriefing(false);
    }
  };

  const copyBriefingToClipboard = () => {
    if (!briefing) return;
    const text = `
NOIDA SECTOR 62 MUNICIPAL COMMAND CENTRE // OFFICIAL BRIEFING
Target: ${briefing.targetRole} | Period: ${briefing.reportingPeriod}
Generated At: ${new Date(briefing.generatedAt).toLocaleString("en-IN")}

EXECUTIVE SUMMARY:
${briefing.executiveSummary}

CRITICAL HIGHLIGHTS:
${briefing.criticalHighlights.map((h, i) => `${i + 1}. ${h}`).join("\n")}

EMERGING RISKS:
${briefing.emergingRisks.map((r, i) => `- ${r}`).join("\n")}

RECOMMENDED DECISIONS:
${briefing.recommendedDecisions.map((d, i) => `[Action ${i + 1}] ${d}`).join("\n")}
    `.trim();

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex-1 flex flex-col gap-5 p-6 bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-600/20 text-purple-400 border border-purple-500/30">
              <Brain className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="text-base font-extrabold font-display uppercase tracking-wider text-white flex items-center gap-2">
                <span>Civic Intelligence Hub</span>
                <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20">
                  AI WORKFLOW ENGINE
                </span>
              </h2>
              <p className="text-[11px] text-zinc-400 font-mono mt-0.5">
                Multi-layer macro analytics, predictive maintenance, spatial clustering, and executive briefing synthesis.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ProvenanceBadge provenance="AI-GENERATED" />
          <button
            onClick={fetchAllIntelligence}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-zinc-300 font-mono text-xs border border-white/10 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh Models</span>
          </button>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/5 pb-2 text-xs font-mono">
        <button
          onClick={() => setActiveTab("emerging")}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all cursor-pointer ${
            activeTab === "emerging"
              ? "bg-amber-500/15 border-amber-500/40 text-amber-300 font-bold"
              : "bg-black/30 border-white/5 text-zinc-400 hover:text-white"
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
          <span>Emerging Problems ({emergingAlerts.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("clusters")}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all cursor-pointer ${
            activeTab === "clusters"
              ? "bg-blue-500/15 border-blue-500/40 text-blue-300 font-bold"
              : "bg-black/30 border-white/5 text-zinc-400 hover:text-white"
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-blue-400" />
          <span>Incident Clusters ({clusters.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("recurring")}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all cursor-pointer ${
            activeTab === "recurring"
              ? "bg-red-500/15 border-red-500/40 text-red-300 font-bold"
              : "bg-black/30 border-white/5 text-zinc-400 hover:text-white"
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
          <span>Recurring Infrastructure ({recurringHazards.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("predictive")}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all cursor-pointer ${
            activeTab === "predictive"
              ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-bold"
              : "bg-black/30 border-white/5 text-zinc-400 hover:text-white"
          }`}
        >
          <Zap className="w-3.5 h-3.5 text-emerald-400" />
          <span>Predictive Maintenance ({predictiveSignals.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("briefing")}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all cursor-pointer ${
            activeTab === "briefing"
              ? "bg-purple-500/15 border-purple-500/40 text-purple-300 font-bold"
              : "bg-black/30 border-white/5 text-zinc-400 hover:text-white"
          }`}
        >
          <FileText className="w-3.5 h-3.5 text-purple-400" />
          <span>Authority Briefings</span>
        </button>
      </div>

      {/* TAB 1: EMERGING PROBLEMS */}
      {activeTab === "emerging" && (
        <div className="space-y-4">
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-xs text-amber-200/90 font-sans">
            <strong>Statistical Anomaly Detection:</strong> Algorithmic spike detection identifies localized clustering of complaints exceeding Sector-62 historical baseline volumes, indicating potential upstream trunk infrastructure failures.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {emergingAlerts.map((alert) => (
              <div
                key={alert.id}
                className="bg-black/40 border border-amber-500/20 hover:border-amber-500/40 rounded-2xl p-5 flex flex-col justify-between transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-amber-400 text-xs font-mono font-bold flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4" />
                      {alert.title}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      {alert.frequencySpikeRatio}x SPIKE
                    </span>
                  </div>

                  <p className="text-zinc-300 text-xs leading-relaxed font-sans mt-2">
                    {alert.conciseSummary}
                  </p>

                  <div className="mt-4 p-3 bg-slate-950/80 border border-white/5 rounded-xl space-y-2 text-[11px] font-mono">
                    <div className="text-zinc-400 flex justify-between">
                      <span>Affected Network:</span>
                      <span className="text-white font-bold">{alert.affectedInfrastructure}</span>
                    </div>
                    <div className="text-zinc-400 flex justify-between">
                      <span>Time Window / Cases:</span>
                      <span className="text-zinc-200">{alert.caseCount} cases in {alert.timeWindowHours}h</span>
                    </div>
                    <div className="pt-2 border-t border-white/5">
                      <span className="text-amber-400 font-bold block mb-0.5">Recommended Intervention:</span>
                      <p className="text-zinc-300 font-sans">{alert.recommendedIntervention}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-zinc-500">
                  <span>Confidence: {Math.round(alert.confidence * 100)}%</span>
                  <span className="text-amber-400">REQUIRES SUPERVISOR REVIEW</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: INCIDENT CLUSTERS */}
      {activeTab === "clusters" && (
        <div className="space-y-4">
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 text-xs text-blue-200/90 font-sans">
            <strong>Spatial-Temporal Corridor Aggregation:</strong> High-density incidents within 400m are aggregated into unified operational incident clusters to prevent duplicate department dispatch and coordinate multi-team remediation.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {clusters.map((cluster) => (
              <div
                key={cluster.id}
                className="bg-black/40 border border-blue-500/20 rounded-2xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-blue-400 text-xs font-mono font-bold flex items-center gap-1.5">
                      <Layers className="w-4 h-4" />
                      {cluster.name}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                      {cluster.activeCount} ACTIVE CASES
                    </span>
                  </div>

                  <p className="text-zinc-300 text-xs font-sans mt-2">
                    <strong>Root Cause Hypothesis:</strong> {cluster.rootCauseHypothesis}
                  </p>

                  <div className="mt-4 p-3 bg-slate-950/80 border border-white/5 rounded-xl text-[11px] font-mono space-y-1.5">
                    <div className="flex justify-between text-zinc-400">
                      <span>Coordinates:</span>
                      <span className="text-zinc-200">{cluster.centerLocation.lat.toFixed(4)}, {cluster.centerLocation.lng.toFixed(4)}</span>
                    </div>
                    <div className="flex justify-between text-zinc-400">
                      <span>Spatial Radius:</span>
                      <span className="text-zinc-200">~{cluster.radiusMeters}m Corridor</span>
                    </div>
                    <div className="flex justify-between text-zinc-400">
                      <span>Contained Case IDs:</span>
                      <span className="text-blue-400">{cluster.caseIds.join(", ")}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-zinc-500">
                  <span>Confidence: {Math.round(cluster.confidence * 100)}%</span>
                  <span className="text-blue-400">MACRO VECTOR READY</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: RECURRING INFRASTRUCTURE */}
      {activeTab === "recurring" && (
        <div className="space-y-4">
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-xs text-red-200/90 font-sans">
            <strong>Chronic Infrastructure Asset Analysis:</strong> Identifies public assets that suffer repeated breakdowns over a 90-day window, signaling that routine maintenance is economically wasteful and a capital engineering upgrade is required.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recurringHazards.map((hazard) => (
              <div
                key={hazard.id}
                className="bg-black/40 border border-red-500/25 rounded-2xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-red-400 text-xs font-mono font-bold flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4" />
                      {hazard.assetName}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-red-500/20 text-red-300 border border-red-500/30">
                      {hazard.incidentCountPast90Days} FAILURES IN 90D
                    </span>
                  </div>

                  <div className="mt-3 p-3 bg-slate-950/80 border border-white/5 rounded-xl space-y-2 text-[11px] font-mono">
                    <div className="text-zinc-400">
                      <span className="text-red-400 font-bold block">Chronic Failure Root Cause:</span>
                      <p className="text-zinc-300 font-sans mt-0.5">{hazard.chronicFailureReason}</p>
                    </div>

                    <div className="pt-2 border-t border-white/5 text-zinc-400">
                      <span className="text-emerald-400 font-bold block">Recommended Capital Engineering Solution:</span>
                      <p className="text-zinc-300 font-sans mt-0.5">{hazard.recommendedCapitalUpgrade}</p>
                    </div>

                    <div className="pt-2 border-t border-white/5 flex justify-between text-zinc-400">
                      <span>Cumulative Repair Drain:</span>
                      <span className="text-amber-400 font-bold">₹{hazard.totalRepairCostEstimated?.toLocaleString("en-IN")}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-zinc-500">
                  <span>Confidence: {Math.round(hazard.confidence * 100)}%</span>
                  <span className="text-red-400">CAPITAL UPGRADE RECOMMENDED</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: PREDICTIVE MAINTENANCE */}
      {activeTab === "predictive" && (
        <div className="space-y-4">
          <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 text-xs text-emerald-200/90 font-sans">
            <strong>Proactive Threat Mitigation:</strong> AI fuses real-time weather forecasts (humidity, rain, wind) with sensor pressure and traffic loads to issue advance work orders before infrastructure fails.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {predictiveSignals.map((signal) => (
              <div
                key={signal.id}
                className="bg-black/40 border border-emerald-500/20 rounded-2xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-emerald-400 text-xs font-mono font-bold flex items-center gap-1.5">
                      <Zap className="w-4 h-4" />
                      {String(signal.assetType || "ASSET").replace(/_/g, " ")}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      {signal.leadTimeDays} DAYS LEAD TIME
                    </span>
                  </div>

                  <div className="mt-3 p-3 bg-slate-950/80 border border-white/5 rounded-xl space-y-2 text-[11px] font-mono">
                    <div>
                      <span className="text-zinc-400 block">Telemetry Trigger:</span>
                      <p className="text-zinc-300 font-sans text-xs mt-0.5">{signal.triggerTelemetry}</p>
                    </div>

                    <div className="pt-2 border-t border-white/5">
                      <span className="text-emerald-400 font-bold block">Pre-emptive Maintenance Action:</span>
                      <p className="text-zinc-200 font-sans mt-0.5">{signal.recommendedAction}</p>
                    </div>

                    <div className="pt-2 border-t border-white/5">
                      <span className="text-red-400 font-bold block">Consequence if Ignored:</span>
                      <p className="text-zinc-400 font-sans text-[10px] mt-0.5">{signal.projectedFailureIfUnattended}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-zinc-500">
                  <span>Risk Factor: {signal.riskFactor}/100</span>
                  <span className="text-emerald-400">PROACTIVE ACTION STAGED</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: AUTHORITY BRIEFINGS */}
      {activeTab === "briefing" && (
        <div className="space-y-5">
          {/* Briefing Generator Controls */}
          <div className="bg-black/40 border border-white/10 rounded-2xl p-5 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
              <div>
                <label className="text-[10px] font-mono text-zinc-500 uppercase block mb-1">Target Authority</label>
                <select
                  value={briefingRole}
                  onChange={(e: any) => setBriefingRole(e.target.value)}
                  className="bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-purple-500"
                >
                  <option value="Municipal Commissioner">Municipal Commissioner</option>
                  <option value="Ward Councilor">Ward Councilor</option>
                  <option value="Emergency Chief">Emergency Response Chief</option>
                  <option value="Public Works Director">Public Works Director</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-mono text-zinc-500 uppercase block mb-1">Reporting Window</label>
                <select
                  value={briefingPeriod}
                  onChange={(e) => setBriefingPeriod(e.target.value)}
                  className="bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-purple-500"
                >
                  <option value="Past 24 Hours">Past 24 Hours</option>
                  <option value="Past 7 Days">Past 7 Days</option>
                  <option value="Current Operational Shift">Current Operational Shift (08:00 - 16:00)</option>
                </select>
              </div>
            </div>

            <button
              onClick={handleGenerateBriefing}
              disabled={isGeneratingBriefing}
              className="w-full md:w-auto flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold px-5 py-2.5 rounded-xl text-xs font-mono transition-all cursor-pointer shadow-lg shadow-purple-600/20"
            >
              {isGeneratingBriefing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{isGeneratingBriefing ? "Synthesizing Briefing..." : "Generate Official Briefing"}</span>
            </button>
          </div>

          {/* Rendered Briefing Document */}
          {briefing && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-slate-950 border border-purple-500/30 rounded-2xl p-6 font-sans space-y-5 relative shadow-2xl"
            >
              <div className="flex items-start justify-between border-b border-white/10 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono bg-purple-500/20 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded font-bold uppercase">
                      OFFICIAL SITUATION REPORT
                    </span>
                    <span className="text-[10px] text-zinc-500 font-mono">
                      Generated: {new Date(briefing.generatedAt).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white mt-1">
                    Situation Briefing: {briefing.targetRole}
                  </h3>
                  <span className="text-xs text-zinc-400 font-mono">Scope: {briefing.reportingPeriod} // Sector 62 & NH-24 Core</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={copyBriefingToClipboard}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-zinc-300 text-xs font-mono border border-white/10 transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copied ? "Copied!" : "Copy Report"}</span>
                  </button>
                </div>
              </div>

              {/* Executive Summary */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider block">Executive Summary</span>
                <p className="text-xs text-zinc-200 leading-relaxed bg-black/40 p-3.5 rounded-xl border border-white/5 font-serif">
                  {briefing.executiveSummary}
                </p>
              </div>

              {/* Highlights & Emerging Risks in 2 cols */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 bg-black/40 p-4 rounded-xl border border-white/5">
                  <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Critical Operational Highlights
                  </span>
                  <ul className="space-y-1.5 text-xs text-zinc-300 list-disc pl-4 font-sans">
                    {briefing.criticalHighlights.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2 bg-black/40 p-4 rounded-xl border border-white/5">
                  <span className="text-[10px] font-mono text-amber-400 uppercase font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" /> Identified Vulnerabilities & Risks
                  </span>
                  <ul className="space-y-1.5 text-xs text-zinc-300 list-disc pl-4 font-sans">
                    {briefing.emergingRisks.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Department SLA Scorecard */}
              <div className="space-y-2">
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider block">Department SLA Scorecard</span>
                <div className="border border-white/5 rounded-xl overflow-hidden divide-y divide-white/5 text-xs font-mono">
                  {briefing.departmentPerformance.map((dp, i) => (
                    <div key={i} className="p-3 bg-black/30 flex justify-between items-center">
                      <span className="text-white font-bold">{dp.department}</span>
                      <div className="flex items-center gap-4 text-[11px]">
                        <span className="text-zinc-400">{dp.activeCases} active</span>
                        <span className={dp.breachedSlaCases > 0 ? "text-red-400 font-bold" : "text-emerald-400"}>
                          {dp.breachedSlaCases} SLA breached
                        </span>
                        <span className="text-zinc-500">avg {dp.avgResolutionHours}h resolution</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recommended Strategic Decisions */}
              <div className="space-y-2 bg-purple-500/10 border border-purple-500/25 p-4 rounded-xl">
                <span className="text-[10px] font-mono text-purple-300 uppercase font-bold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Action Items for Authority Approval
                </span>
                <ul className="space-y-1.5 text-xs text-zinc-200 font-sans pl-4 list-decimal">
                  {briefing.recommendedDecisions.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
}
