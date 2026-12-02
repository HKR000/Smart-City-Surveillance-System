import { useEffect, useState, useRef } from "react";
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, onSnapshot, query, addDoc } from 'firebase/firestore';
import { fetchFirebaseConfig } from './firebase';
import { motion } from "motion/react";
import {
  Shield,
  Clock,
  CloudSun,
  Layers,
  AlertTriangle,
  Map,
  Box,
  Volume2,
  RefreshCw,
  Info,
  X,
  Camera,
  LogIn,
  LogOut,
  User,
  UserPlus,
  ShieldCheck,
  TrendingUp,
  Bot,
  Brain,
  Activity,
  History,
  AlertOctagon,
  FileText,
  Sliders,
  Cpu,
  Tv,
  CheckCircle,
  Radio,
  Workflow,
  HelpCircle,
  Languages,
  BookOpen,
  Search,
  Bell,
  Eye,
  Settings,
  Sparkles,
  ChevronDown,
  Menu,
  MessageSquare,
  Send,
  Home,
  LayoutDashboard,
  Users,
  Smartphone,
  Phone,
  HardHat,
  Siren,
  GitMerge,
} from "lucide-react";
import { CityState, Location, Incident } from "./types";
import { Language, TRANSLATIONS } from "./lib/translations";
import { useUIStore } from "./store/useUIStore";
import { PageTransition, Skeleton } from "./components/ui";

// Import core existing highly functional widgets
import CityMap from "./components/CityMap";
import ThreeTwin from "./components/ThreeTwin";
import CityGPT from "./components/CityGPT";
import EventStream from "./components/EventStream";
import PredictivePanel from "./components/PredictivePanel";
import SignalController from "./components/SignalController";
import ReportDrawer from "./components/ReportDrawer";
import CCTVPanel from "./components/CCTVPanel";
import Login from "./components/Login";
import DroneCommand from "./components/DroneCommand";
import SectionExplanation from "./components/SectionExplanation";
import UserManual from "./components/UserManual";

// Import our newly engineered gorgeous pages
import SmartHome from "./components/SmartHome";
import SmartDashboard from "./components/SmartDashboard";
import SmartAnalytics from "./components/SmartAnalytics";
import SmartCitizenPortal from "./components/SmartCitizenPortal";
import SmartModules from "./components/SmartModules";
import SmartAdminPanel from "./components/SmartAdminPanel";
import AboutContactProfile from "./components/AboutContactProfile";
import PhoneCameraLink from "./components/PhoneCameraLink";
import PhoneCameraClient from "./components/PhoneCameraClient";
import CivicCaseManager from "./components/CivicCaseManager";
import CivicCaseDetailModal from "./components/CivicCaseDetailModal";
import CivicIntelligenceHub from "./components/CivicIntelligenceHub";
import FieldOperationsPortal from "./components/FieldOperationsPortal";
import EmergencyResponseCenter from "./components/EmergencyResponseCenter";
import { RoutingGovernanceHub } from "./components/RoutingGovernanceHub";
import SlaGovernanceHub from "./components/SlaGovernanceHub";
import { CivicCase } from "./types";

interface Officer {
  username: string;
  role: string;
  lastLogin: string;
}

interface AuditLog {
  timestamp: string;
  type: "INFO" | "WARNING" | "CRITICAL" | "ACTION";
  message: string;
  operator: string;
}

