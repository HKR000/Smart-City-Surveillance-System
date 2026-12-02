import React, { useState, useEffect } from "react";
import {
  GitMerge,
  ShieldAlert,
  Sliders,
  PlayCircle,
  FileText,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Building2,
  Users,
  User,
  ChevronRight,
  RefreshCw,
  Info,
  Layers,
  ArrowRight,
  Clock,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Plus
} from "lucide-react";
import {
  CivicHierarchyPayload,
  RoutingRule,
  ForbiddenPairing,
  RoutingResolution,
  RoutingValidationResult,
  ResponsibilityAuditRecord,
  CaseCategory,
  CaseSeverity,
  CivicDepartment,
  CivicTeam,
  CivicWorker
} from "../types";

export const RoutingGovernanceHub: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"hierarchy" | "rules" | "simulator" | "audit">("hierarchy");
  const [loading, setLoading] = useState<boolean>(true);
  const [hierarchy, setHierarchy] = useState<CivicHierarchyPayload | null>(null);
  const [rules, setRules] = useState<RoutingRule[]>([]);
  const [forbiddenPairings, setForbiddenPairings] = useState<ForbiddenPairing[]>([]);
  const [auditLedger, setAuditLedger] = useState<ResponsibilityAuditRecord[]>([]);

  // Simulation State
  const [simCategory, setSimCategory] = useState<CaseCategory>("STREETLIGHT");
  const [simWard, setSimWard] = useState<string>("WARD-15");
  const [simSeverity, setSimSeverity] = useState<CaseSeverity>("CRITICAL");
  const [simQueueType, setSimQueueType] = useState<string>("HIGH_PRIORITY_DISPATCH");
  const [simAiDepartment, setSimAiDepartment] = useState<string>("");
  const [simManualDept, setSimManualDept] = useState<string>("");
  const [simManualTeam, setSimManualTeam] = useState<string>("");
  const [simResult, setSimResult] = useState<{
    resolution?: RoutingResolution;
    validation?: RoutingValidationResult;
    executionTrace?: string[];
  } | null>(null);
  const [simulating, setSimulating] = useState<boolean>(false);

  // New Rule Form State
  const [showAddRuleModal, setShowAddRuleModal] = useState<boolean>(false);
  const [newRule, setNewRule] = useState<Partial<RoutingRule>>({
    name: "",
    priority: 50,
    isActive: true,
    condition: {
      categories: ["STREETLIGHT"],
      severities: ["CRITICAL", "HIGH"],
      isEmergency: false
    },
    action: {
      departmentId: "DEPT-ELEC",
      teamId: "TEAM-ELEC-NORTH",
      queueType: "HIGH_PRIORITY_DISPATCH",
      slaHours: 4,
      escalationDepartmentId: "DEPT-ELEC"
    }
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [hierRes, rulesRes, pairingsRes, auditRes] = await Promise.all([
        fetch("/api/routing/hierarchy"),
        fetch("/api/routing/rules"),
        fetch("/api/routing/forbidden-pairings"),
        fetch("/api/routing/audit")
      ]);

      if (hierRes.ok) setHierarchy(await hierRes.json());
      if (rulesRes.ok) setRules(await rulesRes.json());
      if (pairingsRes.ok) setForbiddenPairings(await pairingsRes.json());
      if (auditRes.ok) setAuditLedger(await auditRes.json());
    } catch (err) {
      console.error("Failed to load routing governance data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleRule = async (ruleId: string, currentStatus: boolean) => {
    try {
      const res = await fetch(`/api/routing/rules/${ruleId}/toggle`, { credentials: "omit", method: "PATCH" });
      if (res.ok) {
        setRules(prev =>
          prev.map(r => (r.id === ruleId ? { ...r, isActive: !currentStatus } : r))
        );
      }
    } catch (err) {
      console.error("Failed to toggle rule:", err);
    }
  };

  const handleRunSimulation = async (isIllegalTest = false) => {
    setSimulating(true);
    try {
      const payload: any = {
        category: isIllegalTest ? "STREETLIGHT" : simCategory,
        wardId: isIllegalTest ? "WARD-15" : simWard,
        severity: isIllegalTest ? "LOW" : simSeverity,
        source: "GOVERNANCE_SIMULATOR",
        aiRecommendation: simAiDepartment ? { departmentId: simAiDepartment, confidence: 0.88 } : undefined
      };

      if (isIllegalTest) {
        // Deliberately test illegal assignment: Streetlight -> Water Department
        payload.proposedDepartmentId = "DEPT-WATER";
        payload.proposedTeamId = "TEAM-WATER-DRAIN";
        payload.queueType = "SCHEDULED_MAINTENANCE";
      } else if (simManualDept) {
        payload.proposedDepartmentId = simManualDept;
        payload.proposedTeamId = simManualTeam || undefined;
        payload.queueType = simQueueType;
      }

      const res = await fetch("/api/routing/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const data = await res.json();
        setSimResult(data);
      }
    } catch (err) {
      console.error("Simulation failed:", err);
    } finally {
      setSimulating(false);
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRule.name || !newRule.action?.departmentId) return;

    try {
      const res = await fetch("/api/routing/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newRule)
      });

      if (res.ok) {
        setShowAddRuleModal(false);
        fetchData();
      }
    } catch (err) {
      console.error("Failed to create rule:", err);
    }
  };

  // Selected hierarchy node for drilldown
  const [selectedDeptId, setSelectedDeptId] = useState<string>("DEPT-ELEC");

  const activeDepartment = hierarchy?.departments?.find(d => d.id === selectedDeptId);
  const departmentTeams = hierarchy?.teams?.filter(t => t.departmentId === selectedDeptId) || [];

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* Top Banner & Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900/90 to-cyan-950/40 border-b border-slate-800/80 px-6 py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shadow-inner">
              <GitMerge className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white">
                  Deterministic Responsibility & Routing Engine
                </h1>
                <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  GOVERNED ACTIVE
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Multi-tier Civic Hierarchy (City → Zone → Ward → Department → Team → Worker) • Deterministic Barriers • Complete Audit Trail
              </p>
            </div>
          </div>
        </div>

        {/* Global Stats Counter */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-800/50 border border-slate-700/60 rounded-lg px-3 py-1.5 text-xs">
            <Building2 className="w-4 h-4 text-cyan-400" />
            <span className="text-slate-400">Departments:</span>
            <span className="font-bold text-white">{hierarchy?.departments?.length || 0}</span>
          </div>
          <div className="flex items-center gap-2 bg-slate-800/50 border border-slate-700/60 rounded-lg px-3 py-1.5 text-xs">
            <Users className="w-4 h-4 text-blue-400" />
            <span className="text-slate-400">Active Teams:</span>
            <span className="font-bold text-white">{hierarchy?.teams?.length || 0}</span>
          </div>
          <div className="flex items-center gap-2 bg-slate-800/50 border border-slate-700/60 rounded-lg px-3 py-1.5 text-xs">
            <ShieldAlert className="w-4 h-4 text-rose-400" />
            <span className="text-slate-400">Barriers:</span>
            <span className="font-bold text-rose-400">{forbiddenPairings.length} Hard Guards</span>
          </div>
          <button
            onClick={fetchData}
            disabled={loading}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 transition-colors"
            title="Refresh Routing Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-cyan-400" : ""}`} />
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-800 bg-slate-900/40 text-sm">
        <button
          onClick={() => setActiveTab("hierarchy")}
          className={`flex items-center gap-2 px-4 py-2.5 font-medium border-b-2 transition-colors ${
            activeTab === "hierarchy"
              ? "border-cyan-400 text-cyan-400 bg-cyan-500/5"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Hierarchy & Workloads</span>
          <span className="px-1.5 py-0.5 text-[10px] rounded bg-slate-800 text-slate-400">
            {hierarchy?.city.name || "Noida"}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("rules")}
          className={`flex items-center gap-2 px-4 py-2.5 font-medium border-b-2 transition-colors ${
            activeTab === "rules"
              ? "border-cyan-400 text-cyan-400 bg-cyan-500/5"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Configurable Rule Matrix</span>
          <span className="px-1.5 py-0.5 text-[10px] rounded bg-cyan-500/20 text-cyan-300 font-mono">
            {rules.length} Rules
          </span>
        </button>

        <button
          onClick={() => setActiveTab("simulator")}
          className={`flex items-center gap-2 px-4 py-2.5 font-medium border-b-2 transition-colors ${
            activeTab === "simulator"
              ? "border-cyan-400 text-cyan-400 bg-cyan-500/5"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <PlayCircle className="w-4 h-4" />
          <span>Routing & Barrier Simulator</span>
          <span className="px-1.5 py-0.5 text-[10px] rounded bg-emerald-500/20 text-emerald-300">
            Live Test
          </span>
        </button>

        <button
          onClick={() => setActiveTab("audit")}
          className={`flex items-center gap-2 px-4 py-2.5 font-medium border-b-2 transition-colors ${
            activeTab === "audit"
              ? "border-cyan-400 text-cyan-400 bg-cyan-500/5"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Responsibility Audit Ledger</span>
          <span className="px-1.5 py-0.5 text-[10px] rounded bg-purple-500/20 text-purple-300">
            {auditLedger.length} Records
          </span>
        </button>
      </div>

      {/* Tab Content Area */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* ============================================================ */}
        {/* TAB 1: HIERARCHY & WORKLOADS */}
        {/* ============================================================ */}
        {activeTab === "hierarchy" && (
          <div className="space-y-6 max-w-7xl mx-auto">
            {/* Model Architecture Breadcrumbs */}
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs md:text-sm font-medium text-slate-300 overflow-x-auto py-1">
                <span className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-cyan-300 font-semibold flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" />
                  City: {hierarchy?.city.name || "Noida"}
                </span>
                <ChevronRight className="w-4 h-4 text-slate-600 shrink-0" />
                <span className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-slate-200">
                  {hierarchy?.zones?.length || 4} Zones
                </span>
                <ChevronRight className="w-4 h-4 text-slate-600 shrink-0" />
                <span className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-slate-200">
                  {hierarchy?.wards?.length || 5} Wards
                </span>
                <ChevronRight className="w-4 h-4 text-slate-600 shrink-0" />
                <span className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-blue-300 font-semibold">
                  {hierarchy?.departments?.length || 6} Departments
                </span>
                <ChevronRight className="w-4 h-4 text-slate-600 shrink-0" />
                <span className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-indigo-300">
                  {hierarchy?.teams?.length || 9} Teams
                </span>
                <ChevronRight className="w-4 h-4 text-slate-600 shrink-0" />
                <span className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-emerald-300 font-semibold">
                  {hierarchy?.workers?.length || 9} Field Officers
                </span>
              </div>
              <div className="hidden lg:flex items-center gap-2 text-xs text-slate-400">
                <Info className="w-4 h-4 text-cyan-400" />
                <span>Deterministic binding: Teams only operate in designated wards</span>
              </div>
            </div>

            {/* Split Screen: Department List + Team/Worker Drilldown */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Departments Column */}
              <div className="lg:col-span-4 space-y-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-cyan-400" />
                  MUNICIPAL DEPARTMENTS ({hierarchy?.departments.length || 0})
                </h2>
                <div className="space-y-2">
                  {(hierarchy?.departments || []).map(dept => {
                    const isSelected = dept.id === selectedDeptId;
                    const deptTeamCount = (hierarchy?.teams || []).filter(t => t.departmentId === dept.id).length;
                    return (
                      <div
                        key={dept.id}
                        onClick={() => setSelectedDeptId(dept.id)}
                        className={`p-4 rounded-xl border transition-all cursor-pointer ${
                          isSelected
                            ? "bg-slate-900 border-cyan-500/50 shadow-lg shadow-cyan-950/20 ring-1 ring-cyan-500/30"
                            : "bg-slate-900/40 border-slate-800/80 hover:bg-slate-900/80 hover:border-slate-700"
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-white text-sm">{dept.name}</span>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                                {dept.code}
                              </span>
                            </div>
                            <div className="text-xs text-slate-400 mt-1">
                              Head: <span className="text-slate-300">{dept.headOfDepartment}</span>
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold rounded-full uppercase ${
                              dept.status === "ACTIVE"
                                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                            }`}
                          >
                            {dept.status || "ACTIVE"}
                          </span>
                        </div>

                        {/* Covered Categories */}
                        <div className="mt-3 flex flex-wrap gap-1">
                          {(dept.categorySpecializations || []).map(cat => (
                            <span
                              key={cat}
                              className="px-1.5 py-0.5 text-[10px] rounded bg-slate-800/80 text-cyan-300 border border-slate-700/60"
                            >
                              {cat}
                            </span>
                          ))}
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-400">
                          <span>{deptTeamCount} Active Teams</span>
                          <span className="text-cyan-400 flex items-center gap-1 font-medium">
                            Inspect Teams <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Department Teams & Field Officers Column */}
              <div className="lg:col-span-8 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <Users className="w-4 h-4 text-blue-400" />
                    TEAMS UNDER {activeDepartment?.name || "SELECTED DEPARTMENT"}
                  </h2>
                  <span className="text-xs text-slate-400">
                    Jurisdiction, Workload Capacity & Assigned Workers
                  </span>
                </div>

                {departmentTeams.length === 0 ? (
                  <div className="p-8 rounded-xl bg-slate-900/30 border border-slate-800 text-center text-slate-400">
                    No teams configured under this department.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {departmentTeams.map(team => {
                      const teamWorkers = (hierarchy?.workers || []).filter(w => w.teamId === team.id);
                      const workloadPct = Math.round((team.currentWorkload / team.maxConcurrentCapacity) * 100);
                      const isHighLoad = workloadPct >= 80;

                      return (
                        <div
                          key={team.id}
                          className="p-5 rounded-xl bg-slate-900/50 border border-slate-800 space-y-4 hover:border-slate-700 transition-colors"
                        >
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-white text-base">{team.name}</span>
                                <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                  {team.id}
                                </span>
                              </div>
                              <p className="text-xs text-slate-400 mt-1">Lead: {team.leadName}</p>
                            </div>

                            <div className="flex items-center gap-3">
                              <span
                                className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                                  team.availabilityStatus === "AVAILABLE"
                                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                    : team.availabilityStatus === "DISPATCHED"
                                    ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                                    : "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                                }`}
                              >
                                {team.availabilityStatus}
                              </span>
                            </div>
                          </div>

                          {/* Workload Progress Bar */}
                          <div>
                            <div className="flex justify-between items-center text-xs mb-1.5">
                              <span className="text-slate-400">Active Workload Capacity</span>
                              <span className={`font-mono font-bold ${isHighLoad ? "text-amber-400" : "text-emerald-400"}`}>
                                {team.currentWorkload} / {team.maxConcurrentCapacity} cases ({workloadPct}%)
                              </span>
                            </div>
                            <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                              <div
                                className={`h-full transition-all duration-300 rounded-full ${
                                  isHighLoad
                                    ? "bg-gradient-to-r from-amber-500 to-rose-500"
                                    : "bg-gradient-to-r from-cyan-500 to-blue-500"
                                }`}
                                style={{ width: `${Math.min(workloadPct, 100)}%` }}
                              />
                            </div>
                          </div>

                          {/* Jurisdiction & Specializations */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 text-xs border-t border-slate-800/70">
                            <div>
                              <span className="text-slate-400 block mb-1">Assigned Jurisdictions:</span>
                              <div className="flex flex-wrap gap-1">
                                {(team.assignedWards || []).map(wardId => {
                                  const ward = (hierarchy?.wards || []).find(w => w.id === wardId);
                                  return (
                                    <span
                                      key={wardId}
                                      className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 font-mono text-[11px]"
                                    >
                                      {ward ? `${ward.name} (${ward.id})` : wardId}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>

                            <div>
                              <span className="text-slate-400 block mb-1">Specializations:</span>
                              <div className="flex flex-wrap gap-1">
                                {(team.specializations || []).map(spec => (
                                  <span
                                    key={spec}
                                    className="px-2 py-0.5 rounded bg-cyan-950/40 border border-cyan-800/40 text-cyan-300 text-[11px]"
                                  >
                                    {spec}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Field Workers roster */}
                          <div className="pt-2 border-t border-slate-800/70">
                            <span className="text-xs text-slate-400 block mb-2 font-medium">
                              Field Officers in Team ({teamWorkers.length}):
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {teamWorkers.map(worker => (
                                <div
                                  key={worker.id}
                                  className="flex items-center justify-between p-2 rounded-lg bg-slate-800/50 border border-slate-700/60 text-xs"
                                >
                                  <div className="flex items-center gap-2">
                                    <User className="w-3.5 h-3.5 text-slate-400" />
                                    <div>
                                      <div className="font-semibold text-slate-200">{worker.name}</div>
                                      <div className="text-[10px] text-slate-400">{worker.role}</div>
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <span className="text-[10px] font-mono text-cyan-400 block">
                                      {worker.activeCasesCount} active
                                    </span>
                                    <span className="text-[9px] text-slate-500">{worker.phone}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: CONFIGURABLE RULE MATRIX */}
        {/* ============================================================ */}
        {activeTab === "rules" && (
          <div className="space-y-6 max-w-7xl mx-auto">
            {/* Header with Add Rule Button */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-4 rounded-xl bg-slate-900/60 border border-slate-800">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-cyan-400" />
                  Deterministic Routing Matrix (Priority Ordered)
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Rules are evaluated sequentially from highest priority to lowest. First matching deterministic rule sets target authority.
                </p>
              </div>
              <button
                onClick={() => setShowAddRuleModal(true)}
                className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-lg shadow-cyan-950/50 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Configurable Rule
              </button>
            </div>

            {/* Rules Table */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-800/80 text-slate-400 uppercase font-semibold border-b border-slate-700/60">
                    <tr>
                      <th className="px-4 py-3">Priority</th>
                      <th className="px-4 py-3">Rule Name & Code</th>
                      <th className="px-4 py-3">Matching Condition</th>
                      <th className="px-4 py-3">Deterministic Target (Dept & Team)</th>
                      <th className="px-4 py-3">Queue & SLA</th>
                      <th className="px-4 py-3 text-center">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {rules.map(rule => (
                      <tr key={rule.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="px-4 py-3 font-mono font-bold text-cyan-400">
                          #{rule.priority}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-200 text-sm">{rule.name}</div>
                          <div className="font-mono text-[10px] text-slate-400">{rule.id}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="space-y-1">
                            {rule.condition.isEmergency && (
                              <span className="inline-block px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 font-bold text-[10px] border border-rose-500/30 mr-1">
                                EMERGENCY ONLY
                              </span>
                            )}
                            <div className="flex flex-wrap gap-1">
                              {rule.condition.categories?.map(cat => (
                                <span
                                  key={cat}
                                  className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]"
                                >
                                  {cat}
                                </span>
                              ))}
                            </div>
                            {rule.condition.wards && (
                              <div className="text-[10px] text-slate-400">
                                Wards: {rule.condition.wards.join(", ")}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-300">
                            Dept: <span className="text-cyan-400">{rule.action.departmentId}</span>
                          </div>
                          {rule.action.teamId && (
                            <div className="text-slate-400 text-[11px]">
                              Team: <span className="text-blue-400 font-mono">{rule.action.teamId}</span>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-mono text-[10px] border border-slate-700 block w-fit mb-1">
                            {rule.action.queueType}
                          </span>
                          <span className="text-slate-400 text-[11px]">
                            SLA: <span className="text-white font-bold">{rule.action.slaHours}h</span>
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => handleToggleRule(rule.id, rule.isActive)}
                            className="inline-flex items-center gap-1 transition-colors"
                          >
                            {rule.isActive ? (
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
                        <td className="px-4 py-3 text-right">
                          <span className="text-[10px] text-slate-500 font-mono">Configured</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Forbidden Municipal Pairings Guard Box */}
            <div className="p-5 rounded-xl bg-gradient-to-br from-rose-950/20 via-slate-900 to-slate-900 border border-rose-900/40 space-y-3">
              <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
                <ShieldAlert className="w-4 h-4" />
                MUNICIPAL IMPOSSIBLE ASSIGNMENT BARRIERS ({forbiddenPairings.length} ENFORCED)
              </div>
              <p className="text-xs text-slate-400">
                These constraints are statically locked by city charter. Any AI advisory or manual operator input violating these pairings will be immediately rejected.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                {forbiddenPairings.map((pairing, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg bg-slate-900/80 border border-rose-900/30 text-xs space-y-1.5"
                  >
                    <div className="flex items-center gap-1.5 text-rose-400 font-semibold">
                      <XCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{pairing.category} ⇸ {pairing.departmentId}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      {pairing.justification}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: LIVE ROUTING & BARRIER SIMULATOR */}
        {/* ============================================================ */}
        {activeTab === "simulator" && (
          <div className="space-y-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <PlayCircle className="w-5 h-5 text-cyan-400" />
                Live Routing & Barrier Sandbox
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Simulate deterministic routing decisions, AI advisory validation, or deliberately trigger municipal barriers (such as routing a streetlight complaint to Jal Board).
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Simulator Input Form */}
              <div className="lg:col-span-5 p-5 rounded-xl bg-slate-900/50 border border-slate-800 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-cyan-400" />
                  INCIDENT PARAMETERS
                </h3>

                {/* Category */}
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">
                    Civic Incident Category
                  </label>
                  <select
                    value={simCategory}
                    onChange={e => setSimCategory(e.target.value as CaseCategory)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white text-xs focus:ring-1 focus:ring-cyan-500"
                  >
                    <option value="STREETLIGHT">STREETLIGHT (Electrical)</option>
                    <option value="WATER_LEAKAGE">WATER_LEAKAGE (Jal Board)</option>
                    <option value="POTHOLE">POTHOLE (Civil Works)</option>
                    <option value="GARBAGE_OVERFLOW">GARBAGE_OVERFLOW (Sanitation)</option>
                    <option value="SEWAGE_OVERFLOW">SEWAGE_OVERFLOW (Jal Board)</option>
                    <option value="TREE_FALL">TREE_FALL (Horticulture)</option>
                    <option value="TRAFFIC_SIGNAL">TRAFFIC_SIGNAL (Traffic)</option>
                    <option value="ILLEGAL_PARKING">ILLEGAL_PARKING (Traffic)</option>
                    <option value="ILLEGAL_CONSTRUCTION">ILLEGAL_CONSTRUCTION (Enforcement)</option>
                    <option value="ROAD_DAMAGE">ROAD_DAMAGE (Civil Works)</option>
                  </select>
                </div>

                {/* Ward */}
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">
                    Geographic Location / Ward
                  </label>
                  <select
                    value={simWard}
                    onChange={e => setSimWard(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white text-xs focus:ring-1 focus:ring-cyan-500"
                  >
                    {hierarchy?.wards.map(ward => (
                      <option key={ward.id} value={ward.id}>
                        {ward.name} ({ward.id}) - Zone: {ward.zoneId}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Severity */}
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">
                    Severity Level
                  </label>
                  <select
                    value={simSeverity}
                    onChange={e => setSimSeverity(e.target.value as CaseSeverity)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white text-xs focus:ring-1 focus:ring-cyan-500"
                  >
                    <option value="CRITICAL">CRITICAL (Immediate dispatch)</option>
                    <option value="HIGH">HIGH (Priority queue)</option>
                    <option value="MEDIUM">MEDIUM (Standard workflow)</option>
                    <option value="LOW">LOW (Scheduled inspection)</option>
                  </select>
                </div>

                {/* Optional Manual Target (to test barriers) */}
                <div className="pt-3 border-t border-slate-800">
                  <span className="text-xs font-semibold text-slate-300 block mb-2">
                    Proposed Manual / Override Assignment (Optional)
                  </span>
                  <div className="space-y-2">
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Department</label>
                      <select
                        value={simManualDept}
                        onChange={e => {
                          setSimManualDept(e.target.value);
                          setSimManualTeam("");
                        }}
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white text-xs"
                      >
                        <option value="">-- Let Deterministic Rules Route --</option>
                        {hierarchy?.departments.map(d => (
                          <option key={d.id} value={d.id}>
                            {d.name} ({d.id})
                          </option>
                        ))}
                      </select>
                    </div>

                    {simManualDept && (
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Team</label>
                        <select
                          value={simManualTeam}
                          onChange={e => setSimManualTeam(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white text-xs"
                        >
                          <option value="">-- Auto-select eligible team --</option>
                          {hierarchy?.teams
                            .filter(t => t.departmentId === simManualDept)
                            .map(t => (
                              <option key={t.id} value={t.id}>
                                {t.name} (Load: {t.currentWorkload}/{t.maxConcurrentCapacity})
                              </option>
                            ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>

                {/* AI Recommendation Simulation */}
                <div className="pt-2">
                  <label className="text-[11px] text-slate-400 block mb-1 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                    Simulated AI Advisory Recommendation
                  </label>
                  <select
                    value={simAiDepartment}
                    onChange={e => setSimAiDepartment(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-purple-300 text-xs"
                  >
                    <option value="">No AI recommendation</option>
                    {hierarchy?.departments.map(d => (
                      <option key={d.id} value={d.id}>
                        Recommend {d.name} (88% confidence)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Action Buttons */}
                <div className="pt-3 space-y-2">
                  <button
                    onClick={() => handleRunSimulation(false)}
                    disabled={simulating}
                    className="w-full py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 shadow-lg shadow-cyan-950/40"
                  >
                    <PlayCircle className="w-4 h-4" />
                    {simulating ? "Evaluating Matrix..." : "Evaluate Deterministic Routing"}
                  </button>

                  <button
                    onClick={() => handleRunSimulation(true)}
                    disabled={simulating}
                    className="w-full py-2 rounded-lg bg-rose-950/40 hover:bg-rose-900/50 border border-rose-800/50 text-rose-300 font-semibold text-xs transition-colors flex items-center justify-center gap-2"
                  >
                    <ShieldAlert className="w-4 h-4 text-rose-400" />
                    Deliberately Test Impossible Barrier (Streetlight → Jal Board)
                  </button>
                </div>
              </div>

              {/* Simulation Result Output */}
              <div className="lg:col-span-7 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ROUTING DECISION & VALIDATION BARRIER TRACE
                </h3>

                {!simResult ? (
                  <div className="p-12 rounded-xl bg-slate-900/30 border border-dashed border-slate-800 text-center text-slate-500 flex flex-col items-center justify-center gap-3">
                    <Sliders className="w-8 h-8 text-slate-600" />
                    <p className="text-xs">
                      Run the simulator or test an impossible assignment to inspect live deterministic evaluation.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Validation Barrier Result Card */}
                    <div
                      className={`p-4 rounded-xl border ${
                        simResult.validation?.allowed
                          ? "bg-emerald-950/20 border-emerald-500/30"
                          : "bg-rose-950/20 border-rose-500/30"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {simResult.validation?.allowed ? (
                          <>
                            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                            <span className="font-bold text-emerald-300 text-sm">
                              VALIDATION BARRIER: PASSED
                            </span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-5 h-5 text-rose-400" />
                            <span className="font-bold text-rose-300 text-sm">
                              VALIDATION BARRIER: REJECTED ({simResult.validation?.barrierViolated})
                            </span>
                          </>
                        )}
                      </div>
                      <p className="text-xs mt-1.5 text-slate-300 leading-relaxed">
                        {simResult.validation?.reason}
                      </p>
                    </div>

                    {/* Routing Resolution Card */}
                    {simResult.resolution && (
                      <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                        <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                          <span className="font-bold text-white text-sm">
                            Resolved Deterministic Assignment
                          </span>
                          <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-mono">
                            Rule: {simResult.resolution.matchedRuleId}
                          </span>
                        </div>

                        {/* Resolved Hierarchical Path */}
                        <div className="space-y-2 text-xs">
                          <div className="flex items-center justify-between py-1 border-b border-slate-800/40">
                            <span className="text-slate-400">Jurisdiction Hierarchy:</span>
                            <span className="font-mono text-cyan-400 font-semibold">
                              {simResult.resolution.zoneId} → {simResult.resolution.wardId}
                            </span>
                          </div>
                          <div className="flex items-center justify-between py-1 border-b border-slate-800/40">
                            <span className="text-slate-400">Assigned Department:</span>
                            <span className="font-semibold text-white">
                              {simResult.resolution.departmentName} ({simResult.resolution.departmentId})
                            </span>
                          </div>
                          <div className="flex items-center justify-between py-1 border-b border-slate-800/40">
                            <span className="text-slate-400">Assigned Field Team:</span>
                            <span className="font-semibold text-blue-300">
                              {simResult.resolution.teamName || "Auto-routed by Ward"}
                            </span>
                          </div>
                          <div className="flex items-center justify-between py-1 border-b border-slate-800/40">
                            <span className="text-slate-400">Assigned Field Officer:</span>
                            <span className="font-semibold text-emerald-300">
                              {simResult.resolution.workerName || "Available On-Duty Lead"}
                            </span>
                          </div>
                          <div className="flex items-center justify-between py-1 border-b border-slate-800/40">
                            <span className="text-slate-400">Queue & Target SLA:</span>
                            <span className="font-mono text-amber-300">
                              {simResult.resolution.queueType} ({simResult.resolution.slaHours} hours)
                            </span>
                          </div>
                          <div className="flex items-center justify-between py-1">
                            <span className="text-slate-400">AI Advisory Incorporated:</span>
                            <span className="font-semibold text-purple-300">
                              {simResult.resolution.aiAdvisoryIncorporated ? "Yes (Deterministic Match Validated)" : "No"}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Step-by-Step Execution Trace */}
                    {simResult.executionTrace && (
                      <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
                          Deterministic Step-by-Step Trace
                        </span>
                        <div className="space-y-1 font-mono text-[11px]">
                          {simResult.executionTrace.map((step, idx) => (
                            <div key={idx} className="flex items-start gap-2 text-slate-300">
                              <span className="text-cyan-500 font-bold shrink-0">{idx + 1}.</span>
                              <span>{step}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 4: RESPONSIBILITY AUDIT LEDGER */}
        {/* ============================================================ */}
        {activeTab === "audit" && (
          <div className="space-y-6 max-w-7xl mx-auto">
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex justify-between items-center">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <FileText className="w-5 h-5 text-cyan-400" />
                  Immutable Responsibility Chain of Custody
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Every assignment, transfer, or reassignment generates an immutable audit record logging actor, rationale, and authority hierarchy.
                </p>
              </div>
              <span className="text-xs text-slate-400 font-mono">
                Total Audit Records: {auditLedger.length}
              </span>
            </div>

            {auditLedger.length === 0 ? (
              <div className="p-12 rounded-xl bg-slate-900/30 border border-slate-800 text-center text-slate-400">
                No responsibility reassignments recorded yet.
              </div>
            ) : (
              <div className="space-y-3">
                {auditLedger.map(record => (
                  <div
                    key={record.id}
                    className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-colors space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-cyan-400 font-bold text-xs">
                          {record.caseId}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-mono">
                          {record.id}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{new Date(record.timestamp).toLocaleString()}</span>
                        <span>•</span>
                        <span className="text-slate-300 font-semibold">{record.actorName} ({record.actorRole})</span>
                      </div>
                    </div>

                    {/* Transition Route Visualizer */}
                    <div className="grid grid-cols-1 md:grid-cols-7 gap-3 items-center text-xs">
                      {/* From */}
                      <div className="md:col-span-3 p-3 rounded-lg bg-slate-800/40 border border-slate-700/50">
                        <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">
                          Previous Assignment
                        </span>
                        <div className="font-semibold text-slate-300">
                          {record.fromDepartmentId || "Unassigned"}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Team: {record.fromTeamId || "None"}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Officer: {record.fromWorkerId || "None"}
                        </div>
                      </div>

                      {/* Arrow */}
                      <div className="md:col-span-1 flex justify-center py-1">
                        <div className="p-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                          <ArrowRight className="w-4 h-4" />
                        </div>
                      </div>

                      {/* To */}
                      <div className="md:col-span-3 p-3 rounded-lg bg-cyan-950/20 border border-cyan-800/40">
                        <span className="text-[10px] text-cyan-400 uppercase font-bold block mb-1">
                          New Designated Assignment
                        </span>
                        <div className="font-bold text-white">
                          {record.toDepartmentId}
                        </div>
                        <div className="text-[11px] text-blue-300">
                          Team: {record.toTeamId || "Pending Team Dispatch"}
                        </div>
                        <div className="text-[10px] text-emerald-400">
                          Officer: {record.toWorkerId || "Unassigned"}
                        </div>
                      </div>
                    </div>

                    {/* Operational Justification */}
                    <div className="text-xs bg-slate-950/60 p-2.5 rounded-lg border border-slate-800 text-slate-300">
                      <span className="font-semibold text-slate-400">Operational Justification: </span>
                      {record.reason}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal: Add Configurable Rule */}
      {showAddRuleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Plus className="w-4 h-4 text-cyan-400" />
                Add Configurable Routing Rule
              </h3>
              <button
                onClick={() => setShowAddRuleModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateRule} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-medium block mb-1">Rule Name</label>
                <input
                  type="text"
                  required
                  value={newRule.name}
                  onChange={e => setNewRule({ ...newRule, name: e.target.value })}
                  placeholder="e.g. Express Sector 62 Electrical Fault Routing"
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-medium block mb-1">Priority (Higher = 1st)</label>
                  <input
                    type="number"
                    value={newRule.priority}
                    onChange={e => setNewRule({ ...newRule, priority: parseInt(e.target.value) || 10 })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-medium block mb-1">SLA Target (Hours)</label>
                  <input
                    type="number"
                    value={newRule.action?.slaHours}
                    onChange={e =>
                      setNewRule({
                        ...newRule,
                        action: { ...newRule.action!, slaHours: parseInt(e.target.value) || 24 }
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-medium block mb-1">Target Department</label>
                <select
                  value={newRule.action?.departmentId}
                  onChange={e =>
                    setNewRule({
                      ...newRule,
                      action: { ...newRule.action!, departmentId: e.target.value }
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                >
                  {hierarchy?.departments.map(d => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-300 font-medium block mb-1">Target Queue Type</label>
                <select
                  value={newRule.action?.queueType}
                  onChange={e =>
                    setNewRule({
                      ...newRule,
                      action: { ...newRule.action!, queueType: e.target.value as any }
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                >
                  <option value="HIGH_PRIORITY_DISPATCH">HIGH_PRIORITY_DISPATCH</option>
                  <option value="STANDARD_CIVIC_QUEUE">STANDARD_CIVIC_QUEUE</option>
                  <option value="EMERGENCY_IMMEDIATE">EMERGENCY_IMMEDIATE</option>
                  <option value="SCHEDULED_MAINTENANCE">SCHEDULED_MAINTENANCE</option>
                </select>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddRuleModal(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold"
                >
                  Save Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
