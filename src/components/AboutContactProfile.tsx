import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { 
  Building, 
  Mail, 
  Phone, 
  MapPin, 
  User, 
  ShieldCheck, 
  Key, 
  FileText, 
  Globe, 
  Sparkles, 
  Sun, 
  Volume2, 
  Eye,
  Users,
  HardHat,
  Shield,
  Search,
  Database,
  CheckCircle2,
  RefreshCw,
  Radio,
  Lock
} from "lucide-react";

interface AboutContactProfileProps {
  viewType: "about" | "contact" | "profile";
  language: "en" | "hi";
  officer: { username: string; role: string; lastLogin: string };
  textScale: number;
  setTextScale: (scale: number) => void;
  highContrast: boolean;
  setHighContrast: (contrast: boolean) => void;
}

export default function AboutContactProfile({
  viewType,
  language,
  officer,
  textScale,
  setTextScale,
  highContrast,
  setHighContrast
}: AboutContactProfileProps) {
  const isHindi = language === "hi";

  const roleStr = (officer?.role || "").toLowerCase();
  const isCitizen = roleStr.includes("citizen");
  const isFieldWorker = roleStr.includes("field");
  const isAdmin = !isCitizen && !isFieldWorker;

  // Contact States
  const [msgName, setMsgName] = useState("");
  const [msgEmail, setMsgEmail] = useState("");
  const [msgBody, setMsgBody] = useState("");
  const [msgSent, setMsgSent] = useState(false);

  // Registered Users Directory State (Admin clearance only)
  const [usersList, setUsersList] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userRoleFilter, setUserRoleFilter] = useState<string>("ALL");
  const [userSearchTerm, setUserSearchTerm] = useState("");

  const fetchRegisteredUsers = async () => {
    if (!isAdmin) return;
    setLoadingUsers(true);
    try {
      const token = localStorage.getItem("metropolis_auth_token");
      const res = await fetch("/api/auth/users", {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const data = await res.json();
        setUsersList(data);
      }
    } catch (e) {
      console.error("Failed to fetch registered users directory:", e);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (viewType === "profile" && isAdmin) {
      fetchRegisteredUsers();
    }
  }, [viewType, isAdmin]);

  const filteredUsers = usersList.filter(u => {
    const roleMatches = userRoleFilter === "ALL" || 
      (userRoleFilter === "ADMIN" && (u.role?.toLowerCase().includes("admin"))) ||
      (userRoleFilter === "FIELD" && (u.role?.toLowerCase().includes("field"))) ||
      (userRoleFilter === "CITIZEN" && (u.role?.toLowerCase().includes("citizen")));

    const query = userSearchTerm.toLowerCase();
    const textMatches = !userSearchTerm.trim() || 
      u.username?.toLowerCase().includes(query) ||
      u.name?.toLowerCase().includes(query) ||
      u.department?.toLowerCase().includes(query) ||
      u.team?.toLowerCase().includes(query) ||
      u.phone?.toLowerCase().includes(query);

    return roleMatches && textMatches;
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    setMsgSent(true);
    setTimeout(() => {
      setMsgSent(false);
      setMsgName("");
      setMsgEmail("");
      setMsgBody("");
      alert("Message dispatched! A municipal supervisor has registered your suggestion.");
    }, 1500);
  };

  return (
    <div className="space-y-6" id="about-contact-profile-view">
      {/* 1. ABOUT VIEW */}
      {viewType === "about" && (
        <div className="space-y-6">
          {/* Header */}
          <div className="bg-slate-900/40 border border-white/10 rounded-2xl p-6 relative overflow-hidden">
            <h2 className="text-xl md:text-2xl font-bold font-display text-white">
              {isHindi ? "स्मार्ट सिटी नोएडा के बारे में" : "About Noida Smart Initiative"}
            </h2>
            <p className="text-zinc-400 text-xs md:text-sm mt-1">
              {isHindi 
                ? "कृत्रिम बुद्धिमत्ता, सतत बिजली ग्रिड और डिजिटल ट्विन नवाचार के क्षेत्र में विश्व-स्तरीय शहरी क्रांति।" 
                : "A world-class urban renewal movement driven by secure AI modeling, renewable solar microgrids, and spatial telemetry."}
            </p>
          </div>

          {/* Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-950/40 border border-white/10 p-6 rounded-2xl space-y-3.5">
              <h3 className="text-base font-bold font-display text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-400" />
                {isHindi ? "हमारा दृष्टिकोण" : "Our Core Mission"}
              </h3>
              <p className="text-zinc-400 text-xs md:text-sm leading-relaxed font-sans">
                {isHindi 
                  ? "नोएडा सेक्टर-62 को भारत का सबसे सुरक्षित, हरित और तकनीकी रूप से अग्रणी हब बनाना। हम अत्याधुनिक कृत्रिम बुद्धिमत्ता (AI) एल्गोरिदम और रीयल-टाइम ट्रैफिक लाइट ओवरराइड के माध्यम से लाखों यात्रियों के समय की बचत करते हैं और सतत जीवन सुनिश्चित करते हैं।"
                  : "To transform Sector-62 Noida into India's premier, carbon-neutral safe urban corridor. By merging real-time sensor loops with advanced predictive modeling, we actively eliminate traffic delays, secure commuters, and guarantee clean environment standards."}
              </p>
            </div>

            <div className="bg-slate-950/40 border border-white/10 p-6 rounded-2xl space-y-3.5">
              <h3 className="text-base font-bold font-display text-white flex items-center gap-2">
                <Globe className="w-5 h-5 text-emerald-400" />
                {isHindi ? "विश्व-स्तरीय तकनीक" : "Government-Grade Tech"}
              </h3>
              <p className="text-zinc-400 text-xs md:text-sm leading-relaxed font-sans">
                {isHindi 
                  ? "यह पोर्टल यूलों (YOLOv11) कंप्यूटर विज़न, स्वायत्त वायु सर्वेक्षण ड्रोन प्रणालियों, पर्यावरण सेंसर ग्रिड, और जीआईएस मैपिंग के साथ एकीकृत है ताकि सभी विभागों को तुरंत डेटा मिल सके।"
                  : "Leveraging integrated YOLOv11 deep neural vision frameworks, autonomous Drone dispatch sequences, acoustic and flood sensory nodes, and precise geographical layers to streamline emergency dispatches."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 2. CONTACT VIEW */}
      {viewType === "contact" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Contact Directory */}
          <div className="lg:col-span-5 bg-slate-900/40 border border-white/10 p-6 rounded-2xl space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <h3 className="text-sm font-bold font-display text-white tracking-wider uppercase border-b border-white/5 pb-2">
                {isHindi ? "नगर निगम निर्देशिका" : "Municipal Directory"}
              </h3>
              <div className="space-y-3 text-xs font-mono">
                <div className="flex items-center gap-3">
                  <span className="p-2 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-lg">
                    <Phone className="w-4 h-4" />
                  </span>
                  <div>
                    <span className="text-zinc-500 text-[10px] uppercase block">Emergency Command Hotline</span>
                    <span className="text-white font-bold">+91 120 440-SOP-62</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="p-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg">
                    <Mail className="w-4 h-4" />
                  </span>
                  <div>
                    <span className="text-zinc-500 text-[10px] uppercase block">Operations Mailroom</span>
                    <span className="text-white font-bold">command.sec62@noida.gov.in</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="p-2 bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded-lg">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <div>
                    <span className="text-zinc-500 text-[10px] uppercase block">Command Center Office</span>
                    <span className="text-white font-bold">Noida Sector 62, Spine Road Corridor</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#12131a] rounded-lg p-3 text-zinc-400 text-[10px] leading-relaxed font-sans">
              ℹ️ Noida Command Hub operations run 24/7. Average response delay for standard issues is &lt; 15 minutes.
            </div>
          </div>

          {/* Contact Form */}
          <form onSubmit={handleSendMessage} className="lg:col-span-7 bg-slate-900/40 border border-white/10 p-6 rounded-2xl space-y-4 font-mono text-xs">
            <h3 className="text-sm font-bold font-display text-white tracking-wider uppercase border-b border-white/5 pb-2">
              {isHindi ? "सुझाव या शिकायत भेजें" : "Submit Suggestion or Feedback"}
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-zinc-500 text-[10px] uppercase">Your Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. AMIT KASHYAP"
                  value={msgName}
                  onChange={(e) => setMsgName(e.target.value)}
                  className="w-full bg-slate-950 border border-white/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500/40 font-sans text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-zinc-500 text-[10px] uppercase">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="amit@gmail.com"
                  value={msgEmail}
                  onChange={(e) => setMsgEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-white/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500/40 font-sans text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-zinc-500 text-[10px] uppercase">Feedback Description</label>
              <textarea
                rows={3}
                required
                placeholder="Suggest upgrades to traffic light timing or describe public grievances..."
                value={msgBody}
                onChange={(e) => setMsgBody(e.target.value)}
                className="w-full bg-slate-950 border border-white/10 rounded-lg p-2.5 text-white font-sans text-xs focus:outline-none focus:border-blue-500/40"
              />
            </div>

            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-5 rounded-xl uppercase text-xs cursor-pointer transition-colors"
            >
              DISPATCH FEEDBACK
            </button>
          </form>
        </div>
      )}

      {/* 3. PROFILE VIEW */}
      {viewType === "profile" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Identity Card */}
          <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 to-slate-950 border border-white/10 p-6 rounded-3xl space-y-6 relative overflow-hidden shadow-2xl flex flex-col justify-between">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/10 rounded-full filter blur-xl" />
            
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                  {isCitizen ? "Noida Citizen Digital ID" : isFieldWorker ? "Noida Field Resolver License" : "Noida Command Authority License"}
                </span>
                <span className={`font-mono text-[9px] border px-2.5 py-0.5 rounded font-bold ${
                  isCitizen ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" :
                  isFieldWorker ? "text-amber-400 bg-amber-500/10 border-amber-500/20" :
                  "text-blue-400 bg-blue-500/10 border-blue-500/20"
                }`}>
                  {isCitizen ? "VERIFIED CITIZEN" : isFieldWorker ? "TACTICAL RESOLVER" : "CLEARANCE LEVEL 4"}
                </span>
              </div>

              {/* ID info */}
              <div className="flex items-center gap-4">
                <div className={`w-14 h-14 rounded-2xl bg-slate-950 border flex items-center justify-center shadow-inner ${
                  isCitizen ? "text-emerald-400 border-emerald-500/30" :
                  isFieldWorker ? "text-amber-400 border-amber-500/30" :
                  "text-blue-400 border-blue-500/30"
                }`}>
                  {isCitizen ? <User className="w-6 h-6" /> : isFieldWorker ? <HardHat className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
                </div>
                <div className="font-mono text-xs">
                  <span className="text-white font-bold text-sm block tracking-wider uppercase">{officer.username}</span>
                  <span className="text-zinc-400 text-[10px] block mt-0.5">
                    {isCitizen ? "Citizen Grievance Reporter" : isFieldWorker ? "Field Operations Specialist (Resolver)" : "Command Supervisor (Full Clearance)"}
                  </span>
                </div>
              </div>

              <div className="border-t border-white/5 pt-4 space-y-2.5 font-mono text-[11px] text-zinc-400">
                <div className="flex justify-between">
                  <span>ZONE ASSIGNMENT:</span>
                  <span className="text-white font-bold">SECTOR 62 CORRIDOR</span>
                </div>
                <div className="flex justify-between">
                  <span>DATA ACCESS LEVEL:</span>
                  <span className={`font-bold ${isCitizen ? "text-emerald-400" : isFieldWorker ? "text-amber-400" : "text-sky-400"}`}>
                    {isCitizen ? "Reporter Privacy Partition" : isFieldWorker ? "Assigned Hazard Coordinates" : "Full City Oversight & Intelligence"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>LAST LOGIN STAMP:</span>
                  <span className="text-white">{officer.lastLogin || "Active Session"}</span>
                </div>
              </div>
            </div>

            <div className={`border p-3 rounded-xl flex items-center gap-2.5 text-[10px] font-mono ${
              isCitizen ? "bg-emerald-950/20 border-emerald-500/20 text-emerald-400" :
              isFieldWorker ? "bg-amber-950/20 border-amber-500/20 text-amber-400" :
              "bg-blue-950/20 border-blue-500/20 text-blue-400"
            }`}>
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                {isCitizen 
                  ? "Identity and reports sealed under Section 43A of IT Act. Resolvers cannot access your contact details."
                  : isFieldWorker 
                  ? "Resolver Protocol: Respect victim secrecy. Technical hazard execution only."
                  : "Central Command Authority: Authorized to inspect full citizen and field incident dossiers."}
              </span>
            </div>
          </div>

          {/* Accessibility Settings */}
          <div className="lg:col-span-7 bg-slate-900/40 border border-white/10 p-6 rounded-2xl space-y-6 font-mono text-xs">
            <h3 className="text-sm font-bold font-display text-white tracking-wider uppercase border-b border-white/5 pb-2">
              {isHindi ? "अधिगम्यता और डिस्प्ले विकल्प" : "Accessibility & UI Customization"}
            </h3>

            {/* Scale Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-400 flex items-center gap-1.5"><Volume2 className="w-4 h-4 text-blue-400" /> Font Text Scaling</span>
                <span className="text-white font-bold">{textScale}x Scale</span>
              </div>
              <div className="flex gap-2">
                {[1, 1.15, 1.3, 1.5].map((scale) => (
                  <button
                    key={scale}
                    onClick={() => setTextScale(scale)}
                    className={`flex-1 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-all ${
                      textScale === scale 
                        ? "bg-blue-600 border-blue-500 text-white" 
                        : "bg-black/30 border-white/5 text-zinc-500 hover:text-white"
                    }`}
                  >
                    {scale}x
                  </button>
                ))}
              </div>
            </div>

            {/* High Contrast */}
            <div className="flex items-center justify-between p-3 bg-black/30 border border-white/5 rounded-xl">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg">
                  <Eye className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-white font-bold block text-xs">High Contrast Mode</span>
                  <span className="text-[10px] text-zinc-500">Sharpen borders and black depths</span>
                </div>
              </div>
              <button
                onClick={() => setHighContrast(!highContrast)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  highContrast 
                    ? "bg-emerald-600 text-white" 
                    : "bg-slate-800 text-zinc-400"
                }`}
              >
                {highContrast ? "ACTIVE" : "INACTIVE"}
              </button>
            </div>
          </div>

          {/* 3A. CITIZEN PRIVACY & SAFETY PROTECTION CONSOLE */}
          {isCitizen && (
            <div className="lg:col-span-12 bg-slate-900/60 border border-emerald-500/20 p-6 rounded-3xl space-y-6 shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-emerald-400" />
                    <h3 className="text-base font-bold text-white font-display">
                      {isHindi ? "नागरिक गोपनीयता और सुरक्षा कंसोल" : "Citizen Privacy & Safety Protection Console"}
                    </h3>
                    <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-full font-bold">
                      DPDP ACT 2023 COMPLIANT
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">
                    Your personal identity, phone number, and location history are legally sealed from field resolving squads and third parties.
                  </p>
                </div>
              </div>

              {/* Citizen Protection Guarantees */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-black/40 border border-emerald-500/20 p-4 rounded-2xl space-y-2">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase font-mono">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Victim & Reporter Secrecy</span>
                  </div>
                  <p className="text-zinc-300 text-xs leading-relaxed">
                    Field operatives (PWD, Jal Board, Electrical crews) only receive the technical problem description and coordinates. They never receive your phone number or private address.
                  </p>
                </div>

                <div className="bg-black/40 border border-blue-500/20 p-4 rounded-2xl space-y-2">
                  <div className="flex items-center gap-2 text-blue-400 font-bold text-xs uppercase font-mono">
                    <Lock className="w-4 h-4" />
                    <span>Cryptographic Audit Trails</span>
                  </div>
                  <p className="text-zinc-300 text-xs leading-relaxed">
                    Every state transition, field inspection note, and photographic evidence submission is timestamped and cryptographically hashed in our immutable audit ledger.
                  </p>
                </div>

                <div className="bg-black/40 border border-purple-500/20 p-4 rounded-2xl space-y-2">
                  <div className="flex items-center gap-2 text-purple-400 font-bold text-xs uppercase font-mono">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Right of Verification</span>
                  </div>
                  <p className="text-zinc-300 text-xs leading-relaxed">
                    A case cannot be officially closed until you review the field squad's resolution photo and rate the quality of repair in the citizen portal.
                  </p>
                </div>
              </div>

              {/* 24/7 Verified Emergency Helplines */}
              <div className="space-y-3 pt-2">
                <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider block font-bold">
                  24/7 Verified Municipal Emergency Hotlines (Noida Sector-62 Hub):
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 font-mono text-xs">
                  <div className="bg-black/50 border border-white/5 p-3 rounded-xl text-center">
                    <span className="text-zinc-500 text-[10px] block">POLICE EMERGENCY</span>
                    <span className="text-white font-bold text-base block mt-0.5">112</span>
                    <span className="text-emerald-400 text-[9px] block">Toll-Free 24x7</span>
                  </div>
                  <div className="bg-black/50 border border-white/5 p-3 rounded-xl text-center">
                    <span className="text-zinc-500 text-[10px] block">WOMEN HELPLINE</span>
                    <span className="text-white font-bold text-base block mt-0.5">1090</span>
                    <span className="text-purple-400 text-[9px] block">Confidential</span>
                  </div>
                  <div className="bg-black/50 border border-white/5 p-3 rounded-xl text-center">
                    <span className="text-zinc-500 text-[10px] block">FIRE EMERGENCY</span>
                    <span className="text-white font-bold text-base block mt-0.5">101</span>
                    <span className="text-rose-400 text-[9px] block">Sec-58 Station</span>
                  </div>
                  <div className="bg-black/50 border border-white/5 p-3 rounded-xl text-center">
                    <span className="text-zinc-500 text-[10px] block">NOIDA JAL BOARD</span>
                    <span className="text-white font-bold text-xs block mt-1">0120-2422201</span>
                    <span className="text-sky-400 text-[9px] block">Water Supply</span>
                  </div>
                  <div className="bg-black/50 border border-white/5 p-3 rounded-xl text-center">
                    <span className="text-zinc-500 text-[10px] block">ELECTRICITY (PVVNL)</span>
                    <span className="text-white font-bold text-base block mt-0.5">1912</span>
                    <span className="text-amber-400 text-[9px] block">Substation 4</span>
                  </div>
                  <div className="bg-black/50 border border-white/5 p-3 rounded-xl text-center">
                    <span className="text-zinc-500 text-[10px] block">AMBULANCE (EMRI)</span>
                    <span className="text-white font-bold text-base block mt-0.5">108</span>
                    <span className="text-emerald-400 text-[9px] block">Fortis / Govt</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3B. FIELD OPERATIVE TACTICAL RESOLVER CENTER */}
          {isFieldWorker && (
            <div className="lg:col-span-12 bg-slate-900/60 border border-amber-500/20 p-6 rounded-3xl space-y-6 shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <HardHat className="w-5 h-5 text-amber-400" />
                    <h3 className="text-base font-bold text-white font-display">
                      {isHindi ? "फील्ड रिज़ॉल्वर टैक्टिकल ऑपरेशंस कंसोल" : "Field Resolver Tactical Operations Console"}
                    </h3>
                    <span className="text-[10px] font-mono bg-amber-500/20 text-amber-400 border border-amber-500/30 px-2.5 py-0.5 rounded-full font-bold">
                      RESOLVER SQUAD ACCESS
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">
                    Tactical triage, equipment dispatch, and on-site physical rectification. Protect citizen reporter privacy at all times.
                  </p>
                </div>
              </div>

              {/* Resolver Code of Conduct & Scope */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-black/40 border border-amber-500/20 p-4 rounded-2xl space-y-2">
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase font-mono">
                    <HardHat className="w-4 h-4" />
                    <span>Tactical Mission Scope</span>
                  </div>
                  <p className="text-zinc-300 text-xs leading-relaxed">
                    Your mandate is on-site resolution of civic hazards (potholes, water ruptures, cable faults). Follow standard operating procedures (SOP) assigned to your gang.
                  </p>
                </div>

                <div className="bg-black/40 border border-emerald-500/20 p-4 rounded-2xl space-y-2">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase font-mono">
                    <Shield className="w-4 h-4" />
                    <span>Citizen Secrecy Protocol</span>
                  </div>
                  <p className="text-zinc-300 text-xs leading-relaxed">
                    Never ask for or record citizen personal contact numbers. Citizen identities are shielded under municipal privacy regulations. Route any queries via Central Dispatch.
                  </p>
                </div>

                <div className="bg-black/40 border border-sky-500/20 p-4 rounded-2xl space-y-2">
                  <div className="flex items-center gap-2 text-sky-400 font-bold text-xs uppercase font-mono">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Photographic Work Proof</span>
                  </div>
                  <p className="text-zinc-300 text-xs leading-relaxed">
                    Always upload geo-tagged photo proof showing the rectified hazard before marking cases as resolved. Verification is automatically queued for citizen sign-off.
                  </p>
                </div>
              </div>

              {/* Tactical Supervisory Dispatch Bridge */}
              <div className="bg-black/40 border border-white/5 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-xs font-mono text-zinc-400 uppercase font-bold flex items-center gap-2">
                    <Radio className="w-4 h-4 text-amber-400" />
                    <span>Emergency Supervisory Dispatch Bridge</span>
                  </span>
                  <p className="text-xs text-zinc-400">
                    Need additional shoring, high-capacity vacuum trucks, or police traffic cordons? Contact Command Dispatch.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono text-xs font-bold">
                    VHF Radio: CH-04
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400 font-mono text-xs font-bold">
                    Hotline: 0120-2422000
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3C. REGISTERED USERS & PERSONNEL DIRECTORY (ADMIN ONLY) */}
          {isAdmin && (
            <div className="lg:col-span-12 bg-slate-900/60 border border-white/10 p-6 rounded-3xl space-y-5 shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Database className="w-5 h-5 text-sky-400" />
                    <h3 className="text-base font-bold text-white font-display">
                      {isHindi ? "पंजीकृत उपयोगकर्ता और कार्मिक निर्देशिका" : "Registered Users & Personnel Directory"}
                    </h3>
                    <span className="text-[10px] font-mono bg-sky-500/20 text-sky-400 border border-sky-500/30 px-2 py-0.5 rounded-full font-bold">
                      SQLite & JSON Live Sync ({filteredUsers.length} Users)
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">
                    Database-backed administrative audit ledger of authenticated personnel across Citizens, Field Ops Squads, and Command Authority.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={fetchRegisteredUsers}
                    disabled={loadingUsers}
                    className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-300 font-mono flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingUsers ? "animate-spin text-sky-400" : ""}`} />
                    <span>Refresh DB</span>
                  </button>
                </div>
              </div>

              {/* Quick Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-black/40 border border-white/5 p-3 rounded-xl">
                  <span className="text-[10px] text-zinc-500 font-mono uppercase block">Total Accounts</span>
                  <span className="text-lg font-bold text-white font-mono">{usersList.length}</span>
                </div>
                <div className="bg-black/40 border border-emerald-500/20 p-3 rounded-xl">
                  <span className="text-[10px] text-emerald-400 font-mono uppercase block">Registered Citizens</span>
                  <span className="text-lg font-bold text-emerald-300 font-mono">
                    {usersList.filter(u => u.role?.toLowerCase().includes("citizen")).length}
                  </span>
                </div>
                <div className="bg-black/40 border border-amber-500/20 p-3 rounded-xl">
                  <span className="text-[10px] text-amber-400 font-mono uppercase block">Field Squad Responders</span>
                  <span className="text-lg font-bold text-amber-300 font-mono">
                    {usersList.filter(u => u.role?.toLowerCase().includes("field")).length}
                  </span>
                </div>
                <div className="bg-black/40 border border-blue-500/20 p-3 rounded-xl">
                  <span className="text-[10px] text-blue-400 font-mono uppercase block">Command Authority</span>
                  <span className="text-lg font-bold text-blue-300 font-mono">
                    {usersList.filter(u => u.role?.toLowerCase().includes("admin")).length}
                  </span>
                </div>
              </div>

              {/* Filters & Search */}
              <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                <div className="flex items-center gap-1.5 bg-black/50 border border-white/10 p-1 rounded-xl text-xs font-mono">
                  {["ALL", "CITIZEN", "FIELD", "ADMIN"].map((f) => (
                    <button
                      key={f}
                      onClick={() => setUserRoleFilter(f)}
                      className={`px-3 py-1 rounded-lg transition font-bold cursor-pointer ${
                        userRoleFilter === f ? "bg-white/20 text-white shadow" : "text-zinc-500 hover:text-white"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Filter by name, team, phone..."
                    value={userSearchTerm}
                    onChange={(e) => setUserSearchTerm(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 outline-none focus:border-sky-500/50 font-mono"
                  />
                </div>
              </div>

              {/* Users Table */}
              <div className="overflow-x-auto rounded-xl border border-white/10">
                <table className="w-full text-left text-xs font-sans">
                  <thead className="bg-black/60 text-zinc-400 text-[10px] uppercase font-mono border-b border-white/10">
                    <tr>
                      <th className="py-2.5 px-3">User & Identity</th>
                      <th className="py-2.5 px-3">Role / Clearance</th>
                      <th className="py-2.5 px-3">Department & Squad</th>
                      <th className="py-2.5 px-3">Contact / Ward</th>
                      <th className="py-2.5 px-3">Registered On</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono text-xs">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-zinc-500">
                          No registered users found matching the filter criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u, i) => {
                        const isAdm = u.role?.toLowerCase().includes("admin");
                        const isFld = u.role?.toLowerCase().includes("field");
                        const isCit = u.role?.toLowerCase().includes("citizen");

                        return (
                          <tr key={u.id || i} className="hover:bg-white/[0.03] transition-colors">
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-2.5">
                                <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-bold ${
                                  isAdm ? "bg-blue-600/20 text-blue-400 border border-blue-500/30" :
                                  isFld ? "bg-amber-600/20 text-amber-400 border border-amber-500/30" :
                                  "bg-emerald-600/20 text-emerald-400 border border-emerald-500/30"
                                }`}>
                                  {u.username.substring(0, 2).toUpperCase()}
                                </div>
                                <div>
                                  <span className="font-bold text-white block">{u.name || u.username}</span>
                                  <span className="text-[10px] text-zinc-500">@{u.username}</span>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                isAdm ? "bg-blue-950/60 text-blue-400 border-blue-500/40" :
                                isFld ? "bg-amber-950/60 text-amber-400 border-amber-500/40" :
                                "bg-emerald-950/60 text-emerald-400 border-emerald-500/40"
                              }`}>
                                {isAdm && <Shield className="w-2.5 h-2.5" />}
                                {isFld && <HardHat className="w-2.5 h-2.5" />}
                                {isCit && <Users className="w-2.5 h-2.5" />}
                                {u.role}
                              </span>
                            </td>
                            <td className="py-3 px-3">
                              <span className="text-zinc-300 block text-[11px]">{u.department || "Municipal Core"}</span>
                              {u.team && (
                                <span className="text-[10px] text-amber-400/90 font-mono block">Squad: {u.team}</span>
                              )}
                              {u.badgeId && (
                                <span className="text-[9px] text-zinc-500 font-mono block">Badge: {u.badgeId}</span>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <span className="text-zinc-300 block text-[11px]">{u.phone || "No phone listed"}</span>
                              {u.ward && (
                                <span className="text-[10px] text-emerald-400/80 font-mono block">{u.ward}</span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-zinc-500 text-[10px]">
                              {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "Pre-seeded Core"}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