export default function App() {
  const [db, setDb] = useState<any>(null);

  useEffect(() => {
    const initDb = async () => {
      const config = await fetchFirebaseConfig();
      if (config) {
        const app = initializeApp(config);
        setDb(getFirestore(app));
      }
    };
    initDb();
  }, []);
  // Check if opened as phone camera remote client
  const [phoneClientMode] = useState<{ active: boolean; linkId: string }>(
    () => {
      const params = new URLSearchParams(window.location.search);
      const mode = params.get("phone-camera-mode");
      const linkId = params.get("linkId");
      return { active: mode === "client" && !!linkId, linkId: linkId || "" };
    },
  );

  const [cityState, setCityState] = useState<CityState | null>(null);
  const [citizenRequests, setCitizenRequests] = useState<any[]>([]);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(
    null,
  );
  const [selectedCivicCase, setSelectedCivicCase] = useState<CivicCase | null>(null);
  const [viewMode, setViewMode] = useState<"2D" | "3D">("2D");

  const token = useUIStore(state => state.token);
  const authRole = useUIStore(state => state.role);
  const authUsername = useUIStore(state => state.username);
  const clearAuth = useUIStore(state => state.clearAuth);
  const setRole = useUIStore(state => state.setRole);

  const normalizedAuthRole = (authRole || "").toLowerCase();
  const isCitizenRole = normalizedAuthRole === "citizen";
  const isFieldWorkerRole = normalizedAuthRole === "field_worker" || normalizedAuthRole === "field worker" || normalizedAuthRole === "field";
  const userRole: "admin" | "citizen" | "field_worker" = isCitizenRole ? "citizen" : isFieldWorkerRole ? "field_worker" : "admin";
  const officer = token && authUsername && authRole ? { username: authUsername, role: authRole, lastLogin: new Date().toISOString() } : null;

  const [authChecking, setAuthChecking] = useState(true);

  // Strict Token & Database Authentication Validation on Mount
  useEffect(() => {
    const verifyDatabaseAuth = async () => {
      const storedToken = localStorage.getItem("metropolis_auth_token");
      if (!storedToken) {
        clearAuth();
        setAuthChecking(false);
        return;
      }

      try {
        const res = await fetch("/api/auth/me", {
          headers: { Authorization: `Bearer ${storedToken}` }
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.user) {
            useUIStore.getState().setToken(storedToken);
            useUIStore.getState().setRole(data.user.role);
            useUIStore.getState().setUsername(data.user.username);
          } else {
            clearAuth();
          }
        } else {
          clearAuth();
        }
      } catch (e) {
        if (!token || !authUsername) {
          clearAuth();
        }
      } finally {
        setAuthChecking(false);
      }
    };

    verifyDatabaseAuth();
  }, []);

  const [loading, setLoading] = useState(true);

  // Global Navigation Tabs
  // home | dashboard | map | cases | field-ops | services | analytics | citizen-portal | ai-assistant | about | contact | profile
  const [activeTab, setActiveTab] = useState<string>(() => {
    const saved = localStorage.getItem("metropolis_active_tab");
    if (saved && ["map", "cases", "field-ops", "phone-camera", "citizen-portal", "ai-assistant", "dashboard", "profile", "login", "register", "signup"].includes(saved)) {
      return saved;
    }
    if (isCitizenRole) return "citizen-portal";
    return "map";
  });

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    localStorage.setItem("metropolis_active_tab", tab);
    addAuditLog("INFO", `User navigated to page tab: ${tab.toUpperCase()}`);
  };

  // Sub-module tracking (Transport, Healthcare, Energy, Water, Environment, Emergency)
  const [activeSubModule, setActiveSubModule] = useState<string>("transport");

  // Accessibility State
  const [textScale, setTextScale] = useState<number>(1);
  const [highContrast, setHighContrast] = useState<boolean>(false);

  // Multilingual state (English / Hindi)
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem("metropolis_lang");
    return (saved as Language) || "en";
  });

  const changeLanguage = (lang: Language) => {
    setLanguage(lang);
    localStorage.setItem("metropolis_lang", lang);
    addAuditLog("INFO", `Language switched to ${lang.toUpperCase()}`);
  };

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [timeStr, setTimeStr] = useState("");

  const [globalSearch, setGlobalSearch] = useState("");
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [searchResults, setSearchResults] = useState<string[]>([]);

  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<
    { id: string; type: string; time: string; text: string }[]
  >([]);

  const [showFloatingAi, setShowFloatingAi] = useState(false);
  const [floatingChat, setFloatingChat] = useState<
    { sender: string; text: string }[]
  >([]);
  const [floatingQuery, setFloatingQuery] = useState("");

  const [spatialQueryCenter, setSpatialQueryCenter] = useState<any>(null);
  const [spatialQueryResult, setSpatialQueryResult] = useState<any>(null);

  const addAuditLog = (type: AuditLog["type"], message: string) => {
    setAuditLogs((prev) => [
      {
        timestamp: new Date().toISOString(),
        type,
        message,
        operator: officer?.username || "SYSTEM",
      },
      ...prev,
    ]);
  };

  const handleLoginSuccess = (user: { username: string; role: string }) => {
    addAuditLog("INFO", `User ${user.username} logged in with clearance role: ${user.role}`);
    const r = (user.role || "").toLowerCase();
    if (r === "citizen") {
      setActiveTab("citizen-portal");
      localStorage.setItem("metropolis_active_tab", "citizen-portal");
    } else if (r.includes("field")) {
      setActiveTab("field-ops");
      localStorage.setItem("metropolis_active_tab", "field-ops");
    } else {
      setActiveTab("map");
      localStorage.setItem("metropolis_active_tab", "map");
    }
  };

  const handleLogout = () => {
    clearAuth();
    localStorage.removeItem("metropolis_auth_token");
    localStorage.removeItem("metropolis_auth_user");
    localStorage.removeItem("metropolis_auth_role");
    localStorage.removeItem("metropolis_active_tab");
  };

  const fetchCityState = async () => {
    try {
      const res = await fetch("/api/city/state");
      if (res.ok) {
        const fullState = await res.json();
        setCityState(fullState);
      }
    } catch (err) {
      console.error("Failed to fetch initial state", err);
    }
  };

  useEffect(() => {
    fetchCityState();
    const cityInterval = setInterval(fetchCityState, 4000);
    setTimeout(() => setLoading(false), 800);
    const interval = setInterval(() => {
      setTimeStr(new Date().toLocaleTimeString("en-IN"));
    }, 1000);
    return () => {
      clearInterval(cityInterval);
      clearInterval(interval);
    };
  }, []);

  const handleResolveIncident = async (id: string) => {
    if (!cityState) return;
    try {
      const res = await fetch("/api/city/resolve-incident", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + token
        },
        body: JSON.stringify({ incidentId: id })
      });

      if (!res.ok) {
        throw new Error("Failed to resolve incident (unauthorized?)");
      }

      setCityState({
        ...cityState,
        incidents: cityState.incidents.map((i) =>
          i.id === id ? { ...i, status: "Resolved" } : i,
        ),
      });
      addAuditLog("ACTION", `Resolved incident ${id}`);
    } catch (err: any) {
      addAuditLog("WARNING", err.message);
    }
  };

  const handleCitizenSubmitRequest = async (serviceId: string, details: any) => {
    addAuditLog("ACTION", `Citizen submitted request for ${serviceId}`);
    try {
      if (db) {
        await addDoc(collection(db, "citizen_requests"), {
          serviceId,
          details,
          status: "Pending",
          timestamp: new Date().toISOString()
        });
      }
    } catch (err) {
      console.error("Error submitting request", err);
    }
  };

  const handleCitizenAddIncident = async (type: string, desc: string, lat: number, lng: number, imageBase64?: string) => {
    addAuditLog("ACTION", "Citizen reported incident");
    try {
      const newInc = {
        type,
        severity: "High",
        location: { lat, lng },
        status: "Active",
        description: desc,
        timestamp: new Date().toISOString(),
        reportingSource: "Citizen SOS",
        confidence: 85,
        imageUrl: imageBase64 || null
      };

      if (db) {
        await addDoc(collection(db, "incidents"), newInc);
      }

      // Also notify backend so CityGPT and liveEvents know about it
      await fetch("/api/city/citizen-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          description: desc,
          lat,
          lng,
          imageBase64,
          isVideo: imageBase64?.startsWith("data:video")
        })
      });

      fetchCityState();
    } catch (err) {
      console.error("Error reporting citizen incident", err);
    }
  };

  const handleTriggerQuickAction = (action: string) => {
    addAuditLog("ACTION", `Triggered quick action: ${action}`);
  };

  const handleSelectIncident = async (id: string | null) => {
    setSelectedIncidentId(id);
    if (id) {
      try {
        const res = await fetch(`/api/cases/${id}`);
        if (res.ok) {
          const caseData = await res.json();
          setSelectedCivicCase(caseData);
        } else {
          // If not found by direct ID, check if incident has caseId
          const inc = cityState?.incidents.find(i => i.id === id);
          if (inc?.caseId) {
            const res2 = await fetch(`/api/cases/${inc.caseId}`);
            if (res2.ok) {
              const caseData2 = await res2.json();
              setSelectedCivicCase(caseData2);
            }
          }
        }
      } catch (err) {
        console.error("Failed to load civic case details for modal:", err);
      }
    } else {
      setSelectedCivicCase(null);
    }
  };

  const refreshSelectedCase = async () => {
    if (selectedCivicCase?.id) {
      try {
        const res = await fetch(`/api/cases/${selectedCivicCase.id}`);
        if (res.ok) {
          const updated = await res.json();
          setSelectedCivicCase(updated);
        }
        fetchCityState();
      } catch (e) {
        console.error("Failed to refresh case details:", e);
      }
    }
  };

  const handleGlobalSearch = (q: string) => {
    setGlobalSearch(q);
    if (q.length > 2) {
      setSearchResults(["Traffic Node A", "Sector 62 Park"]);
      setShowSearchDropdown(true);
    } else {
      setShowSearchDropdown(false);
    }
  };

  const handleSelectSearchResult = (res: string) => {
    setGlobalSearch(res);
    setShowSearchDropdown(false);
  };

  const handleFloatingAiSend = () => {
    if (!floatingQuery.trim()) return;
    setFloatingChat((prev) => [
      ...prev,
      { sender: "user", text: floatingQuery },
    ]);
    setFloatingQuery("");
    setTimeout(() => {
      setFloatingChat((prev) => [
        ...prev,
        { sender: "ai", text: "I am analyzing the request..." },
      ]);
    }, 500);
  };

  if (phoneClientMode.active) {
    return <PhoneCameraClient linkId={phoneClientMode.linkId} />;
  }

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#141414] text-white flex items-center justify-center font-mono text-sm">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#E50914] border-t-transparent rounded-full animate-spin" />
          <span className="text-zinc-400">Verifying Registered Security Clearance...</span>
        </div>
      </div>
    );
  }

  // STRICT ACCESS GATE: Only authenticated registered users can use the platform
  if (!officer) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  if (loading || !cityState) {
    return (
      <div className="min-h-screen bg-[#090d16] text-slate-100 flex font-sans">
        {/* Skeleton Sidebar */}
        <aside className="hidden md:flex md:w-64 flex-col bg-[#0f1422] border-r border-white/[0.08] p-4 space-y-4">
          <div className="flex items-center gap-3 pb-4 border-b border-white/[0.08]">
            <Skeleton variant="rectangular" className="w-10 h-10 rounded-xl" />
            <div className="space-y-1.5 flex-1">
              <Skeleton variant="text" className="w-24 h-4" />
              <Skeleton variant="text" className="w-16 h-2.5" />
            </div>
          </div>
          <div className="space-y-2 pt-2">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} variant="rectangular" className="w-full h-10 rounded-xl" />
            ))}
          </div>
        </aside>

        {/* Skeleton Main View */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-[72px] bg-[#0f1422]/80 border-b border-white/[0.08] px-6 flex items-center justify-between">
            <Skeleton variant="text" className="w-48 h-5" />
            <div className="flex items-center gap-3">
              <Skeleton variant="rectangular" className="w-32 h-8 rounded-xl" />
              <Skeleton variant="circular" className="w-8 h-8" />
            </div>
          </header>
          <div className="p-6 space-y-6 flex-1 overflow-y-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="p-5 rounded-2xl bg-[#0f1422] border border-white/[0.08] space-y-3">
                  <Skeleton variant="text" className="w-1/2 h-3" />
                  <Skeleton variant="text" className="w-3/4 h-8" />
                  <Skeleton variant="text" className="w-full h-2.5" />
                </div>
              ))}
            </div>
            <div className="p-6 rounded-2xl bg-[#0f1422] border border-white/[0.08] space-y-4">
              <Skeleton variant="text" className="w-1/3 h-5" />
              <Skeleton variant="rectangular" className="w-full h-64 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const activeIncidents = cityState.incidents.filter(
    (i) => i.status !== "Resolved",
  );
  const criticalCount = activeIncidents.filter(
    (i) => i.severity === "Critical",
  ).length;
  const isHindi = language === "hi";

  const navTabs = [
    {
      id: "map",
      icon: <Map className="w-4 h-4 text-cyan-400" />,
      labelEn: "City Map Twin",
      labelHi: "शहर का नक्शा",
      roles: ["admin", "citizen", "field_worker"]
    },
    {
      id: "cases",
      icon: <FileText className="w-4 h-4 text-blue-400" />,
      labelEn: "Civic Cases",
      labelHi: "नागरिक मामले",
      roles: ["admin", "citizen", "field_worker"]
    },
    {
      id: "field-ops",
      icon: <HardHat className="w-4 h-4 text-amber-400" />,
      labelEn: "Field Operations",
      labelHi: "फील्ड ऑपरेशंस",
      roles: ["field_worker"]
    },
    {
      id: "phone-camera",
      icon: <Smartphone className="w-4 h-4 text-emerald-400" />,
      labelEn: "Live Field Cam (QR)",
      labelHi: "लाइव फील्ड कैमरा (QR)",
      roles: ["admin"]
    },
    {
      id: "citizen-portal",
      icon: <Users className="w-4 h-4 text-purple-400" />,
      labelEn: "Citizen Portal",
      labelHi: "नागरिक पोर्टल",
      roles: ["citizen"]
    },
    {
      id: "ai-assistant",
      icon: <Bot className="w-4 h-4 text-amber-400" />,
      labelEn: "AI Auto-Routing",
      labelHi: "एआई ऑटो-रूटिंग",
      roles: ["admin"]
    },
    {
      id: "dashboard",
      icon: <LayoutDashboard className="w-4 h-4 text-slate-300" />,
      labelEn: "Overview Dashboard",
      labelHi: "डैशबोर्ड",
      roles: ["admin"]
    },
  ].filter(tab => tab.roles.includes(userRole));

  const bottomTabs = [
    {
      id: "profile",
      icon: <User className="w-4 h-4 text-slate-400" />,
      labelEn: "Profile / Station",
      labelHi: "प्रोफ़ाइल",
      roles: ["admin", "field_worker", "citizen"]
    },
  ].filter(tab => tab.roles.includes(userRole));

  return (
    <div
      className={`min-h-screen text-slate-100 flex font-sans transition-all duration-300 ${highContrast ? "bg-black" : "bg-[#030712]"
        }`}
      style={{ fontSize: `${textScale * 14}px` }}
      id="main-sc-frame-canvas"
    >
      {/* 1. SIDEBAR NAVIGATION */}
      <aside
        className={`${mobileMenuOpen ? "flex absolute inset-y-0 left-0 z-50 w-64" : "hidden md:flex md:w-20 lg:w-64"} flex-col bg-[#0f1422] border-r border-white/[0.08] transition-all duration-300 shadow-2xl`}
      >
        <div className="flex items-center gap-3 p-4 border-b border-white/[0.08] h-[72px]">
          <div className="bg-[#161c2e] p-2.5 rounded-xl text-sky-400 border border-sky-500/30 shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div
            className={`flex-col ${!mobileMenuOpen ? "md:hidden lg:flex" : "flex"}`}
          >
            <h1 className="font-display font-bold text-sm tracking-tight text-white leading-none">
              {isHindi ? "नोएडा स्मार्ट" : "Noida Smart City"}
            </h1>
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mt-1">
              Sector 62 Twin
            </span>
          </div>
          {mobileMenuOpen && (
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="ml-auto p-2 text-slate-400 hover:text-white md:hidden cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto py-4 flex flex-col gap-1.5 px-3 scrollbar-hide">
          <div
            className={`text-[10px] font-mono text-slate-500 uppercase tracking-wider font-semibold px-3 mb-1 ${!mobileMenuOpen ? "md:hidden lg:block" : "block"}`}
          >
            {isHindi ? "मुख्य मेनू" : "Navigation"}
          </div>
          {navTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  handleTabChange(tab.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 cursor-pointer text-xs ${isActive
                  ? "bg-sky-500/10 text-sky-400 border border-sky-500/25 font-semibold shadow-xs"
                  : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200 border border-transparent"
                  }`}
                title={isHindi ? tab.labelHi : tab.labelEn}
              >
                <div className={`shrink-0 ${isActive ? "text-sky-400" : "text-slate-400"}`}>{tab.icon}</div>
                <span
                  className={`${!mobileMenuOpen ? "md:hidden lg:inline" : "inline"} font-sans`}
                >
                  {isHindi ? tab.labelHi : tab.labelEn}
                </span>
              </button>
            );
          })}

          <div
            className={`text-[10px] font-mono text-slate-500 uppercase tracking-wider font-semibold px-3 mt-6 mb-1 ${!mobileMenuOpen ? "md:hidden lg:block" : "block"}`}
          >
            {isHindi ? "अन्य" : "Preferences"}
          </div>
          {bottomTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  handleTabChange(tab.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 cursor-pointer text-xs ${isActive
                  ? "bg-slate-800 text-slate-100 border border-white/10 font-semibold"
                  : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200 border border-transparent"
                  }`}
                title={isHindi ? tab.labelHi : tab.labelEn}
              >
                <div className="shrink-0">{tab.icon}</div>
                <span
                  className={`${!mobileMenuOpen ? "md:hidden lg:inline" : "inline"} font-sans`}
                >
                  {isHindi ? tab.labelHi : tab.labelEn}
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* 2. TOP HEADER */}
        <header className="bg-[#0f1422]/90 backdrop-blur-md border-b border-white/[0.08] px-4 md:px-6 h-[72px] flex items-center justify-between shrink-0 z-40">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden md:flex items-center gap-2 text-xs font-mono">
              <span className="text-slate-400 font-medium">Noida Operations</span>
              <span className="text-slate-600">/</span>
              <span className="text-sky-400 font-semibold uppercase">{activeTab}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Global Search Box */}
            <div className="relative hidden sm:block w-48 xl:w-56">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder={isHindi ? "खोजें..." : "Quick search..."}
                className="w-full bg-[#161c2e] border border-white/[0.12] rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500/80 font-sans transition-colors"
                value={globalSearch}
                onChange={(e) => handleGlobalSearch(e.target.value)}
              />
              {showSearchDropdown && searchResults.length > 0 && (
                <div className="absolute top-10 left-0 right-0 bg-[#0f1422] border border-white/[0.14] rounded-xl p-1.5 shadow-2xl z-50 text-xs font-sans divide-y divide-white/5">
                  {searchResults.map((res, idx) => (
                    <div
                      key={idx}
                      onClick={() => handleSelectSearchResult(res)}
                      className="p-2 hover:bg-white/5 rounded-lg cursor-pointer text-slate-300 hover:text-white transition-colors"
                    >
                      {res}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Emergency EOC Shortcut (Admin Only) */}
            {userRole === "admin" && (
              <button
                onClick={() => handleTabChange("emergency")}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 border ${activeTab === "emergency"
                  ? "bg-rose-600 text-white border-rose-400 shadow-sm"
                  : "bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border-rose-500/30"
                  }`}
                title="DEFCON 1 Emergency Operations Center"
              >
                <Siren className="w-3.5 h-3.5 text-rose-400" />
                <span className="hidden xl:inline">Emergency EOC</span>
              </button>
            )}

            {/* Language Segmented Toggle */}
            <div className="bg-[#161c2e] border border-white/[0.12] rounded-xl p-0.5 flex items-center shrink-0 text-xs font-mono">
              <button
                onClick={() => changeLanguage("en")}
                className={`px-2 py-1 rounded-lg font-semibold transition-all cursor-pointer ${language === "en" ? "bg-slate-700 text-white" : "text-slate-400 hover:text-slate-200"
                  }`}
              >
                EN
              </button>
              <button
                onClick={() => changeLanguage("hi")}
                className={`px-2 py-1 rounded-lg font-semibold transition-all cursor-pointer ${language === "hi" ? "bg-slate-700 text-white" : "text-slate-400 hover:text-slate-200"
                  }`}
              >
                HI
              </button>
            </div>

            {/* Notifications Trigger */}
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 hover:bg-white/[0.06] rounded-xl text-slate-400 hover:text-white cursor-pointer relative shrink-0 border border-white/[0.08] transition-colors"
              title="System Alert Broadcasts"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-rose-500" />
            </button>

            {/* High Contrast toggle */}
            <button
              onClick={() => setHighContrast(!highContrast)}
              className={`p-2 rounded-xl cursor-pointer border shrink-0 transition-colors ${highContrast
                ? "bg-sky-500/15 border-sky-400 text-sky-400"
                : "bg-transparent border-white/[0.08] text-slate-400 hover:text-white hover:bg-white/[0.06]"
                }`}
              title="High Contrast Toggle"
            >
              <Eye className="w-4 h-4" />
            </button>

            {/* User Identity Pill */}
            <div className="hidden sm:flex items-center gap-2 bg-[#161c2e] border border-white/[0.12] rounded-xl px-2.5 py-1 text-xs">
              {userRole === "citizen" ? (
                <>
                  <Users className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400 font-semibold">{authUsername || "Citizen"}</span>
                  <span className="text-[10px] text-emerald-300 font-mono bg-emerald-950/60 border border-emerald-500/30 px-1.5 py-0.5 rounded">CITIZEN PORTAL</span>
                </>
              ) : userRole === "field_worker" ? (
                <>
                  <HardHat className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-amber-400 font-semibold">{authUsername || "Field Ops"}</span>
                  <span className="text-[10px] text-amber-300 font-mono bg-amber-950/60 border border-amber-500/30 px-1.5 py-0.5 rounded">FIELD OPS</span>
                </>
              ) : (
                <>
                  <Shield className="w-3.5 h-3.5 text-blue-400" />
                  <span className="text-blue-400 font-semibold">{authUsername || "Admin"}</span>
                  <span className="text-[10px] text-blue-300 font-mono bg-blue-950/60 border border-blue-500/30 px-1.5 py-0.5 rounded">COMMAND ADMIN</span>
                </>
              )}
            </div>

            {/* Logout / Switch Portal */}
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-300 px-2.5 py-1.5 rounded-xl shrink-0 cursor-pointer transition-colors text-xs font-mono"
              title={isHindi ? "लॉग आउट / पोर्टल बदलें" : "Switch Portal / Log out"}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Switch Portal</span>
            </button>
          </div>
        </header>

        {/* 3. SUB-BAR: METRIC LEDGERS */}
        {userRole === "admin" && (
          <div className="bg-[#0b101c] border-b border-white/[0.06] py-2 px-4 md:px-6 flex items-center justify-end gap-3 font-mono text-xs text-slate-400 shrink-0">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 bg-[#161c2e] px-2.5 py-1 rounded-lg border border-white/[0.08]">
                <Clock className="w-3.5 h-3.5 text-sky-400" />
                <span className="text-slate-200 font-medium">
                  {timeStr || "00:00:00"}
                </span>
              </div>

              <div className="flex items-center gap-1.5 bg-[#161c2e] px-2.5 py-1 rounded-lg border border-white/[0.08]">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                <span>
                  ALERTS:{" "}
                  <strong className="text-slate-100">{activeIncidents.length}</strong>
                </span>
              </div>

              <div className="flex items-center gap-1.5 bg-[#161c2e] px-2.5 py-1 rounded-lg border border-white/[0.08]">
                <CloudSun className="w-3.5 h-3.5 text-amber-400" />
                <span>{cityState.weather.temp}°C {cityState.weather.condition || "Clear"}</span>
              </div>
            </div>
          </div>
        )}

        {/* 4. MAIN WORKSPACE */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-8 w-full flex flex-col relative bg-transparent scrollbar-hide">
          <PageTransition pageKey={activeTab} className="flex-1 flex flex-col">
            {/* VIEW: DEDICATED SIGN IN PAGE */}
            {activeTab === "login" && (
              <div className="flex-1 -m-4 md:-m-8 min-h-[calc(100vh-72px)]">
                <Login
                  initialMode="login"
                  onLoginSuccess={handleLoginSuccess}
                  onCancel={() => handleTabChange("map")}
                />
              </div>
            )}

            {/* VIEW: DEDICATED SIGN UP / REGISTER PAGE */}
            {(activeTab === "register" || activeTab === "signup") && (
              <div className="flex-1 -m-4 md:-m-8 min-h-[calc(100vh-72px)]">
                <Login
                  initialMode="register"
                  onLoginSuccess={handleLoginSuccess}
                  onCancel={() => handleTabChange("map")}
                />
              </div>
            )}

            {/* VIEW 1: HOME PAGE */}
            {activeTab === "home" && (
              <SmartHome
                onNavigate={handleTabChange}
                language={language}
                userRole={userRole}
                onSelectCase={(caseItem) => {
                  setSelectedCivicCase(caseItem);
                }}
                onNavigateToMap={(loc) => {
                  setSpatialQueryCenter(loc);
                  handleTabChange("map");
                }}
              />
            )}

            {/* VIEW 2: DASHBOARD / OPERATIONAL COMMAND CENTER */}
            {activeTab === "dashboard" && (
              <SmartDashboard
                cityState={cityState}
                onNavigate={handleTabChange}
                language={language}
                onTriggerQuickAction={handleTriggerQuickAction}
                currentUserRole={authRole}
                currentUsername={authUsername || "admin"}
              />
            )}

            {/* VIEW 3: CITY MAP (Leaflet 2D / Three 3D) */}
            {activeTab === "map" && (
              <div className="flex-1 flex flex-col gap-5 bg-slate-900/40 backdrop-blur-sm border border-white/10 p-5 rounded-2xl">
                {/* Map Header Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-3">
                  <div>
                    <h2 className="text-base font-bold font-display text-white">
                      {isHindi
                        ? "नोएडा जीआईएस डिजिटल ट्विन हब"
                        : "GIS Digital Twin Commands"}
                    </h2>
                    <p className="text-[11px] text-zinc-500 font-mono mt-0.5">
                      Sector-62 interactive GIS map displaying real-time transport
                      overlays and dispatch vectors.
                    </p>
                  </div>

                  {/* View mode toggle */}
                  <div className="flex bg-slate-950 p-1 rounded-xl border border-white/10 gap-1 text-[11px] font-mono">
                    <button
                      onClick={() => setViewMode("2D")}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${viewMode === "2D"
                        ? "bg-blue-600 text-white font-bold"
                        : "text-zinc-400 hover:text-white"
                        }`}
                    >
                      <Map className="w-3.5 h-3.5" /> 2D GIS Map
                    </button>
                    <button
                      onClick={() => setViewMode("3D")}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${viewMode === "3D"
                        ? "bg-blue-600 text-white font-bold"
                        : "text-zinc-400 hover:text-white"
                        }`}
                    >
                      <Box className="w-3.5 h-3.5" /> 3D Digital Twin
                    </button>
                  </div>
                </div>

                {/* Simulated Live Broadcast notice overlay */}
                <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 text-[11px] font-mono text-blue-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 animate-spin text-blue-400" />
                  <span>
                    <strong>Operational Note:</strong> Hover on schools,
                    hospitals, or roads inside the live digital twin to view
                    dynamic congestion indexes.
                  </span>
                </div>

                {/* Map Window Container */}
                <div className="h-[480px] w-full rounded-2xl border border-white/10 overflow-hidden relative bg-black/45 shadow-inner">
                  {viewMode === "2D" ? (
                    <CityMap
                      cityState={cityState}
                      selectedIncidentId={selectedIncidentId}
                      onSelectIncident={handleSelectIncident}
                      spatialQueryCenter={spatialQueryCenter}
                      setSpatialQueryCenter={setSpatialQueryCenter}
                      spatialQueryResult={spatialQueryResult}
                      setSpatialQueryResult={setSpatialQueryResult}
                    />
                  ) : (
                    <ThreeTwin
                      cityState={cityState}
                      selectedIncidentId={selectedIncidentId}
                      onSelectIncident={handleSelectIncident}
                    />
                  )}
                </div>

                {/* Mini Log feeds */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mt-2">
                  <div className="md:col-span-8 bg-black/30 p-4 border border-white/5 rounded-xl space-y-2.5">
                    <div className="text-[10px] font-mono text-zinc-500 uppercase font-bold border-b border-white/5 pb-1.5">
                      🛡️ Real-Time incident feeds & SOP controls
                    </div>
                    {activeIncidents.length === 0 ? (
                      <div className="text-center py-4 text-[11px] text-zinc-500 font-mono">
                        ✅ SECURE ENVIRONMENT: ZERO OUTSTANDING STREET INCIDENTS
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-[120px] overflow-y-auto font-mono text-[11px]">
                        {activeIncidents.map((inc) => (
                          <div
                            key={inc.id}
                            className="p-2 bg-[#0d0f18] rounded border border-white/5 flex justify-between items-center"
                          >
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                              <span className="text-white font-bold">
                                {inc.type}
                              </span>
                              <span className="text-zinc-500 text-[9px]">
                                ID: {inc.id}
                              </span>
                            </div>
                            <button
                              onClick={() => handleResolveIncident(inc.id)}
                              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2 py-0.5 rounded text-[10px] uppercase"
                            >
                              Resolve
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="md:col-span-4 bg-black/30 p-4 border border-white/5 rounded-xl flex flex-col h-[180px] overflow-hidden">
                    <div className="text-[10px] font-mono text-zinc-500 uppercase font-bold border-b border-white/5 pb-1.5 mb-1">
                      📡 Telemetry Pipeline Logs
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <EventStream />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW: CIVIC CASE OPERATING ENGINE */}
            {activeTab === "cases" && (
              <CivicCaseManager
                currentUserRole={authRole}
                currentUsername={authUsername || "admin"}
                onSelectCaseCoordinates={(loc) => {
                  setSpatialQueryCenter(loc);
                  setActiveTab("map");
                }}
              />
            )}

            {/* VIEW: FIELD OPERATIONS EXPERIENCE */}
            {activeTab === "field-ops" && (
              <FieldOperationsPortal
                currentUsername={authUsername || "field1"}
                currentUserRole={authRole || "Field_Worker"}
                onNavigateToMap={(loc) => {
                  setSpatialQueryCenter(loc);
                  setActiveTab("map");
                }}
              />
            )}

            {/* VIEW: EMERGENCY RESPONSE WORKFLOW (DEFCON 1 EOC) */}
            {activeTab === "emergency" && (
              <EmergencyResponseCenter
                currentUserRole={authRole || "admin"}
                currentUsername={authUsername || "Duty Officer"}
                onNavigateToMap={(loc) => {
                  setSpatialQueryCenter(loc);
                  setActiveTab("map");
                }}
              />
            )}

            {/* VIEW: CIVIC INTELLIGENCE HUB */}
            {activeTab === "intelligence" && (
              <CivicIntelligenceHub />
            )}

            {/* VIEW: RESPONSIBILITY & ROUTING ENGINE */}
            {activeTab === "routing" && (
              <RoutingGovernanceHub />
            )}

            {/* VIEW: SLA MANAGEMENT & ESCALATION ENGINE */}
            {activeTab === "sla" && (
              <SlaGovernanceHub />
            )}

            {/* VIEW 4: SERVICES / CITIZEN SERVICES SUBMODULES */}
            {activeTab === "services" && (
              <SmartModules
                cityState={cityState}
                activeSubModule={activeSubModule}
                setActiveSubModule={setActiveSubModule}
                fetchCityState={fetchCityState}
                addAuditLog={addAuditLog}
                onResolveIncident={handleResolveIncident}
                spatialQueryCenter={spatialQueryCenter}
                setSpatialQueryCenter={setSpatialQueryCenter}
                onSelectIncident={handleSelectIncident}
                selectedIncidentId={selectedIncidentId}
                language={language}
              />
            )}

            {/* VIEW 5: ANALYTICS */}
            {activeTab === "analytics" && <SmartAnalytics language={language} />}

            {/* VIEW 6: CITIZEN PORTAL */}
            {activeTab === "citizen-portal" && (
              <SmartCitizenPortal
                language={language}
                onAddIncident={handleCitizenAddIncident}
                onSubmitRequest={handleCitizenSubmitRequest}
                citizenRequests={citizenRequests}
                addAuditLog={addAuditLog}
                onNavigateToMap={(loc) => {
                  setSpatialQueryCenter(loc);
                  handleTabChange("map");
                }}
              />
            )}
            {/* VIEW 7: AI AUTO-ROUTING & DISPATCH HUB (ADMIN) */}
            {activeTab === "ai-assistant" && (
              <div className="bg-slate-900/40 border border-white/10 rounded-2xl p-6 flex flex-col gap-4">
                <div className="flex items-center gap-3 border-b border-white/10 pb-4">
                  <div className="bg-cyan-600 p-2.5 rounded-xl text-white">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold font-display text-white tracking-wider uppercase">
                      AI Auto-Routing &amp; Dispatch Hub
                    </h3>
                    <p className="text-[11px] text-zinc-400 font-mono">
                      Automatic department matching, free field team detection, and 1-click Admin review &amp; approval.
                    </p>
                  </div>
                </div>
                <CityGPT
                  cityState={cityState}
                  currentUsername={authUsername || "admin"}
                  currentUserRole={authRole || "Admin"}
                />
              </div>
            )}

            {/* VIEW 7B: MOBILE PHONE CAMERA LINK */}
            {activeTab === "phone-camera" && (
              <div className="bg-[#0c0c0e]/80 backdrop-blur border border-white/10 rounded-2xl p-6 flex flex-col">
                <PhoneCameraLink
                  cityState={cityState}
                  onRefresh={fetchCityState}
                  language={language}
                  officer={officer}
                  addAuditLog={addAuditLog}
                />
              </div>
            )}

            {/* VIEW 8, 9, 10: ABOUT, CONTACT, PROFILE */}
            {(activeTab === "about" ||
              activeTab === "contact" ||
              activeTab === "profile") && (
                <AboutContactProfile
                  viewType={activeTab as any}
                  language={language}
                  officer={officer}
                  textScale={textScale}
                  setTextScale={setTextScale}
                  highContrast={highContrast}
                  setHighContrast={setHighContrast}
                />
              )}

            {/* VIEW 11: ADMIN WORKSTATION (ADMIN ONLY) */}
            {activeTab === "profile" && userRole === "admin" && (
              <div className="mt-8 border-t border-white/5 pt-8">
                <SmartAdminPanel
                  auditLogs={auditLogs}
                  setAuditLogs={setAuditLogs}
                  addAuditLog={addAuditLog}
                  language={language}
                />
              </div>
            )}
          </PageTransition>
        </main>

        {/* 4. NOTIFICATIONS PANEL DRAWER (SLIDE-OUT) */}
        {showNotifications && (
          <div className="fixed top-16 right-0 z-40 bg-slate-950/95 border-l border-white/15 w-80 h-[calc(100vh-64px)] p-5 shadow-2xl space-y-4 font-mono text-xs flex flex-col">
            <div className="flex justify-between items-center border-b border-white/10 pb-2">
              <span className="text-white font-bold uppercase flex items-center gap-1.5">
                <Bell className="w-4 h-4 text-blue-400" /> Dispatch
                Notifications
              </span>
              <button
                onClick={() => setShowNotifications(false)}
                className="p-1 hover:bg-white/5 rounded text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3.5 overflow-y-auto pr-1">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="bg-slate-900 border border-white/5 p-3 rounded-lg relative overflow-hidden"
                >
                  <div className="flex justify-between items-center mb-1">
                    <span
                      className={`px-1.5 py-0.2 rounded text-[8px] font-bold uppercase ${n.type === "warning"
                        ? "bg-red-500/15 text-red-400"
                        : n.type === "success"
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-blue-500/15 text-blue-400"
                        }`}
                    >
                      {n.type}
                    </span>
                    <span className="text-[9px] text-zinc-600">{n.time}</span>
                  </div>
                  <p className="text-zinc-300 font-sans leading-relaxed text-[11px]">
                    {n.text}
                  </p>
                </div>
              ))}
            </div>

            <button
              onClick={() => setNotifications([])}
              className="w-full bg-slate-900 hover:bg-slate-800 border border-white/10 text-zinc-400 hover:text-white py-1.5 rounded-lg text-center font-bold text-[10px] uppercase cursor-pointer"
            >
              Clear Notifications
            </button>
          </div>
        )}

        {/* 4.5 CIVIC CASE DETAIL INSPECTION & TRANSITION MODAL */}
        {selectedCivicCase && (
          <CivicCaseDetailModal
            civicCase={selectedCivicCase}
            onClose={() => {
              setSelectedCivicCase(null);
              setSelectedIncidentId(null);
            }}
            onRefresh={refreshSelectedCase}
            currentUserRole={authRole}
            currentUsername={authUsername || "admin"}
            onNavigateToMap={(loc) => {
              setSpatialQueryCenter(loc);
              handleTabChange("map");
              setSelectedCivicCase(null);
            }}
          />
        )}

        {/* 5. FLOATING AI ASSISTANT BUBBLE */}
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3 font-sans">
          {showFloatingAi && (
            <motion.div
              className="bg-slate-900 border border-white/15 w-72 h-96 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
            >
              {/* Chat Header */}
              <div className="bg-slate-950 px-4 py-3.5 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="bg-blue-600 p-1.5 rounded-lg text-white">
                    <Bot className="w-4 h-4 animate-bounce" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white uppercase block">
                      Central AI Assistant
                    </span>
                    <span className="text-[9px] text-zinc-500 font-mono">
                      Noida Sec-62 RAG
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setShowFloatingAi(false)}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Chat Body */}
              <div className="flex-1 p-3 overflow-y-auto space-y-2.5 bg-slate-950/40 text-xs">
                {floatingChat.map((chat, idx) => (
                  <div
                    key={idx}
                    className={`flex ${chat.sender === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <span
                      className={`px-2.5 py-1.5 rounded-xl leading-normal max-w-[85%] ${chat.sender === "user"
                        ? "bg-blue-600 text-white font-medium"
                        : "bg-slate-900 border border-white/5 text-zinc-300"
                        }`}
                    >
                      {chat.text}
                    </span>
                  </div>
                ))}
              </div>

              {/* Chat Input */}
              <div className="p-2 border-t border-white/10 bg-slate-950 flex gap-1.5">
                <input
                  type="text"
                  placeholder="Ask Noida AI..."
                  className="flex-1 bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none"
                  value={floatingQuery}
                  onChange={(e) => setFloatingQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleFloatingAiSend()}
                />
                <button
                  onClick={handleFloatingAiSend}
                  className="bg-blue-600 hover:bg-blue-500 p-2 rounded-lg text-white cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )}

          {/* Round Toggle Button */}
          <button
            onClick={() => setShowFloatingAi(!showFloatingAi)}
            className="bg-blue-600 hover:bg-blue-500 text-white p-3.5 rounded-full shadow-2xl hover:shadow-blue-500/20 cursor-pointer border border-blue-400/25 relative flex items-center justify-center animate-pulse"
            title="Toggle Floating AI Support"
          >
            <Bot className="w-5 h-5" />
            <span className="absolute top-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
          </button>
        </div>

        {/* FOOTER */}
        <footer className="bg-slate-950 border-t border-white/10 py-5 px-6 md:px-8 flex flex-col md:flex-row justify-between items-center text-[10px] text-zinc-500 font-mono tracking-wide mt-auto">
          <div>
            <span>
              NOIDA SECTOR 62 INTEGRATED COMMAND CENTRE // OPERATOR ID:{" "}
              {officer.username}
            </span>
          </div>
          <div className="flex items-center gap-1.5 mt-2 md:mt-0">
            <Workflow className="w-3.5 h-3.5 text-zinc-600" /> YOLOv11 Computer
            Vision, Deep GNN Traffic Analytics, RAG active.
          </div>
        </footer>
      </div>
    </div>
  );
}
