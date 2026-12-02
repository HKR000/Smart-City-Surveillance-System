import React, { useState, useRef, useEffect } from "react";
import {
  Send,
  Sparkles,
  User,
  Brain,
  CheckCircle2,
  RefreshCw,
  Building2,
  Users,
  ShieldCheck,
  MapPin,
  AlertTriangle,
  ArrowRight,
  Check,
} from "lucide-react";

interface Message {
  role: "user" | "assistant";
  text: string;
}

interface TeamSummary {
  id: string;
  name: string;
  departmentId: string;
  activeCasesCount: number;
  availability: "FREE" | "LOW_LOAD" | "BUSY";
  teamHeadUsername?: string;
  teamHeadName?: string;
  leadWorkerName?: string;
}

interface DepartmentSummary {
  id: string;
  name: string;
  code: string;
  totalTeams: number;
  freeTeamsCount: number;
  teams: TeamSummary[];
}

interface RoutingRecommendationItem {
  case: {
    id: string;
    title: string;
    description: string;
    category?: string;
    subcategory?: string;
    severity: string;
    status: string;
    wardZone?: string;
    location?: { lat: number; lng: number; address?: string };
    department?: string;
    assignedTeam?: string;
    createdAt?: string;
  };
  needsApproval: boolean;
  recommendation: {
    department: { id: string; name: string; code: string };
    team: TeamSummary;
    availableTeams: TeamSummary[];
    decisionType: string;
    reasons: string[];
    sopReference: string;
  };
}

