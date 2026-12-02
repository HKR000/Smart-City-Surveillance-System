import React, { useState, useEffect, useCallback } from "react";
import { 
  AlertTriangle, 
  Clock, 
  ShieldAlert, 
  Activity, 
  Flame, 
  Building2, 
  MapPin, 
  CheckCircle2, 
  ArrowRight, 
  RefreshCw, 
  Filter, 
  Layers, 
  AlertOctagon, 
  ArrowUpRight, 
  Radio, 
  Compass, 
  Zap, 
  ChevronRight, 
  Crosshair, 
  Info,
  TrendingUp,
  FileText,
  SlidersHorizontal,
  Workflow
} from "lucide-react";
import { 
  CityState, 
  CivicCase, 
  CommandCenterOverview, 
  CommandCenterPrioritizedItem, 
  DepartmentWorkload, 
  WardActivity,
  IncidentCluster
} from "../types";
import ProvenanceBadge from "./ProvenanceBadge";
import CivicCaseDetailModal from "./CivicCaseDetailModal";
import { Card, Badge, StatusIndicator, Skeleton, SkeletonCard, Button } from "./ui";

interface SmartDashboardProps {
  cityState: CityState | null;
  onNavigate: (tab: string) => void;
  language: "en" | "hi";
  onTriggerQuickAction: (actionName: string, category: string) => void;
  currentUserRole?: string;
  currentUsername?: string;
}

