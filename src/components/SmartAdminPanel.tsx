import React, { useState } from "react";
import { motion } from "motion/react";
import { 
  Users, 
  Building, 
  TrendingUp, 
  FileText, 
  Bell, 
  History, 
  Settings, 
  Plus, 
  Trash2, 
  Shield, 
  Save, 
  Download,
  CheckCircle,
  AlertOctagon
} from "lucide-react";

interface SmartAdminPanelProps {
  auditLogs: any[];
  setAuditLogs: React.Dispatch<React.SetStateAction<any[]>>;
  addAuditLog: (type: "INFO" | "WARNING" | "CRITICAL" | "ACTION", message: string) => void;
  language: "en" | "hi";
}

export default function SmartAdminPanel({
  auditLogs,
  setAuditLogs,
  addAuditLog,
  language
}: SmartAdminPanelProps) {
  const isHindi = language === "hi";
  const [adminTab, setAdminTab] = useState<"users" | "departments" | "projects" | "reports" | "notifications" | "audit" | "settings">("users");

  // Users State
  const [users, setUsers] = useState([
    { id: "OP-01", username: "DINESH_SINGH", role: "Central Dispatch Chief", status: "Active" },
    { id: "OP-02", username: "AMIT_KUMAR", role: "Drone Squadron Operator", status: "Active" },
    { id: "OP-03", username: "NEHA_SHARMA", role: "Healthcare Coordinator", status: "On Duty" },
    { id: "OP-04", username: "SYSTEM_ROBOT", role: "YOLO Computer Vision", status: "Automated" }
  ]);
  const [newUsername, setNewUsername] = useState("");
  const [newUserRole, setNewUserRole] = useState("Drone Squadron Operator");

  // Departments
  const departments = [
    { id: "DEP-01", name: "Urban Planning & Spatial Twin", lead: "Dr. Dinesh Singh", strength: 14, budget: "$12.4M" },
    { id: "DEP-02", name: "Police Patrol & Drone Dispatch", lead: "Amit Kumar", strength: 32, budget: "$24.1M" },
    { id: "DEP-03", name: "Noida Trauma Healthcare Unit", lead: "Neha Sharma", strength: 48, budget: "$18.6M" },
    { id: "DEP-04", name: "Fire & Underpass Rescue Services", lead: "Rajesh Khanna", strength: 24, budget: "$14.2M" }
  ];

  // Projects
  const [projects, setProjects] = useState([
    { id: "PROJ-82", name: "Solar Rooftop Grid UP-62", department: "Urban Planning", progress: 85, status: "On Schedule" },
    { id: "PROJ-84", name: "YOLOv11 Computer Vision Upgrade", department: "Police Patrol", progress: 99, status: "Testing Phase" },
    { id: "PROJ-86", name: "Misting & Fogging Underpass Drone", department: "Fire & Rescue", progress: 40, status: "In Development" }
  ]);

  // System Notifications
  const [noticeMessage, setNoticeMessage] = useState("");
  const [noticeSent, setNoticeSent] = useState(false);

  // General Settings
  const [apiLatency, setApiLatency] = useState(15);
  const [sosTriageLevel, setSosTriageLevel] = useState("High");

  const handleAddUser = () => {
    if (!newUsername.trim()) return;
    const newUsr = {
      id: `OP-0${users.length + 1}`,
      username: newUsername.toUpperCase().replace(/\s+/g, "_"),
      role: newUserRole,
      status: "Active"
    };
    setUsers([...users, newUsr]);
    setNewUsername("");
    addAuditLog("ACTION", `Administrator created new Operator user: ${newUsr.username}`);
  };

  const handleDeleteUser = (id: string) => {
    const deleted = users.find(u => u.id === id);
    setUsers(users.filter(u => u.id !== id));
    if (deleted) {
      addAuditLog("WARNING", `Operator user deleted by Administrator: ${deleted.username}`);
    }
  };

  const handleSendNotice = () => {
    if (!noticeMessage.trim()) return;
    setNoticeSent(true);
    addAuditLog("CRITICAL", `System-wide Notification broadcasted: "${noticeMessage}"`);
    setTimeout(() => {
      setNoticeSent(false);
      setNoticeMessage("");
    }, 2500);
  };

  const handleDownloadReport = (reportType: string) => {
    addAuditLog("ACTION", `Municipal Report generated and exported: ${reportType}`);
    alert(`Report generated! [PDF Download Scheduled: ${reportType}_Sector62_2026.pdf]`);
  };

  return (
    <div className="space-y-6" id="admin-panel-root">
      {/* Top Welcome Panel */}
      <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full filter blur-xl pointer-events-none" />
        <div>
          <h2 className="text-xl md:text-2xl font-bold font-display text-white">
            {isHindi ? "प्रशासनिक कमान पैनल" : "Government Operations Panel"}
          </h2>
          <p className="text-zinc-400 text-xs md:text-sm font-sans mt-1">
            {isHindi 
              ? "नोएडा सेक्टर-62 कमांड सेंटर के विभाग, कर्मी, परियोजनाएं, रिपोर्ट और सिस्टम ऑडिट लॉग्स प्रबंधित करें।" 
              : "Manage municipal operators, department allocations, smart projects, export audit logs, and trigger broadcast notices."}
          </p>
        </div>
      </div>

      {/* Grid: Sub Tabs & Panel Workstation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Admin Sub-Tabs */}
        <div className="lg:col-span-3 bg-slate-950/40 border border-white/10 p-2.5 rounded-2xl flex flex-col gap-1 font-mono text-xs">
          <button
            onClick={() => setAdminTab("users")}
            className={`w-full text-left flex items-center gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${
              adminTab === "users" ? "bg-blue-600 text-white font-bold" : "text-zinc-400 hover:bg-white/5"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>{isHindi ? "कर्मी और भूमिकाएं" : "Operator Roles"}</span>
          </button>
          <button
            onClick={() => setAdminTab("departments")}
            className={`w-full text-left flex items-center gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${
              adminTab === "departments" ? "bg-blue-600 text-white font-bold" : "text-zinc-400 hover:bg-white/5"
            }`}
          >
            <Building className="w-4 h-4" />
            <span>{isHindi ? "नगर पालिका विभाग" : "Departments"}</span>
          </button>
          <button
            onClick={() => setAdminTab("projects")}
            className={`w-full text-left flex items-center gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${
              adminTab === "projects" ? "bg-blue-600 text-white font-bold" : "text-zinc-400 hover:bg-white/5"
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>{isHindi ? "सक्रिय परियोजनाएं" : "Smart Projects"}</span>
          </button>
          <button
            onClick={() => setAdminTab("reports")}
            className={`w-full text-left flex items-center gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${
              adminTab === "reports" ? "bg-blue-600 text-white font-bold" : "text-zinc-400 hover:bg-white/5"
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>{isHindi ? "रिपोर्ट तैयार करें" : "Municipal Reports"}</span>
          </button>
          <button
            onClick={() => setAdminTab("notifications")}
            className={`w-full text-left flex items-center gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${
              adminTab === "notifications" ? "bg-blue-600 text-white font-bold" : "text-zinc-400 hover:bg-white/5"
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>{isHindi ? "प्रसारण सूचनाएं" : "Broadcast Notices"}</span>
          </button>
          <button
            onClick={() => setAdminTab("audit")}
            className={`w-full text-left flex items-center gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${
              adminTab === "audit" ? "bg-blue-600 text-white font-bold" : "text-zinc-400 hover:bg-white/5"
            }`}
          >
            <History className="w-4 h-4" />
            <span>{isHindi ? "सुरक्षा ऑडिट लॉग" : "Operations Audit"}</span>
          </button>
          <button
            onClick={() => setAdminTab("settings")}
            className={`w-full text-left flex items-center gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${
              adminTab === "settings" ? "bg-blue-600 text-white font-bold" : "text-zinc-400 hover:bg-white/5"
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>{isHindi ? "सिस्टम सेटिंग्स" : "System Settings"}</span>
          </button>
        </div>

        {/* Right column: Workstation Content */}
        <div className="lg:col-span-9 bg-slate-900/40 border border-white/10 p-6 rounded-2xl min-h-[380px]">
          {/* USER MANAGEMENT */}
          {adminTab === "users" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <span className="text-xs font-mono font-bold text-white uppercase flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-blue-400" /> OPERATOR USER MATRIX
                </span>
                <span className="text-[10px] text-zinc-500 font-mono">Real-time Roles</span>
              </div>

              {/* Add User Form */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 bg-black/20 p-4 border border-white/5 rounded-xl font-mono text-xs items-end">
                <div className="md:col-span-5 space-y-1">
                  <label className="text-zinc-500 text-[10px] uppercase block">Operator Name</label>
                  <input
                    type="text"
                    placeholder="e.g. AMIT_KUMAR"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white focus:outline-none focus:border-blue-500/40"
                  />
                </div>
                <div className="md:col-span-5 space-y-1">
                  <label className="text-zinc-500 text-[10px] uppercase block">Core Role</label>
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white"
                  >
                    <option value="Central Dispatch Chief">Central Dispatch Chief</option>
                    <option value="Drone Squadron Operator">Drone Squadron Operator</option>
                    <option value="Healthcare Coordinator">Healthcare Coordinator</option>
                  </select>
                </div>
                <button
                  onClick={handleAddUser}
                  className="md:col-span-2 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-3 rounded-lg flex items-center justify-center gap-1 text-xs cursor-pointer h-9"
                >
                  <Plus className="w-4 h-4" /> ADD
                </button>
              </div>

              {/* Table of Users */}
              <div className="border border-white/5 rounded-xl overflow-hidden bg-black/10">
                <table className="w-full text-left border-collapse font-mono text-xs">
                  <thead>
                    <tr className="border-b border-white/5 text-zinc-500 text-[10px] uppercase bg-black/30">
                      <th className="p-3">ID</th>
                      <th className="p-3">Operator Name</th>
                      <th className="p-3">Municipal Duty Role</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-white/2 transition-colors">
                        <td className="p-3 text-zinc-500">{u.id}</td>
                        <td className="p-3 text-white font-bold">{u.username}</td>
                        <td className="p-3 text-zinc-400">{u.role}</td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[9px] rounded font-bold">
                            {u.status}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          {u.id !== "OP-01" && u.id !== "OP-04" ? (
                            <button
                              onClick={() => handleDeleteUser(u.id)}
                              className="text-red-400 hover:text-red-600 p-1 rounded hover:bg-red-500/10 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <span className="text-[10px] text-zinc-600">Locked</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* DEPARTMENTS */}
          {adminTab === "departments" && (
            <div className="space-y-4">
              <span className="text-xs font-mono font-bold text-white uppercase flex items-center gap-1.5 border-b border-white/5 pb-2">
                <Building className="w-4 h-4 text-blue-400" /> NOIDA SECTOR-62 DEPARTMENTS OVERSIGHT
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {departments.map((dep) => (
                  <div key={dep.id} className="bg-black/30 p-4 border border-white/5 rounded-xl space-y-2 text-xs font-mono">
                    <div className="flex justify-between items-center border-b border-white/5 pb-1.5">
                      <span className="text-white font-bold">{dep.name}</span>
                      <span className="text-zinc-500 text-[10px]">{dep.id}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center text-[10px] py-1">
                      <div className="bg-slate-950/80 p-2 rounded-lg">
                        <span className="text-zinc-500 block mb-1">Director</span>
                        <span className="text-white font-bold">{dep.lead}</span>
                      </div>
                      <div className="bg-slate-950/80 p-2 rounded-lg">
                        <span className="text-zinc-500 block mb-1">Strength</span>
                        <span className="text-white font-bold">{dep.strength} Staff</span>
                      </div>
                      <div className="bg-slate-950/80 p-2 rounded-lg">
                        <span className="text-zinc-500 block mb-1">Budget Allocation</span>
                        <span className="text-emerald-400 font-bold">{dep.budget}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PROJECTS */}
          {adminTab === "projects" && (
            <div className="space-y-4">
              <span className="text-xs font-mono font-bold text-white uppercase flex items-center gap-1.5 border-b border-white/5 pb-2">
                <TrendingUp className="w-4 h-4 text-blue-400" /> ACTIVE SMART CITY PROJECTS
              </span>
              <div className="space-y-3.5">
                {projects.map((p) => (
                  <div key={p.id} className="bg-black/30 p-4 border border-white/5 rounded-xl space-y-2 text-xs font-mono">
                    <div className="flex justify-between">
                      <span className="text-white font-bold">{p.name}</span>
                      <span className="text-emerald-400 font-bold text-[10px]">{p.status}</span>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] text-zinc-500">
                        <span>Milestone Progress:</span>
                        <span>{p.progress}% Completed</span>
                      </div>
                      <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                        <div className="bg-blue-600 h-full" style={{ width: `${p.progress}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* REPORTS */}
          {adminTab === "reports" && (
            <div className="space-y-4">
              <span className="text-xs font-mono font-bold text-white uppercase flex items-center gap-1.5 border-b border-white/5 pb-2">
                <FileText className="w-4 h-4 text-blue-400" /> EXPORT SYSTEM & INCIDENT REPORTS
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-black/30 p-4 border border-white/5 rounded-xl flex flex-col justify-between h-36">
                  <div className="text-xs font-mono space-y-1">
                    <span className="text-white font-bold block">1. Traffic Speed & Overrides</span>
                    <p className="text-[10px] text-zinc-500 font-sans leading-relaxed">
                      Indexes average road speed, congestion index percentages, and signal timers.
                    </p>
                  </div>
                  <button
                    onClick={() => handleDownloadReport("TRAFFIC")}
                    className="bg-blue-600 hover:bg-blue-500 text-white py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase cursor-pointer flex items-center justify-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" /> EXPORT PDF REPORT
                  </button>
                </div>

                <div className="bg-black/30 p-4 border border-white/5 rounded-xl flex flex-col justify-between h-36">
                  <div className="text-xs font-mono space-y-1">
                    <span className="text-white font-bold block">2. Security Threats & SOS SOPs</span>
                    <p className="text-[10px] text-zinc-500 font-sans leading-relaxed">
                      Compiles active fire, medical, underpass flood events, confidence ratings, and dispatches.
                    </p>
                  </div>
                  <button
                    onClick={() => handleDownloadReport("SECURITY_SOP")}
                    className="bg-blue-600 hover:bg-blue-500 text-white py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase cursor-pointer flex items-center justify-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" /> EXPORT PDF REPORT
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* BROADCAST NOTIFICATIONS */}
          {adminTab === "notifications" && (
            <div className="space-y-4 font-mono text-xs">
              <span className="text-xs font-bold text-white uppercase flex items-center gap-1.5 border-b border-white/5 pb-2">
                <Bell className="w-4 h-4 text-blue-400 animate-pulse" /> BROADCAST SYSTEM-WIDE NOTICE
              </span>
              <div className="bg-black/20 p-5 border border-white/5 rounded-xl space-y-4">
                <p className="text-zinc-400 text-xs font-sans leading-relaxed">
                  Post dynamic notices or warnings visible to operators, responder terminals, and citizens.
                </p>
                <div className="space-y-1">
                  <label className="text-zinc-500 text-[10px] uppercase">Notice Text</label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Noida Sector-62 Underpass flooded. Drones deployed. Please bypass Spine Road."
                    value={noticeMessage}
                    onChange={(e) => setNoticeMessage(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 rounded-lg p-3 text-white font-sans focus:outline-none focus:border-blue-500/40 text-xs"
                  />
                </div>
                <button
                  onClick={handleSendNotice}
                  className="bg-red-600 hover:bg-red-500 text-white font-bold py-2 px-4 rounded-xl text-xs uppercase cursor-pointer"
                >
                  DISPATCH SYSTEM NOTICE
                </button>

                {noticeSent && (
                  <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-3 rounded-lg text-xs flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    <span>BROADCAST DISPATCHED: Notice is registered in Operations Ledger.</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* AUDIT LOGS LEDGER */}
          {adminTab === "audit" && (
            <div className="space-y-4 font-mono text-xs">
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <span className="text-xs font-bold text-white uppercase flex items-center gap-1.5">
                  <History className="w-4 h-4 text-blue-400" /> CENTRAL SYSTEM AUDIT LOGS
                </span>
                <button
                  onClick={() => {
                    setAuditLogs([]);
                    addAuditLog("INFO", "Ops Ledger manually cleared by admin command.");
                  }}
                  className="text-[9px] bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 px-2.5 py-1 rounded cursor-pointer transition-colors"
                >
                  CLEAR LEDGER
                </button>
              </div>

              <div className="border border-white/5 rounded-xl overflow-hidden bg-black/10 max-h-[300px] overflow-y-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 text-zinc-500 text-[10px] uppercase bg-black/30">
                      <th className="p-3">Time</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Audit Details</th>
                      <th className="p-3">Duty Operator</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {auditLogs.map((log, index) => (
                      <tr key={index} className="hover:bg-white/2 transition-colors">
                        <td className="p-3 text-zinc-500 text-[10px]">{log.timestamp}</td>
                        <td className="p-3">
                          <span className={`px-1.5 py-0.2 rounded text-[8px] font-bold ${
                            log.type === "CRITICAL" ? "bg-red-500/15 text-red-400" : "bg-cyan-500/15 text-cyan-400"
                          }`}>
                            {log.type}
                          </span>
                        </td>
                        <td className="p-3 text-zinc-300 font-sans text-[11px] leading-relaxed">{log.message}</td>
                        <td className="p-3 text-zinc-500 font-bold">{log.operator}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {adminTab === "settings" && (
            <div className="space-y-4 font-mono text-xs">
              <span className="text-xs font-bold text-white uppercase flex items-center gap-1.5 border-b border-white/5 pb-2">
                <Settings className="w-4 h-4 text-blue-400" /> CENTRAL SYSTEM SETTINGS
              </span>
              <div className="bg-black/20 p-5 border border-white/5 rounded-xl space-y-4">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-400">Target AI processing Latency ({apiLatency}ms)</span>
                    <span className="text-blue-400 font-bold">{apiLatency} ms</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="100"
                    value={apiLatency}
                    onChange={(e) => setApiLatency(parseInt(e.target.value))}
                    className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                </div>

                <div className="space-y-1 pt-2">
                  <label className="text-zinc-500 text-[10px] uppercase block">Emergency SOS Dispatch Triage</label>
                  <select
                    value={sosTriageLevel}
                    onChange={(e) => setSosTriageLevel(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-white"
                  >
                    <option value="High">Standard high triage response (Drones & Ambulances)</option>
                    <option value="Medium">Medium triage checks (Manual patrol verifications)</option>
                  </select>
                </div>

                <button
                  onClick={() => {
                    addAuditLog("ACTION", "General System parameters successfully saved.");
                    alert("System Parameters Saved! Changes deployed to cloud config.");
                  }}
                  className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-4 rounded-xl text-xs uppercase cursor-pointer"
                >
                  SAVE PARAMETERS
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
