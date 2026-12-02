import React, { useState, useEffect } from "react";
import { CivicCase, CivicCaseStatus } from "../types";
import ProvenanceBadge from "./ProvenanceBadge";
import CivicCaseDetailModal from "./CivicCaseDetailModal";
import { 
  Building2, 
  Search, 
  Filter, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  Plus, 
  ArrowUpRight, 
  RefreshCw, 
  ShieldAlert,
  Flame,
  Radio
} from "lucide-react";

interface CivicCaseManagerProps {
  currentUserRole?: string;
  currentUsername?: string;
  onSelectCaseCoordinates?: (loc: { lat: number; lng: number }) => void;
}

export default function CivicCaseManager({
  currentUserRole = "Surveillance Operator",
  currentUsername = "admin",
  onSelectCaseCoordinates,
}: CivicCaseManagerProps) {
  const isAdmin = (currentUserRole || "").toLowerCase().includes("admin");
  const isCitizen = (currentUserRole || "").toLowerCase().includes("citizen");

  const [cases, setCases] = useState<CivicCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCase, setSelectedCase] = useState<CivicCase | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Server-side Pagination & Sorting
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortBy, setSortBy] = useState<string>("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });

  // Create modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCategory, setNewCategory] = useState("Water Supply");
  const [newSeverity, setNewSeverity] = useState("High");
  const [newDept, setNewDept] = useState("Noida Jal Board");
  const [newAddress, setNewAddress] = useState("Sector 62, Spine Road");
  const [isSubmittingNew, setIsSubmittingNew] = useState(false);

  const fetchCases = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.append("status", statusFilter);
      if (deptFilter !== "ALL") params.append("department", deptFilter);
      if (severityFilter !== "ALL") params.append("severity", severityFilter);
      if (searchQuery.trim()) params.append("search", searchQuery.trim());
      params.append("page", String(page));
      params.append("limit", String(pageSize));
      params.append("sortBy", sortBy);
      params.append("sortOrder", sortOrder);
      params.append("paginate", "true");

      const token = localStorage.getItem("metropolis_auth_token");
      const res = await fetch(`/api/cases?${params.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.cases) {
          setCases(data.cases);
          setPagination(data.pagination);
          if (selectedCase) {
            const fresh = data.cases.find((c: CivicCase) => c.id === selectedCase.id);
            if (fresh) setSelectedCase(fresh);
          }
        } else if (Array.isArray(data)) {
          setCases(data);
          setPagination({ total: data.length, page: 1, limit: data.length, totalPages: 1 });
        }
      }
    } catch (err) {
      console.error("Failed to fetch cases:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCases();
  }, [statusFilter, deptFilter, severityFilter, page, pageSize, sortBy, sortOrder]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchCases();
  };

  const handleCreateNewCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDesc.trim()) return;

    setIsSubmittingNew(true);
    try {
      const res = await fetch("/api/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          description: newDesc.trim(),
          category: newCategory,
          subcategory: newCategory,
          severity: newSeverity,
          department: newDept,
          location: { lat: 28.6273, lng: 77.3725, address: newAddress },
          wardZone: "Ward 14 - Sector 62",
          reporter: { name: currentUsername, role: currentUserRole },
        }),
      });

      if (res.ok) {
        setShowCreateModal(false);
        setNewTitle("");
        setNewDesc("");
        fetchCases();
      }
    } catch (err) {
      console.error("Error creating case:", err);
    } finally {
      setIsSubmittingNew(false);
    }
  };

  // KPI Calculations
  const totalCount = cases.length;
  const handleResetAllCases = async () => {
    if (!window.confirm("Mark all cases as resolved and reset active count to 0?")) return;
    try {
      const token = localStorage.getItem("metropolis_auth_token");
      const res = await fetch("/api/admin/reset-cases", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        fetchCases();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const activeCount = cases.filter((c) => c.status !== "RESOLVED" && c.status !== "VERIFIED" && c.status !== "CLOSED").length;
  const breachedCount = cases.filter((c) => c.sla?.isBreached).length;
  const criticalCount = cases.filter((c) => c.severity === "Critical" && c.status !== "CLOSED").length;

  return (
    <div className="space-y-6" id="civic-case-engine-view">
      
      {/* TOP HEADER & ACTION BAR */}
      <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 bg-cyan-500/10 rounded-full filter blur-2xl pointer-events-none" />
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-widest">
              Source of Truth // Civic Case Operating Engine
            </span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold font-display text-white">
            Municipal Case & Incident Management
          </h2>
          <p className="text-zinc-400 text-xs md:text-sm font-sans mt-0.5">
            Generalized multi-agency operating platform with 13-stage lifecycle tracking, immutable audit trails, and strict SLAs.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchCases}
            className="p-2.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 rounded-xl text-xs font-mono flex items-center gap-1.5 transition cursor-pointer"
            title="Refresh database state"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Sync</span>
          </button>
          {isAdmin && (
            <>
              <button
                onClick={handleResetAllCases}
                className="p-2.5 bg-emerald-950/40 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-500/30 rounded-xl text-xs font-mono flex items-center gap-1.5 transition cursor-pointer"
                title="Mark all cases resolved and start fresh"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Solve All (Reset to 0)</span>
              </button>
              <button
                onClick={() => setShowCreateModal(true)}
                className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold px-4 py-2.5 rounded-xl text-xs font-mono flex items-center gap-1.5 transition shadow-lg shadow-cyan-600/20 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create Structured Case</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0a0a0a] border border-white/10 p-4 rounded-xl space-y-1">
          <span className="text-[11px] font-mono text-zinc-500 uppercase block">Total Cases Logged</span>
          <span className="text-2xl font-bold font-mono text-white">{totalCount}</span>
          <span className="text-[10px] text-zinc-400 block">Across 7 civic domains</span>
        </div>
        <div className="bg-[#0a0a0a] border border-white/10 p-4 rounded-xl space-y-1">
          <span className="text-[11px] font-mono text-cyan-400 uppercase block">Active In-Flight</span>
          <span className="text-2xl font-bold font-mono text-cyan-400">{activeCount}</span>
          <span className="text-[10px] text-zinc-400 block">Assigned / In Progress</span>
        </div>
        <div className="bg-[#0a0a0a] border border-white/10 p-4 rounded-xl space-y-1">
          <span className="text-[11px] font-mono text-red-400 uppercase block">SLA Breached</span>
          <span className="text-2xl font-bold font-mono text-red-400">{breachedCount}</span>
          <span className="text-[10px] text-zinc-400 block">Exceeded target deadline</span>
        </div>
        <div className="bg-[#0a0a0a] border border-white/10 p-4 rounded-xl space-y-1">
          <span className="text-[11px] font-mono text-amber-400 uppercase block">Critical Emergencies</span>
          <span className="text-2xl font-bold font-mono text-amber-400">{criticalCount}</span>
          <span className="text-[10px] text-zinc-400 block">Level 1 Emergency SOP</span>
        </div>
      </div>

      {/* FILTER CONTROLS BAR */}
      <div className="bg-[#080808] border border-white/10 p-4 rounded-xl flex flex-col md:flex-row gap-3 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by ID, title, street or issue..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-500 font-sans"
          />
        </form>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto font-mono text-xs">
          <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 rounded-lg">
            <span className="text-zinc-500 text-[10px]">STATUS:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent text-white text-xs focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Lifecycle Stages</option>
              <option value="REPORTED">REPORTED</option>
              <option value="RECEIVED">RECEIVED</option>
              <option value="TRIAGED">TRIAGED</option>
              <option value="ASSIGNED">ASSIGNED</option>
              <option value="ACKNOWLEDGED">ACKNOWLEDGED</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="ESCALATED">ESCALATED</option>
              <option value="RESOLVED">RESOLVED</option>
              <option value="VERIFIED">VERIFIED</option>
              <option value="CLOSED">CLOSED</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 rounded-lg">
            <span className="text-zinc-500 text-[10px]">DEPT:</span>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="bg-transparent text-white text-xs focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Municipal Depts</option>
              <option value="Jal Board">Noida Jal Board</option>
              <option value="PWD">Public Works (PWD)</option>
              <option value="Traffic">Traffic Police</option>
              <option value="Power">Power Discom (PVVNL)</option>
              <option value="Sanitation">Health & Sanitation</option>
              <option value="Disaster">Disaster Response</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 rounded-lg">
            <span className="text-zinc-500 text-[10px]">SEVERITY:</span>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="bg-transparent text-white text-xs focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* CASES HIGH-DENSITY TABLE */}
      {isCitizen ? (
        <div className="bg-[#080808] border border-white/10 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left font-sans text-xs">
              <thead className="bg-[#0f1117] border-b border-white/10 text-zinc-400 font-mono text-[10px] uppercase">
                <tr>
                  <th className="py-3 px-5">Case Name</th>
                  <th className="py-3 px-5 text-right">Resolution Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-zinc-300">
                {cases.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="py-12 text-center text-zinc-500 font-mono text-xs">
                      No civic cases logged yet.
                    </td>
                  </tr>
                ) : (
                  cases.map((c: any) => {
                    const resolved =
                      c.isResolved === true ||
                      c.status === "RESOLVED" ||
                      c.status === "VERIFIED" ||
                      c.status === "CLOSED";
                    return (
                      <tr key={c.id || c.title} className="hover:bg-zinc-900/40 transition-colors">
                        <td className="py-3.5 px-5 font-medium text-white text-sm">
                          {c.title || "Civic Incident"}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono">
                          <span
                            className={`text-[11px] font-bold px-3 py-1 rounded-full uppercase ${
                              resolved
                                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                                : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                            }`}
                          >
                            {resolved ? "Resolved" : "Not Resolved"}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
      <div className="bg-[#080808] border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-sans text-xs">
            <thead className="bg-[#0f1117] border-b border-white/10 text-zinc-400 font-mono text-[10px] uppercase">
              <tr>
                <th className="py-3 px-4">Case ID & Title</th>
                <th className="py-3 px-3">Domain / Subcategory</th>
                <th className="py-3 px-3">Ward / Geolocation</th>
                <th className="py-3 px-3">Severity</th>
                <th className="py-3 px-3">Lifecycle Status</th>
                <th className="py-3 px-3">Department & Team</th>
                <th className="py-3 px-3">SLA Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-zinc-300">
              {cases.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-zinc-500 font-mono text-xs">
                    No civic cases match the active filter criteria.
                  </td>
                </tr>
              ) : (
                cases.map((c) => {
                  const rawDeadline = c.sla?.deadline || c.slaCalculation?.deadline;
                  const deadline = rawDeadline ? new Date(rawDeadline).getTime() : Date.now() + 24 * 3600 * 1000;
                  const remainingMin = Math.round((deadline - Date.now()) / 60000);
                  const isBreached = c.status !== "RESOLVED" && c.status !== "VERIFIED" && c.status !== "CLOSED" && remainingMin < 0;

                  return (
                    <tr
                      key={c.id || `case-${Math.random()}`}
                      className="hover:bg-zinc-900/60 transition-colors cursor-pointer"
                      onClick={() => setSelectedCase(c)}
                    >
                      <td className="py-3.5 px-4 font-mono">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-cyan-400">{c.id || "PENDING"}</span>
                          <ProvenanceBadge provenance={c.provenance} size="sm" showIcon={false} />
                        </div>
                        <div className="font-sans font-medium text-white text-xs mt-0.5 max-w-xs truncate">
                          {c.title || "Civic Incident"}
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="text-zinc-200 font-medium">{c.subcategory || c.category || "General"}</span>
                        <span className="text-[10px] text-zinc-500 block font-mono">{c.type || "Report"}</span>
                      </td>

                      <td className="py-3.5 px-3 text-[11px]">
                        <span className="text-zinc-300 block">{c.wardZone || "Sector 62"}</span>
                        <span className="text-[10px] text-zinc-500 font-mono">
                          {c.location?.lat != null ? c.location.lat.toFixed(3) : "28.627"}, {c.location?.lng != null ? c.location.lng.toFixed(3) : "77.372"}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 font-mono">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                          c.severity === "Critical" ? "bg-red-500/15 text-red-400 border border-red-500/30" :
                          c.severity === "High" ? "bg-amber-500/15 text-amber-400 border border-amber-500/30" :
                          "bg-zinc-800 text-zinc-300"
                        }`}>
                          {c.severity || "Medium"}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 font-mono">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                          c.status === "CLOSED" ? "bg-zinc-800 text-zinc-400" :
                          c.status === "RESOLVED" || c.status === "VERIFIED" ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30" :
                          c.status === "ESCALATED" ? "bg-rose-500/15 text-rose-400 border border-rose-500/30 animate-pulse" :
                          c.status === "IN_PROGRESS" ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/30" :
                          "bg-blue-500/15 text-blue-400"
                        }`}>
                          {String(c.status || "REPORTED").replace(/_/g, " ")}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 text-[11px]">
                        <span className="text-zinc-200 font-medium block">{c.department}</span>
                        <span className="text-[10px] text-zinc-500 block font-mono">
                          {c.assignedTeam || "Pending Assignment"}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 font-mono text-[11px]">
                        <span className={`font-bold flex items-center gap-1 ${isBreached ? "text-red-400" : "text-emerald-400"}`}>
                          <Clock className="w-3 h-3" />
                          {isBreached
                            ? `+${Math.abs(remainingMin)}m OVER`
                            : `${remainingMin > 0 ? remainingMin : 0}m left`}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCase(c);
                          }}
                          className="bg-zinc-800 hover:bg-cyan-600 text-zinc-300 hover:text-white px-2.5 py-1 rounded text-xs font-mono transition-colors cursor-pointer"
                        >
                          {isAdmin ? "Triage ➔" : "View ➔"}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* SERVER-SIDE PAGINATION BAR */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-[#0a0c12] border-t border-white/10 text-xs font-mono text-zinc-400">
          <div className="flex items-center gap-2">
            <span>Per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="bg-zinc-900 border border-zinc-800 text-white px-2 py-1 rounded text-xs focus:outline-none cursor-pointer"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
            <span className="text-zinc-500 ml-2">
              Showing {pagination.total > 0 ? (page - 1) * pageSize + 1 : 0} - {Math.min(page * pageSize, pagination.total)} of {pagination.total} records
            </span>
          </div>

          <div className="flex items-center gap-1.5 self-end sm:self-auto">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-2.5 py-1 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed border border-zinc-800 rounded text-zinc-300 hover:text-white transition cursor-pointer"
            >
              ◀ Prev
            </button>
            <span className="px-3 py-1 bg-cyan-950/40 text-cyan-400 border border-cyan-500/30 rounded font-bold">
              Page {page} of {pagination.totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              disabled={page >= pagination.totalPages}
              className="px-2.5 py-1 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed border border-zinc-800 rounded text-zinc-300 hover:text-white transition cursor-pointer"
            >
              Next ▶
            </button>
          </div>
        </div>
      </div>
      )}

      {/* DETAIL INSPECTION MODAL */}
      {!isCitizen && selectedCase && (
        <CivicCaseDetailModal
          civicCase={selectedCase}
          onClose={() => setSelectedCase(null)}
          onRefresh={fetchCases}
          currentUserRole={currentUserRole}
          currentUsername={currentUsername}
          onNavigateToMap={onSelectCaseCoordinates}
        />
      )}

      {/* CREATE CASE MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-zinc-950 border border-zinc-800 w-full max-w-lg rounded-2xl p-6 shadow-2xl space-y-4 text-zinc-200">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-base font-bold text-white font-display">Log Structured Civic Case</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateNewCase} className="space-y-3 font-sans text-xs">
              <div>
                <label className="text-zinc-400 block mb-1">Issue Title</label>
                <input
                  type="text"
                  placeholder="e.g. Hazardous Pothole on Sector 62 Spine Road"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 p-2 rounded text-white text-xs"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-400 block mb-1">Civic Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-700 p-2 rounded text-white text-xs"
                  >
                    <option value="Water Supply">Water Supply / Leakage</option>
                    <option value="Roads">Roads / Potholes</option>
                    <option value="SolidWaste">Garbage / Sanitation</option>
                    <option value="Sewage">Sewage Overflow</option>
                    <option value="Electrical">Power Outage / Light</option>
                    <option value="Traffic">Traffic Accident / Congestion</option>
                    <option value="DisasterManagement">Flooding / Fire</option>
                  </select>
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Severity</label>
                  <select
                    value={newSeverity}
                    onChange={(e) => setNewSeverity(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-700 p-2 rounded text-white text-xs"
                  >
                    <option value="Critical">Critical (4h SLA)</option>
                    <option value="High">High (12h SLA)</option>
                    <option value="Medium">Medium (24h SLA)</option>
                    <option value="Low">Low (72h SLA)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Location Address / Landmark</label>
                <input
                  type="text"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 p-2 rounded text-white text-xs"
                />
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Detailed Description</label>
                <textarea
                  rows={3}
                  placeholder="Describe location, road conditions, risk factors..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 p-2 rounded text-white text-xs"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-3 py-1.5 rounded text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingNew}
                  className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold px-4 py-1.5 rounded text-xs cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingNew ? "Registering..." : "Submit to Case Engine"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