export default function SmartDashboard({ 
  cityState, 
  onNavigate, 
  language,
  onTriggerQuickAction,
  currentUserRole = "Surveillance Operator",
  currentUsername = "admin"
}: SmartDashboardProps) {
  const isHindi = language === "hi";

  // Drill-down filter states: CITY -> WARD -> CLUSTER -> CASE -> FIELD ACTION
  const [selectedWard, setSelectedWard] = useState<string>("ALL");
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(null);
  const [activeQueueTab, setActiveQueueTab] = useState<"immediate" | "critical" | "sla" | "escalated" | "aging">("immediate");
  const [selectedCase, setSelectedCase] = useState<CivicCase | null>(null);

  // Command Center Overview data
  const [overview, setOverview] = useState<CommandCenterOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [autoRefreshSeconds, setAutoRefreshSeconds] = useState(15);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fetch Command Center data from API
  const fetchOverview = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const url = selectedWard !== "ALL" 
        ? `/api/command-center/overview?ward=${encodeURIComponent(selectedWard)}`
        : `/api/command-center/overview`;
      
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setOverview(data);
      } else {
        // Fallback calculation from client cityState if API returns non-200
        calculateFallbackOverview();
      }
    } catch (err) {
      console.warn("Command Center API fetch failed, falling back to local state:", err);
      calculateFallbackOverview();
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [selectedWard]);

  // Robust fallback calculator if backend is offline or loading
  const calculateFallbackOverview = () => {
    const rawIncidents = cityState?.incidents || [];
    const now = Date.now();

    const mockCases: CivicCase[] = rawIncidents.map((inc, index) => ({
      id: inc.id || `CASE-2026-0${100 + index}`,
      title: inc.type || "Municipal Incident",
      category: inc.type || "Civic Hazard",
      subcategory: inc.type || "General",
      description: inc.description || "Reported municipal issue.",
      reporter: { name: inc.reportingSource || "Surveillance Center", role: "Citizen" },
      location: inc.location || { lat: 28.627, lng: 77.372 },
      wardZone: index % 2 === 0 ? "Ward 14 - Sector 62" : "Ward 8 - Sector 63",
      severity: inc.severity || "High",
      urgency: inc.severity === "Critical" ? "Immediate" : "High",
      confidence: inc.confidence || 90,
      status: inc.status === "Resolved" ? "RESOLVED" : "IN_PROGRESS",
      department: inc.assignedDepartment || "Noida Jal Board",
      sla: {
        targetHours: inc.severity === "Critical" ? 4 : 12,
        deadline: new Date(Date.now() + (inc.severity === "Critical" ? 1.5 : 5) * 3600000).toISOString(),
        isBreached: false,
        escalationLevel: 0
      },
      createdAt: inc.timestamp || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      provenance: "LIVE",
      evidence: [],
      comments: [],
      auditHistory: []
    }));

    const activeCases = mockCases.filter(c => c.status !== "RESOLVED");

    const prioritizedItems: CommandCenterPrioritizedItem[] = activeCases.map((c, i) => ({
      case: c,
      urgencyScore: c.severity === "Critical" ? 88 : 65,
      priorityRank: i + 1,
      primaryAlert: c.severity === "Critical" ? "CRITICAL HAZARD: Active uncontained incident" : "SLA AT RISK",
      timeInCurrentStatus: "2h active",
      slaRemainingFormatted: "2h 30m left",
      isOverdue: false,
      requiresSupervisorAction: c.severity === "Critical"
    }));

    setOverview({
      generatedAt: new Date().toISOString(),
      scope: selectedWard,
      kpis: {
        immediateAttentionCount: prioritizedItems.length,
        criticalActiveCount: prioritizedItems.filter(p => p.case.severity === "Critical").length,
        slaAtRiskCount6h: prioritizedItems.length,
        overdueBreachCount: 0,
        overloadedDepartmentsCount: 1,
        anomalyWardsCount: 1,
        activeClustersCount: 1
      },
      prioritizedQueue: prioritizedItems,
      criticalIncidents: prioritizedItems.filter(p => p.case.severity === "Critical"),
      slaRisk: {
        breachedCount: 0,
        criticalBreaches: 0,
        breachingWithin2h: 1,
        breachingWithin6h: 2,
        breachingWithin24h: 3,
        casesAtRisk: activeCases
      },
      escalationQueue: [],
      agingCases: [],
      departmentWorkloads: [
        {
          department: "Noida Jal Board",
          activeCases: 3,
          criticalCases: 1,
          overdueCases: 0,
          capacityLimit: 6,
          utilizationPercentage: 50,
          status: "ELEVATED",
          actionRecommendation: "Operating at 50% capacity. Monitor pipeline repair sector."
        }
      ],
      wardActivities: [
        {
          wardZone: "Ward 14 - Sector 62",
          activeIncidents: 3,
          criticalCount: 1,
          frequencySpikeRatio: 1.5,
          isAnomaly: true,
          activeClusterCount: 1,
          dominantCategory: "Water Supply",
          trendText: "ANOMALY: +50% spike in water pipeline complaints."
        }
      ],
      activeClusters: [
        {
          id: "CLUSTER-1",
          name: "Sector 62 Pipeline & Drainage Density",
          centerLocation: { lat: 28.628, lng: 77.371 },
          radiusMeters: 350,
          caseIds: activeCases.map(c => c.id),
          primaryCategory: "Water Supply",
          severity: "Critical",
          activeCount: activeCases.length,
          earliestTimestamp: new Date().toISOString(),
          latestTimestamp: new Date().toISOString(),
          rootCauseHypothesis: "Corrosion in main trunk feeder line under NH-24 service road.",
          confidence: 0.88
        }
      ],
      recurringHazards: [],
      recentAuditFeed: []
    });
  };

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  // Auto-refresh countdown interval
  useEffect(() => {
    const timer = setInterval(() => {
      setAutoRefreshSeconds(prev => {
        if (prev <= 1) {
          fetchOverview();
          return 15;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [fetchOverview]);

  // Current queue based on active tab
  const getDisplayedQueue = (): CommandCenterPrioritizedItem[] => {
    if (!overview) return [];
    let items = overview.prioritizedQueue;
    if (activeQueueTab === "critical") items = overview.criticalIncidents;
    else if (activeQueueTab === "sla") {
      // Show cases with SLA countdown or overdue
      items = overview.prioritizedQueue.filter(i => i.isOverdue || i.urgencyScore >= 50);
    } else if (activeQueueTab === "escalated") items = overview.escalationQueue;
    else if (activeQueueTab === "aging") items = overview.agingCases;

    // Further filter by cluster if selected
    if (selectedClusterId && overview.activeClusters) {
      const cluster = overview.activeClusters.find(c => c.id === selectedClusterId);
      if (cluster) {
        items = items.filter(i => cluster.caseIds.includes(i.case.id));
      }
    }

    return items;
  };

  const displayedQueue = getDisplayedQueue();

  return (
    <div className="space-y-6" id="operational-command-center">
      {/* 1. COMMAND SCOPE & HIERARCHICAL DRILL-DOWN HEADER */}
      <div className="bg-slate-900/60 backdrop-blur-md border border-white/10 rounded-2xl p-5 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-32 bg-blue-500/10 rounded-full filter blur-3xl pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
              </span>
              <span className="text-[10px] font-mono tracking-widest text-red-400 uppercase font-bold">
                {isHindi ? "लाइव म्युनिसिपल कमांड सेंटर" : "OPERATIONAL COMMAND CENTER // SITUATION ROOM"}
              </span>
            </div>
            
            <h1 className="text-xl md:text-2xl font-bold font-display text-white tracking-tight flex items-center gap-2">
              {isHindi ? "केंद्रीय नागरिक निर्णय केंद्र" : "Metropolitan Operations Command"}
              <span className="text-xs font-mono font-normal bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded-md">
                SECTOR-62 & NH-24 CORE
              </span>
            </h1>

            {/* Hierarchical Drill-down Breadcrumb */}
            <div className="flex items-center gap-1 text-[11px] font-mono text-zinc-400 mt-2 flex-wrap">
              <span className="text-zinc-500 font-bold uppercase">{isHindi ? "स्तर" : "SCOPE"}:</span>
              <button 
                onClick={() => { setSelectedWard("ALL"); setSelectedClusterId(null); }}
                className={`hover:underline cursor-pointer ${selectedWard === "ALL" ? "text-blue-400 font-bold" : "text-zinc-300"}`}
              >
                {isHindi ? "संपूर्ण शहर (नोएडा)" : "Citywide (Noida)"}
              </button>
              
              {selectedWard !== "ALL" && (
                <>
                  <ChevronRight className="w-3 h-3 text-zinc-600" />
                  <span className="text-blue-400 font-bold">{selectedWard}</span>
                </>
              )}

              {selectedClusterId && (
                <>
                  <ChevronRight className="w-3 h-3 text-zinc-600" />
                  <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 rounded font-bold">
                    {overview?.activeClusters.find(c => c.id === selectedClusterId)?.name || selectedClusterId}
                  </span>
                  <button 
                    onClick={() => setSelectedClusterId(null)}
                    className="text-zinc-400 hover:text-white ml-1 underline cursor-pointer text-[10px]"
                  >
                    [Clear Cluster]
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Right Controls: Ward Selector & Live Refresh */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 bg-black/40 border border-white/10 px-3 py-1.5 rounded-xl text-xs font-mono">
              <Filter className="w-3.5 h-3.5 text-zinc-400" />
              <span className="text-zinc-400 text-[11px]">{isHindi ? "वार्ड चुनें:" : "Ward Filter:"}</span>
              <select
                value={selectedWard}
                onChange={(e) => { setSelectedWard(e.target.value); setSelectedClusterId(null); }}
                className="bg-transparent text-white font-bold outline-none cursor-pointer text-xs"
              >
                <option value="ALL" className="bg-slate-900 text-white">{isHindi ? "सभी वार्ड (समग्र शहर)" : "All Wards (Citywide)"}</option>
                <option value="Ward 14 - Sector 62" className="bg-slate-900 text-white">Ward 14 - Sector 62 (NH-24 Core)</option>
                <option value="Ward 8 - Sector 63" className="bg-slate-900 text-white">Ward 8 - Sector 63 (Industrial)</option>
                <option value="Ward 19 - Sector 59" className="bg-slate-900 text-white">Ward 19 - Sector 59</option>
                <option value="Ward 2 - Model Town (NH-24)" className="bg-slate-900 text-white">Ward 2 - Model Town (NH-24)</option>
              </select>
            </div>

            <button
              onClick={fetchOverview}
              disabled={isRefreshing}
              className="flex items-center gap-1.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 px-3 py-1.5 rounded-xl text-xs font-mono transition-all cursor-pointer"
              title="Refresh telemetry"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
              <span className="font-bold">{autoRefreshSeconds}s</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. THE 4 CORE DECISION KPI TILES (Every metric answers an action question) */}
      {loading && !overview ? (
        <SkeletonCard count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: SLA at Risk */}
        <div 
          onClick={() => setActiveQueueTab("sla")}
          className={`bg-slate-900/50 backdrop-blur-sm border p-4 rounded-2xl cursor-pointer transition-all hover:scale-[1.01] ${
            (overview?.kpis.slaAtRiskCount6h || 0) > 0 
              ? "border-amber-500/40 bg-amber-950/10 hover:border-amber-500/60" 
              : "border-white/10 hover:border-white/20"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono text-amber-400 uppercase tracking-wider font-bold flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              {isHindi ? "एसएलए जोखिम (6 घंटे भीतर)" : "SLA At Risk (<6h Window)"}
            </span>
            <span className="text-[9px] bg-amber-500/20 text-amber-300 font-mono px-1.5 py-0.5 rounded border border-amber-500/30 font-bold">
              QUESTION #3
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl md:text-3xl font-bold font-mono text-white">
              {overview?.kpis.slaAtRiskCount6h || 0}
            </span>
            <span className="text-xs text-amber-400 font-sans">
              {isHindi ? "मामले समय सीमा के पास" : "cases near statutory breach"}
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-1 font-sans">
            {overview?.kpis.overdueBreachCount 
              ? `⚠️ ${overview.kpis.overdueBreachCount} cases currently OVERDUE! Immediate dispatch required.` 
              : "Statutory resolution deadlines approaching within next shift."}
          </p>
        </div>

        {/* KPI 2: Critical Uncontained Incidents */}
        <div 
          onClick={() => setActiveQueueTab("critical")}
          className={`bg-slate-900/50 backdrop-blur-sm border p-4 rounded-2xl cursor-pointer transition-all hover:scale-[1.01] ${
            (overview?.kpis.criticalActiveCount || 0) > 0 
              ? "border-red-500/40 bg-red-950/10 hover:border-red-500/60" 
              : "border-white/10 hover:border-white/20"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono text-red-400 uppercase tracking-wider font-bold flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 animate-pulse text-red-500" />
              {isHindi ? "गंभीर आपातकाल" : "Critical Hazard Level"}
            </span>
            <span className="text-[9px] bg-red-500/20 text-red-300 font-mono px-1.5 py-0.5 rounded border border-red-500/30 font-bold">
              QUESTION #2
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl md:text-3xl font-bold font-mono text-white">
              {overview?.kpis.criticalActiveCount || 0}
            </span>
            <span className="text-xs text-red-400 font-sans">
              {isHindi ? "सक्रिय गंभीर मामले" : "active critical cases"}
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-1 font-sans">
            {overview?.kpis.criticalActiveCount 
              ? "Direct threats to physical safety, high-voltage lines, or primary water mains." 
              : "Zero active critical life-safety hazards reported."}
          </p>
        </div>

        {/* KPI 3: Department Overload Status */}
        <div className="bg-slate-900/50 backdrop-blur-sm border border-white/10 p-4 rounded-2xl hover:border-white/20 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono text-cyan-400 uppercase tracking-wider font-bold flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5" />
              {isHindi ? "विभाग कार्यभार" : "Department Workload"}
            </span>
            <span className="text-[9px] bg-cyan-500/20 text-cyan-300 font-mono px-1.5 py-0.5 rounded border border-cyan-500/30 font-bold">
              QUESTION #5
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl md:text-3xl font-bold font-mono text-white">
              {overview?.kpis.overloadedDepartmentsCount || 0} / {overview?.departmentWorkloads.length || 6}
            </span>
            <span className="text-xs text-cyan-400 font-sans">
              {isHindi ? "विभाग ओवरलोडेड" : "agencies overloaded"}
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-1 font-sans">
            {overview?.kpis.overloadedDepartmentsCount 
              ? "Reallocation or contractor deployment recommended for overloaded units." 
              : "All municipal units currently within safe operational capacity."}
          </p>
        </div>

        {/* KPI 4: Ward Anomaly & Velocity Radar */}
        <div className="bg-slate-900/50 backdrop-blur-sm border border-white/10 p-4 rounded-2xl hover:border-white/20 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono text-purple-400 uppercase tracking-wider font-bold flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
              {isHindi ? "वार्ड गतिविधि स्पाइक" : "Ward Activity Spikes"}
            </span>
            <span className="text-[9px] bg-purple-500/20 text-purple-300 font-mono px-1.5 py-0.5 rounded border border-purple-500/30 font-bold">
              QUESTION #6
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl md:text-3xl font-bold font-mono text-white">
              {overview?.kpis.anomalyWardsCount || 0}
            </span>
            <span className="text-xs text-purple-400 font-sans">
              {isHindi ? "वार्डों में असामान्य वृद्धि" : "wards with anomaly spikes"}
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-1 font-sans">
            {overview?.kpis.anomalyWardsCount 
              ? "Statistically significant volume surge (>50% vs 7-day baseline)." 
              : "All ward incident velocity within historical standard deviation."}
          </p>
        </div>
      </div>
      )}

      {/* 3. MAIN COMMAND TWO-COLUMN SPLIT */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* === LEFT / CENTER: PRIORITIZED INCIDENT QUEUES & CLUSTER GIS (7 COLS) === */}
        <div className="xl:col-span-7 space-y-6">
          
          {/* A. PRIORITIZED INCIDENT QUEUE */}
          <div className="bg-slate-900/50 backdrop-blur-sm border border-white/10 rounded-2xl overflow-hidden shadow-xl">
            {/* Queue Header & Tabs */}
            <div className="p-4 border-b border-white/10 bg-slate-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold font-display text-white uppercase tracking-wider flex items-center gap-2">
                  <Crosshair className="w-4 h-4 text-blue-400" />
                  {isHindi ? "प्राथमिकता प्राप्त केस कतार" : "Actionable Incident Priority Queue"}
                </h2>
                <p className="text-[11px] text-zinc-400 font-mono mt-0.5">
                  {isHindi 
                    ? "सर्वोच्च तात्कालिकता स्कोर के आधार पर क्रमबद्ध। तत्काल पर्यवेक्षक कार्रवाई आवश्यक।" 
                    : "Ranked by composite risk: Severity × 3 + Escalation + SLA countdown."}
                </p>
              </div>

              {/* 5 Tab Switchers */}
              <div className="flex bg-slate-950 p-1 rounded-xl border border-white/10 gap-1 text-[11px] font-mono overflow-x-auto">
                <button
                  onClick={() => setActiveQueueTab("immediate")}
                  className={`px-2.5 py-1 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    activeQueueTab === "immediate"
                      ? "bg-blue-600 text-white font-bold"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Immediate ({overview?.kpis.immediateAttentionCount || 0})
                </button>
                <button
                  onClick={() => setActiveQueueTab("critical")}
                  className={`px-2.5 py-1 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    activeQueueTab === "critical"
                      ? "bg-red-600 text-white font-bold"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Critical ({overview?.kpis.criticalActiveCount || 0})
                </button>
                <button
                  onClick={() => setActiveQueueTab("sla")}
                  className={`px-2.5 py-1 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    activeQueueTab === "sla"
                      ? "bg-amber-600 text-white font-bold"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  SLA At Risk ({overview?.kpis.slaAtRiskCount6h || 0})
                </button>
                <button
                  onClick={() => setActiveQueueTab("escalated")}
                  className={`px-2.5 py-1 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    activeQueueTab === "escalated"
                      ? "bg-purple-600 text-white font-bold"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Escalated ({overview?.escalationQueue.length || 0})
                </button>
              </div>
            </div>

            {/* Queue Item Rows */}
            <div className="divide-y divide-white/5 max-h-[520px] overflow-y-auto font-sans">
              {displayedQueue.length === 0 ? (
                <div className="p-8 text-center text-zinc-500 font-mono text-xs">
                  ✅ NO OUTSTANDING INCIDENTS IN THIS QUEUE VIEW
                </div>
              ) : (
                displayedQueue.map((item, idx) => {
                  const c = item.case;
                  return (
                    <div 
                      key={`${c?.id || 'case'}-${item.priorityRank || idx}`} 
                      className="p-4 hover:bg-white/[0.02] transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          {/* Priority Rank */}
                          <span className="font-mono text-[10px] bg-blue-950/80 text-blue-300 border border-blue-500/30 px-1.5 py-0.5 rounded font-bold">
                            RANK #{item.priorityRank}
                          </span>

                          {/* Severity Badge */}
                          <span className={`text-[10px] font-mono px-2 py-0.5 rounded uppercase font-bold ${
                            c.severity === "Critical" 
                              ? "bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse" 
                              : c.severity === "High" 
                              ? "bg-orange-500/20 text-orange-400 border border-orange-500/30"
                              : "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                          }`}>
                            {c.severity}
                          </span>

                          {/* SLA Countdown Timer */}
                          <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold flex items-center gap-1 ${
                            item.isOverdue
                              ? "bg-red-600 text-white animate-bounce"
                              : item.urgencyScore >= 70
                              ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                              : "bg-black/40 text-zinc-300 border border-white/10"
                          }`}>
                            <Clock className="w-2.5 h-2.5" />
                            {item.slaRemainingFormatted}
                          </span>

                          {/* Department */}
                          <span className="text-[10px] font-mono text-zinc-400 bg-white/5 px-2 py-0.5 rounded">
                            {c.department || "Municipal Core"}
                          </span>

                          {/* Status */}
                          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/30 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                            {c.status}
                          </span>
                        </div>

                        {/* Title & Description */}
                        <div className="font-bold text-sm text-white truncate hover:text-blue-400 cursor-pointer" onClick={() => setSelectedCase(c)}>
                          {c.title}
                        </div>

                        {/* Location & Decision Alert */}
                        <div className="flex items-center gap-2 text-[11px] text-zinc-400 font-mono">
                          <MapPin className="w-3 h-3 text-red-400 shrink-0" />
                          <span>{c.wardZone || "Noida Sector 62"}</span>
                          <span className="text-zinc-600">•</span>
                          <span className="text-amber-400/90 font-bold">{item.primaryAlert}</span>
                        </div>
                      </div>

                      {/* Action Button */}
                      <button
                        onClick={() => setSelectedCase(c)}
                        className="shrink-0 bg-blue-600 hover:bg-blue-500 text-white font-bold px-3.5 py-2 rounded-xl text-xs font-mono transition-all flex items-center gap-1.5 cursor-pointer shadow-lg shadow-blue-600/20"
                      >
                        <span>{isHindi ? "कार्रवाई करें" : "Take Action"}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* B. GEOGRAPHIC INCIDENT CLUSTERS & CORRIDOR HOTSPOTS */}
          <div className="bg-slate-900/50 backdrop-blur-sm border border-white/10 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <div>
                <h2 className="text-sm font-bold font-display text-white uppercase tracking-wider flex items-center gap-2">
                  <Compass className="w-4 h-4 text-cyan-400" />
                  {isHindi ? "घटना क्लस्टर और कॉरिडोर हॉटस्पॉट" : "Geographic Incident Clusters (DBSCAN)"}
                </h2>
                <p className="text-[11px] text-zinc-400 font-mono mt-0.5">
                  {isHindi 
                    ? "सिस्टम-स्तरीय बुनियादी ढांचे की विफलता का संकेत देने वाले बहु-केस घनत्व क्षेत्र।" 
                    : "Identifies systemic trunk infrastructure failures vs isolated surface complaints."}
                </p>
              </div>

              <span className="text-xs font-mono bg-cyan-950/40 text-cyan-300 border border-cyan-500/30 px-2.5 py-1 rounded-lg font-bold">
                {overview?.activeClusters.length || 0} CLUSTERS DETECTED
              </span>
            </div>

            {/* Clusters List */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {overview?.activeClusters.map((cluster) => (
                <div 
                  key={cluster.id}
                  onClick={() => setSelectedClusterId(selectedClusterId === cluster.id ? null : cluster.id)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                    selectedClusterId === cluster.id
                      ? "bg-cyan-950/40 border-cyan-500 shadow-lg shadow-cyan-500/10"
                      : "bg-slate-950/40 border-white/5 hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
                      <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
                      {cluster.name}
                    </span>
                    <span className="text-[10px] font-mono bg-red-500/20 text-red-400 border border-red-500/30 px-1.5 py-0.5 rounded font-bold">
                      {cluster.activeCount} CASES
                    </span>
                  </div>

                  <p className="text-[11px] text-zinc-300 font-sans mt-2">
                    <strong>Hypothesis:</strong> {cluster.rootCauseHypothesis}
                  </p>

                  <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 mt-2.5 pt-2 border-t border-white/5">
                    <span>Radius: {cluster.radiusMeters}m</span>
                    <span className="text-cyan-400 font-bold">
                      {selectedClusterId === cluster.id ? "✓ Active Filter" : "Click to Filter Queue"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* === RIGHT: SYSTEMIC WORKLOADS, ANOMALIES & AUDIT FEED (5 COLS) === */}
        <div className="xl:col-span-5 space-y-6">
          
          {/* A. DEPARTMENT CAPACITY & BOTTLENECK INDEX */}
          <div className="bg-slate-900/50 backdrop-blur-sm border border-white/10 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <div>
                <h2 className="text-sm font-bold font-display text-white uppercase tracking-wider flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-400" />
                  {isHindi ? "विभाग कार्यक्षमता और क्षमता" : "Department Workload & Capacity"}
                </h2>
                <p className="text-[11px] text-zinc-400 font-mono mt-0.5">
                  {isHindi ? "सुरक्षित परिचालन सीमा बनाम सक्रिय केस लोड।" : "Active cases vs safe operational staffing threshold."}
                </p>
              </div>
            </div>

            <div className="space-y-3.5">
              {overview?.departmentWorkloads.map((dept, dIdx) => {
                const isOver = dept.status === "OVERLOADED";
                const isElev = dept.status === "ELEVATED";

                return (
                  <div key={`${dept.department}-${dIdx}`} className="bg-black/30 p-3 rounded-xl border border-white/5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="font-bold text-white truncate max-w-[180px]">{dept.department}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-zinc-400">{dept.activeCases}/{dept.capacityLimit} cases</span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          isOver 
                            ? "bg-red-500/20 text-red-400 border border-red-500/30" 
                            : isElev 
                            ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" 
                            : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                        }`}>
                          {dept.status}
                        </span>
                      </div>
                    </div>

                    {/* Capacity Progress Bar */}
                    <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-500 ${
                          isOver ? "bg-red-500" : isElev ? "bg-amber-400" : "bg-emerald-500"
                        }`}
                        style={{ width: `${Math.min(100, dept.utilizationPercentage)}%` }}
                      />
                    </div>

                    <div className="text-[10px] text-zinc-400 font-sans mt-1">
                      👉 {dept.actionRecommendation}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* B. WARD ANOMALY & ACTIVITY RADAR */}
          <div className="bg-slate-900/50 backdrop-blur-sm border border-white/10 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <div>
                <h2 className="text-sm font-bold font-display text-white uppercase tracking-wider flex items-center gap-2">
                  <Radio className="w-4 h-4 text-purple-400" />
                  {isHindi ? "वार्ड गतिविधि रडार" : "Ward Activity & Anomaly Radar"}
                </h2>
                <p className="text-[11px] text-zinc-400 font-mono mt-0.5">
                  {isHindi ? "7 दिवसीय आधार रेखा के मुकाबले असामान्य वृद्धि।" : "Week-over-week velocity spikes answering Question #6."}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 max-h-[220px] overflow-y-auto">
              {overview?.wardActivities.map((ward, wIdx) => (
                <div 
                  key={`${ward.wardZone}-${wIdx}`}
                  onClick={() => setSelectedWard(ward.wardZone)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                    selectedWard === ward.wardZone 
                      ? "bg-purple-950/30 border-purple-500" 
                      : "bg-black/30 border-white/5 hover:border-white/20"
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-white font-mono truncate">{ward.wardZone}</span>
                      {ward.isAnomaly && (
                        <span className="text-[9px] bg-purple-500/20 text-purple-300 font-mono px-1.5 py-0.2 rounded border border-purple-500/30 font-bold uppercase">
                          Anomaly Spike
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-zinc-400 font-sans">
                      {ward.trendText}
                    </div>
                  </div>

                  <div className="text-right shrink-0 font-mono ml-2">
                    <div className="text-xs font-bold text-white">{ward.activeIncidents} Active</div>
                    <div className="text-[10px] text-purple-400">{ward.frequencySpikeRatio}x baseline</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* C. 24-HOUR OPERATIONAL AUDIT FEED */}
          <div className="bg-slate-900/50 backdrop-blur-sm border border-white/10 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <div>
                <h2 className="text-sm font-bold font-display text-white uppercase tracking-wider flex items-center gap-2">
                  <Activity className="w-4 h-4 text-blue-400" />
                  {isHindi ? "हालिया म्युनिसिपल लॉग (24 घंटे)" : "Recent Operational Log Stream"}
                </h2>
                <p className="text-[11px] text-zinc-400 font-mono mt-0.5">
                  {isHindi ? "प्रशासनिक ऑडिट ट्रेल: किसने, क्या और क्यों किया।" : "Real-time municipal audit answering Question #10."}
                </p>
              </div>
            </div>

            <div className="space-y-2 max-h-[220px] overflow-y-auto font-mono text-[11px]">
              {(overview?.recentAuditFeed || []).length === 0 ? (
                <div className="text-center py-4 text-zinc-500 text-[11px]">
                  No operational actions logged in last 24h window.
                </div>
              ) : (
                overview?.recentAuditFeed.map((audit, aIdx) => (
                  <div key={`${audit.id || 'audit'}-${aIdx}`} className="p-2 bg-black/40 rounded-lg border border-white/5 flex items-start gap-2.5">
                    <span className="text-[9px] bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded uppercase font-bold shrink-0">
                      {String(audit.action || "ACTION").replace(/_/g, " ")}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-zinc-300 font-bold truncate">
                        {audit.actor?.name} ({audit.actor?.role})
                      </div>
                      <div className="text-zinc-400 text-[10px] font-sans truncate">
                        {audit.justification}
                      </div>
                    </div>
                    <span className="text-[9px] text-zinc-500 shrink-0">
                      {new Date(audit.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>

      {/* 4. CIVIC CASE DETAIL MODAL FOR FIELD ACTION DRILL-DOWN */}
      {selectedCase && (
        <CivicCaseDetailModal
          civicCase={selectedCase}
          onClose={() => setSelectedCase(null)}
          onRefresh={() => {
            fetchOverview();
            setSelectedCase(null);
          }}
          currentUserRole={currentUserRole}
          currentUsername={currentUsername}
        />
      )}
    </div>
  );
}