export default function CityGPT({
  cityState,
  currentUsername = "admin",
  currentUserRole = "Admin",
}: {
  cityState?: any;
  currentUsername?: string;
  currentUserRole?: string;
}) {
  const [recommendations, setRecommendations] = useState<RoutingRecommendationItem[]>([]);
  const [departmentSummary, setDepartmentSummary] = useState<DepartmentSummary[]>([]);
  const [stats, setStats] = useState({ totalCases: 0, pendingApproval: 0, totalFreeTeams: 0, totalTeams: 0 });
  const [loadingQueue, setLoadingQueue] = useState(true);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [showAllCases, setShowAllCases] = useState(false);
  const [overrides, setOverrides] = useState<Record<string, { departmentId: string; teamId: string }>>({});
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Routing Copilot Chat
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: "Welcome to the **AI Auto-Routing & Dispatch Copilot**. Incoming citizen cases are automatically analyzed and matched to the right department and the **freest available field team**. Review any recommendation above and click **Approve & Dispatch**, or ask me below which teams are free.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loadingChat, setLoadingChat] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const quickPrompts = [
    { label: "Which teams are free?", text: "Which field teams are currently free across all departments?" },
    { label: "Pending Cases Routing", text: "Where should all pending citizen cases be routed?" },
    { label: "Department Workload", text: "Give me a department-by-department workload and capacity summary." },
  ];

  const fetchRecommendations = async () => {
    setLoadingQueue(true);
    try {
      const res = await fetch("/api/routing/recommendations");
      if (res.ok) {
        const data = await res.json();
        setRecommendations(data.recommendations || []);
        setDepartmentSummary(data.departmentSummary || []);
        setStats(data.stats || { totalCases: 0, pendingApproval: 0, totalFreeTeams: 0, totalTeams: 0 });

        // Initialize default selections from AI recommendations
        const initOverrides: Record<string, { departmentId: string; teamId: string }> = {};
        for (const item of data.recommendations || []) {
          initOverrides[item.case.id] = {
            departmentId: item.recommendation.department.id,
            teamId: item.recommendation.team?.id || "",
          };
        }
        setOverrides(initOverrides);
      }
    } catch (e) {
      console.error("Failed to fetch auto-routing recommendations:", e);
    } finally {
      setLoadingQueue(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loadingChat]);

  const handleApproveAndDispatch = async (item: RoutingRecommendationItem) => {
    const sel = overrides[item.case.id] || {
      departmentId: item.recommendation.department.id,
      teamId: item.recommendation.team?.id || "",
    };

    setApprovingId(item.case.id);
    try {
      const res = await fetch(`/api/routing/approve/${encodeURIComponent(item.case.id)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departmentId: sel.departmentId,
          teamId: sel.teamId,
          justification: `Admin (${currentUsername}) approved AI Auto-Routing recommendation.`,
          actor: { id: "user-admin", name: currentUsername, role: currentUserRole },
        }),
      });

      if (res.ok) {
        const result = await res.json();
        setToastMsg(
          `Case ${item.case.id} approved & dispatched to ${result.routedTo.department} (${result.routedTo.team}).`
        );
        setTimeout(() => setToastMsg(null), 5000);
        await fetchRecommendations();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to approve routing.");
      }
    } catch (e) {
      console.error("Approval failed:", e);
    } finally {
      setApprovingId(null);
    }
  };

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || loadingChat) return;

    setMessages((prev) => [...prev, { role: "user", text: textToSend }]);
    setInput("");
    setLoadingChat(true);

    try {
      const response = await fetch("/api/gemini/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: textToSend, cityState }),
      });
      if (!response.ok) throw new Error(`Server returned status ${response.status}`);
      const data = await response.json();
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: data.text || "Unable to compute routing response." },
      ]);
    } catch (e) {
      console.error("Routing Copilot error:", e);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: "**Error:** Could not reach Auto-Routing Copilot API." },
      ]);
    } finally {
      setLoadingChat(false);
    }
  };

  const displayedItems = showAllCases
    ? recommendations
    : recommendations.filter((r) => r.needsApproval);

  return (
    <div className="flex flex-col gap-5 font-sans text-slate-100">
      {/* 1. TOP SUMMARY METRICS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#0a0f1c] border border-cyan-500/25 rounded-xl p-3.5">
          <div className="text-[10px] font-mono text-cyan-400 uppercase">Pending Admin Approval</div>
          <div className="text-2xl font-bold font-mono text-white mt-0.5">{stats.pendingApproval}</div>
          <div className="text-[10px] text-zinc-400">Citizen cases awaiting dispatch</div>
        </div>
        <div className="bg-[#0a0f1c] border border-emerald-500/25 rounded-xl p-3.5">
          <div className="text-[10px] font-mono text-emerald-400 uppercase">Free Field Teams</div>
          <div className="text-2xl font-bold font-mono text-emerald-300 mt-0.5">
            {stats.totalFreeTeams} <span className="text-xs text-zinc-500">/ {stats.totalTeams}</span>
          </div>
          <div className="text-[10px] text-zinc-400">0 active cases (Ready now)</div>
        </div>
        <div className="bg-[#0a0f1c] border border-white/10 rounded-xl p-3.5">
          <div className="text-[10px] font-mono text-zinc-400 uppercase">Municipal Departments</div>
          <div className="text-2xl font-bold font-mono text-white mt-0.5">{departmentSummary.length}</div>
          <div className="text-[10px] text-zinc-400">Connected routing authorities</div>
        </div>
        <div className="bg-[#0a0f1c] border border-white/10 rounded-xl p-3.5 flex flex-col justify-between">
          <div className="text-[10px] font-mono text-zinc-400 uppercase">Auto-Routing Engine</div>
          <div className="flex items-center justify-between gap-2 mt-1">
            <span className="text-xs font-mono font-bold text-emerald-400 flex items-center gap-1">
              <ShieldCheck className="w-4 h-4" /> ACTIVE
            </span>
            <button
              type="button"
              onClick={fetchRecommendations}
              disabled={loadingQueue}
              className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-mono text-zinc-200 flex items-center gap-1 cursor-pointer transition"
            >
              <RefreshCw className={`w-3 h-3 ${loadingQueue ? "animate-spin text-cyan-400" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </div>

      {toastMsg && (
        <div className="bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 px-4 py-2.5 rounded-xl text-xs font-mono flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 2. AUTOMATIC ROUTING QUEUE (REVIEW & APPROVE) */}
      <div className="bg-[#080c16] border border-white/10 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white font-display flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>Automatic Routing Recommendations (Review & Approve)</span>
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Each citizen report is automatically matched to the responsible department and its freest available team.
            </p>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => setShowAllCases(false)}
              className={`px-3 py-1.5 rounded-lg border cursor-pointer transition ${
                !showAllCases
                  ? "bg-cyan-600/20 border-cyan-500/40 text-cyan-300 font-bold"
                  : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white"
              }`}
            >
              Pending Review ({stats.pendingApproval})
            </button>
            <button
              type="button"
              onClick={() => setShowAllCases(true)}
              className={`px-3 py-1.5 rounded-lg border cursor-pointer transition ${
                showAllCases
                  ? "bg-cyan-600/20 border-cyan-500/40 text-cyan-300 font-bold"
                  : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white"
              }`}
            >
              All Cases ({stats.totalCases})
            </button>
          </div>
        </div>

        {loadingQueue ? (
          <div className="py-10 text-center text-xs font-mono text-zinc-500">
            Evaluating case categories, ward jurisdictions, and live team workloads...
          </div>
        ) : displayedItems.length === 0 ? (
          <div className="py-10 text-center space-y-2 bg-black/30 rounded-xl border border-white/5">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto opacity-80" />
            <div className="text-sm font-bold text-white">No Cases Pending Routing Approval</div>
            <p className="text-xs text-zinc-400 max-w-md mx-auto">
              When citizens submit new reports through the Citizen Portal, they will appear here automatically with the recommended department and free field team ready for your 1-click approval.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {displayedItems.map((item) => {
              const sel = overrides[item.case.id] || {
                departmentId: item.recommendation.department.id,
                teamId: item.recommendation.team?.id || "",
              };
              const selectedDeptObj = departmentSummary.find((d) => d.id === sel.departmentId);
              const deptTeams = selectedDeptObj?.teams || item.recommendation.availableTeams || [];

              return (
                <div
                  key={item.case.id}
                  className="bg-zinc-950/90 border border-white/10 hover:border-cyan-500/30 rounded-xl p-4 space-y-3 transition"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                    {/* Left: Case Summary */}
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono font-bold text-cyan-400">{item.case.id}</span>
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase ${
                            item.case.severity === "Critical"
                              ? "bg-red-500/20 text-red-400 border border-red-500/30"
                              : item.case.severity === "High"
                              ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                              : "bg-blue-500/15 text-blue-300"
                          }`}
                        >
                          {item.case.severity}
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 uppercase">
                          {item.case.status}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-400 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-emerald-400" />
                          {item.case.location?.address || item.case.wardZone || "Sector 62"}
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-white">{item.case.title}</h4>
                      <p className="text-xs text-zinc-400 line-clamp-2">{item.case.description}</p>

                      {/* AI Reasoning */}
                      <div className="bg-cyan-950/20 border border-cyan-500/20 rounded-lg p-2.5 text-[11px] text-cyan-200 space-y-1">
                        <div className="font-mono font-bold text-[10px] text-cyan-400 uppercase">
                          AI Routing Analysis ({item.recommendation.decisionType.replace(/_/g, " ")})
                        </div>
                        <ul className="list-disc list-inside text-zinc-300 space-y-0.5">
                          {item.recommendation.reasons.slice(0, 3).map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Right: Review Controls & Approve Button */}
                    <div className="lg:w-80 bg-black/50 border border-white/10 rounded-xl p-3.5 space-y-3 shrink-0">
                      <div className="space-y-1">
                        <label className="text-[10px] font-mono text-zinc-400 uppercase flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-cyan-400" /> Recommended Department
                        </label>
                        <select
                          value={sel.departmentId}
                          onChange={(e) => {
                            const newDeptId = e.target.value;
                            const newDept = departmentSummary.find((d) => d.id === newDeptId);
                            const firstFree = newDept?.teams[0]?.id || "";
                            setOverrides((prev) => ({
                              ...prev,
                              [item.case.id]: { departmentId: newDeptId, teamId: firstFree },
                            }));
                          }}
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                        >
                          {departmentSummary.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name} ({d.freeTeamsCount} free)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-mono text-zinc-400 uppercase flex items-center gap-1">
                          <Users className="w-3 h-3 text-emerald-400" /> Recommended Free Team
                        </label>
                        <select
                          value={sel.teamId}
                          onChange={(e) => {
                            const newTeamId = e.target.value;
                            setOverrides((prev) => ({
                              ...prev,
                              [item.case.id]: { ...sel, teamId: newTeamId },
                            }));
                          }}
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                        >
                          {deptTeams.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name} (Head: {t.teamHeadName || t.leadWorkerName} / {t.teamHeadUsername}) — {t.availability === "FREE" ? "FREE" : `${t.activeCasesCount} active`}
                            </option>
                          ))}
                        </select>
                      </div>

                      <button
                        type="button"
                        disabled={approvingId === item.case.id}
                        onClick={() => handleApproveAndDispatch(item)}
                        className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-mono font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition shadow-lg shadow-emerald-600/20"
                      >
                        <Check className="w-4 h-4" />
                        <span>
                          {approvingId === item.case.id
                            ? "Dispatching..."
                            : item.needsApproval
                            ? "Approve & Dispatch Now"
                            : "Re-Approve & Update Route"}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. DEPARTMENT & FREE TEAM AVAILABILITY MATRIX */}
      <div className="bg-[#080c16] border border-white/10 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
          <h3 className="text-xs font-mono font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-400" />
            Live Department & Team Availability
          </h3>
          <span className="text-[10px] font-mono text-zinc-500">Sorted by free capacity</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {departmentSummary.map((dept) => (
            <div key={dept.id} className="bg-black/40 border border-white/10 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">{dept.name}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold">
                  {dept.freeTeamsCount}/{dept.totalTeams} FREE
                </span>
              </div>
              <div className="space-y-1.5">
                {dept.teams.map((t) => (
                  <div key={t.id} className="flex items-center justify-between text-[11px] font-mono bg-zinc-900/70 px-2.5 py-1.5 rounded">
                    <div className="min-w-0 pr-2">
                      <div className="text-zinc-200 truncate font-semibold">{t.name}</div>
                      <div className="text-[10px] text-amber-400/90 truncate">
                        Head: {t.teamHeadName || t.leadWorkerName} ({t.teamHeadUsername})
                      </div>
                    </div>
                    <span
                      className={`shrink-0 font-bold ${
                        t.availability === "FREE"
                          ? "text-emerald-400"
                          : t.availability === "LOW_LOAD"
                          ? "text-amber-400"
                          : "text-red-400"
                      }`}
                    >
                      {t.availability === "FREE" ? "FREE" : `${t.activeCasesCount} active`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. ROUTING COPILOT CHAT */}
      <div className="flex flex-col h-[340px] bg-[#080808] border border-white/10 rounded-2xl overflow-hidden">
        <div className="bg-[#0a0a0a] px-4 py-2.5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4 text-cyan-400" />
            <span className="font-display font-medium text-white text-xs">Auto-Routing Query Assistant</span>
          </div>
          <span className="text-[10px] bg-cyan-500/10 text-cyan-400 font-mono border border-cyan-500/20 px-2 py-0.5 rounded">
            DB & Team Capacity Linked
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs leading-relaxed">
          {messages.map((m, idx) => (
            <div key={idx} className={`flex gap-2.5 ${m.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                  m.role === "user"
                    ? "bg-white/5 border-white/10 text-slate-300"
                    : "bg-cyan-500/10 border-cyan-500/30 text-cyan-400"
                }`}
              >
                {m.role === "user" ? <User className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
              </div>
              <div
                className={`p-3 rounded-lg max-w-[85%] border ${
                  m.role === "user"
                    ? "bg-white/5 border-white/10 text-slate-200"
                    : "bg-[#050505] border-white/5 text-slate-300"
                }`}
              >
                <p className="whitespace-pre-wrap font-sans">
                  {(m.text || "").split("\n").map((line, lIdx) => {
                    const boldRegex = /\*\*(.*?)\*\*/g;
                    let match;
                    const elements: React.ReactNode[] = [];
                    let lastIndex = 0;
                    while ((match = boldRegex.exec(line)) !== null) {
                      if (match.index > lastIndex) elements.push(line.substring(lastIndex, match.index));
                      elements.push(
                        <strong key={match.index} className="text-cyan-400 font-semibold">
                          {match[1]}
                        </strong>
                      );
                      lastIndex = match.index + match[0].length;
                    }
                    if (lastIndex < line.length) elements.push(line.substring(lastIndex));
                    return (
                      <React.Fragment key={lIdx}>
                        {elements}
                        {lIdx < (m.text || "").split("\n").length - 1 && <br />}
                      </React.Fragment>
                    );
                  })}
                </p>
              </div>
            </div>
          ))}
          {loadingChat && (
            <div className="text-zinc-400 text-[11px] font-mono animate-pulse">
              Checking department rosters & free squads...
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <div className="px-4 py-2 border-t border-white/5 flex gap-2 overflow-x-auto scrollbar-none bg-[#0a0a0a]">
          {quickPrompts.map((qp, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(qp.text)}
              className="text-[10px] font-mono bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 px-2.5 py-1 rounded whitespace-nowrap cursor-pointer transition"
            >
              {qp.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(input);
          }}
          className="p-2.5 bg-[#050505] border-t border-white/10 flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask which team is free, or where to route a case..."
            className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50"
          />
          <button
            type="submit"
            disabled={!input.trim() || loadingChat}
            className="bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white p-2 rounded-lg transition cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
