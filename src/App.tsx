import { useEffect, useState, useRef } from "react";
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
  ShieldCheck,
  TrendingUp,
  Bot,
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
} from "lucide-react";
import { CityState, Location, Incident } from "./types";
import { Language, TRANSLATIONS } from "./lib/translations";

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
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(
    null,
  );
  const [viewMode, setViewMode] = useState<"2D" | "3D">("2D");
  const [loading, setLoading] = useState(true);

  // Global Navigation Tabs
  // home | dashboard | map | services | analytics | citizen-portal | ai-assistant | about | contact | profile
  const [activeTab, setActiveTab] = useState<string>(() => {
    const saved = localStorage.getItem("metropolis_active_tab");
    return saved || "home";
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

  const [officer, setOfficer] = useState<Officer | null>(null);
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

  const handleLoginSuccess = (user: Officer) => {
    setOfficer(user);
    addAuditLog("INFO", "Operator logged in");
  };

  const handleLogout = () => {
    setOfficer(null);
  };

  const fetchCityState = async () => {
    // mock fetch
    setCityState({
      weather: { temp: 32, condition: "Sunny", humidity: 50, windSpeed: 10, windDirection: "NE" },
      incidents: [
        {
          id: "INC-001",
          type: "Traffic Accident",
          location: { lat: 28.62, lng: 77.37 },
          status: "Active",
          severity: "High",
          timestamp: new Date().toISOString(),
          description: "Major collision at intersection",
          reportingSource: "CCTV",
          confidence: 0.95
        }
      ],
      drones: [],
      roads: [],
      sensors: [],
      intersections: [],
      stations: [],
      cctvCameras: []
    } as unknown as CityState);
  };

  useEffect(() => {
    fetchCityState();
    setTimeout(() => setLoading(false), 2000);
    const interval = setInterval(() => {
      setTimeStr(new Date().toLocaleTimeString("en-IN"));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleResolveIncident = (id: string) => {
    if (!cityState) return;
    setCityState({
      ...cityState,
      incidents: cityState.incidents.map((i) =>
        i.id === id ? { ...i, status: "Resolved" } : i,
      ),
    });
    addAuditLog("ACTION", `Resolved incident ${id}`);
  };

  const handleCitizenAddIncident = (incident: any) => {
    addAuditLog("ACTION", "Citizen reported incident");
  };

  const handleTriggerQuickAction = (action: string) => {
    addAuditLog("ACTION", `Triggered quick action: ${action}`);
  };

  const handleSelectIncident = (id: string | null) => {
    setSelectedIncidentId(id);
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

  if (!officer) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  if (loading || !cityState) {
    return (
      <div className="min-h-screen bg-[#030712] flex flex-col items-center justify-center text-slate-400 font-mono gap-4">
        <RefreshCw className="w-9 h-9 animate-spin text-blue-500" />
        <span className="text-xs tracking-widest text-white font-bold animate-pulse">
          BOOTING SMART CITY CORE SYSTEM...
        </span>
        <span className="text-[10px] text-slate-500 max-w-sm text-center px-4 leading-normal">
          Initializing Spatial GIS databases, pooling Noida Sector-62 telemetry
          nodes, and connecting CityGPT AI gateways...
        </span>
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
      id: "home",
      icon: <Home className="w-4 h-4" />,
      labelEn: "Home",
      labelHi: "मुख्य पृष्ठ",
    },
    {
      id: "dashboard",
      icon: <LayoutDashboard className="w-4 h-4" />,
      labelEn: "Dashboard",
      labelHi: "डैशबोर्ड",
    },
    {
      id: "map",
      icon: <Map className="w-4 h-4" />,
      labelEn: "City Map",
      labelHi: "शहर का नक्शा",
    },
    {
      id: "services",
      icon: <Layers className="w-4 h-4" />,
      labelEn: "Services",
      labelHi: "सेवाएं",
    },
    {
      id: "analytics",
      icon: <Activity className="w-4 h-4" />,
      labelEn: "Analytics",
      labelHi: "विश्लेषण",
    },
    {
      id: "citizen-portal",
      icon: <Users className="w-4 h-4" />,
      labelEn: "Citizen Portal",
      labelHi: "नागरिक पोर्टल",
    },
    {
      id: "ai-assistant",
      icon: <Bot className="w-4 h-4" />,
      labelEn: "AI Assistant",
      labelHi: "एआई सहायक",
    },
    {
      id: "phone-camera",
      icon: <Smartphone className="w-4 h-4" />,
      labelEn: "Mobile AI Cam",
      labelHi: "एआई मोबाइल कैमरा",
    },
  ];

  const bottomTabs = [
    {
      id: "about",
      icon: <Info className="w-4 h-4" />,
      labelEn: "About",
      labelHi: "के बारे में",
    },
    {
      id: "contact",
      icon: <Phone className="w-4 h-4" />,
      labelEn: "Contact",
      labelHi: "संपर्क",
    },
    {
      id: "profile",
      icon: <Settings className="w-4 h-4" />,
      labelEn: "Profile",
      labelHi: "प्रोफ़ाइल",
    },
  ];

  return (
    <div
      className={`min-h-screen text-slate-100 flex font-sans transition-all duration-300 ${
        highContrast ? "bg-black" : "bg-[#030712]"
      }`}
      style={{ fontSize: `${textScale * 14}px` }}
      id="main-sc-frame-canvas"
    >
      {/* 1. SIDEBAR NAVIGATION */}
      <aside
        className={`${mobileMenuOpen ? "flex absolute inset-y-0 left-0 z-50 w-64" : "hidden md:flex md:w-20 lg:w-64"} flex-col bg-slate-950 border-r border-white/10 transition-all duration-300 shadow-2xl`}
      >
        <div className="flex items-center gap-3 p-4 border-b border-white/10 h-[72px]">
          <div className="bg-blue-600 p-2.5 rounded-xl text-white shadow-lg shadow-blue-500/20 shrink-0">
            <Shield className="w-5 h-5 animate-pulse" />
          </div>
          <div
            className={`flex-col ${!mobileMenuOpen ? "md:hidden lg:flex" : "flex"}`}
          >
            <h1 className="font-display font-extrabold text-sm tracking-wider text-white uppercase leading-none">
              {isHindi ? "नोएडा स्मार्ट" : "Noida Smart"}
            </h1>
            <span className="text-[9px] font-mono text-zinc-500 uppercase mt-1">
              Sector-62 AI Hub
            </span>
          </div>
          {mobileMenuOpen && (
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="ml-auto p-2 text-zinc-400 hover:text-white md:hidden"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto py-4 flex flex-col gap-2 px-3 scrollbar-hide">
          <div
            className={`text-[10px] font-mono text-zinc-500 uppercase font-bold px-3 mb-1 ${!mobileMenuOpen ? "md:hidden lg:block" : "block"}`}
          >
            {isHindi ? "मुख्य मेनू" : "Main Menu"}
          </div>
          {navTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                handleTabChange(tab.id);
                setMobileMenuOpen(false);
              }}
              className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all cursor-pointer font-display uppercase tracking-wide ${
                activeTab === tab.id
                  ? "bg-blue-600 text-white font-bold shadow-md shadow-blue-600/10"
                  : "text-zinc-400 hover:bg-white/5 hover:text-white"
              }`}
              title={isHindi ? tab.labelHi : tab.labelEn}
            >
              <div className="shrink-0">{tab.icon}</div>
              <span
                className={`text-xs ${!mobileMenuOpen ? "md:hidden lg:inline" : "inline"}`}
              >
                {isHindi ? tab.labelHi : tab.labelEn}
              </span>
            </button>
          ))}

          <div
            className={`text-[10px] font-mono text-zinc-500 uppercase font-bold px-3 mt-6 mb-1 ${!mobileMenuOpen ? "md:hidden lg:block" : "block"}`}
          >
            {isHindi ? "अन्य" : "Others"}
          </div>
          {bottomTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                handleTabChange(tab.id);
                setMobileMenuOpen(false);
              }}
              className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all cursor-pointer font-display uppercase tracking-wide ${
                activeTab === tab.id
                  ? "bg-slate-800 text-white font-bold"
                  : "text-zinc-400 hover:bg-white/5 hover:text-white"
              }`}
              title={isHindi ? tab.labelHi : tab.labelEn}
            >
              <div className="shrink-0">{tab.icon}</div>
              <span
                className={`text-xs ${!mobileMenuOpen ? "md:hidden lg:inline" : "inline"}`}
              >
                {isHindi ? tab.labelHi : tab.labelEn}
              </span>
            </button>
          ))}
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* 2. TOP HEADER */}
        <header className="bg-slate-950/85 backdrop-blur-md border-b border-white/10 px-4 md:px-6 h-[72px] flex items-center justify-between shrink-0 z-40">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden md:flex items-center gap-2.5">
              <span className="text-blue-500 font-extrabold uppercase text-[11px] font-mono">
                SYSTEM PATH //
              </span>
              <span className="text-white uppercase font-bold tracking-wider text-[11px] font-mono">
                {activeTab}
              </span>
              <span className="text-zinc-600 text-[11px] font-mono">/</span>
              <span className="text-zinc-400 uppercase font-semibold text-[11px] font-mono hidden sm:inline">
                sector_62_noida_mainframe
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            {/* Global Search Box */}
            <div className="relative hidden sm:block w-48 xl:w-56">
              <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-zinc-500" />
              <input
                type="text"
                placeholder={isHindi ? "खोजें..." : "Global Search..."}
                className="w-full bg-slate-900 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500/40 font-sans"
                value={globalSearch}
                onChange={(e) => handleGlobalSearch(e.target.value)}
              />
              {/* Dropdown search results */}
              {showSearchDropdown && searchResults.length > 0 && (
                <div className="absolute top-9 left-0 right-0 bg-slate-950 border border-white/15 rounded-xl p-1.5 shadow-2xl z-50 text-[11px] font-mono divide-y divide-white/5">
                  {searchResults.map((res, idx) => (
                    <div
                      key={idx}
                      onClick={() => handleSelectSearchResult(res)}
                      className="p-2 hover:bg-white/5 cursor-pointer text-zinc-300 hover:text-white"
                    >
                      {res}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Language Toggle buttons */}
            <div className="bg-[#0b0c10] border border-white/10 rounded-lg p-0.5 flex items-center shrink-0">
              <button
                onClick={() => changeLanguage("en")}
                className={`px-2 py-1 rounded text-[9px] font-mono font-extrabold transition-all cursor-pointer ${
                  language === "en" ? "bg-blue-600 text-white" : "text-zinc-500"
                }`}
              >
                EN
              </button>
              <button
                onClick={() => changeLanguage("hi")}
                className={`px-2 py-1 rounded text-[9px] font-mono font-extrabold transition-all cursor-pointer ${
                  language === "hi" ? "bg-blue-600 text-white" : "text-zinc-500"
                }`}
              >
                HI
              </button>
            </div>

            {/* Notifications Trigger */}
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 hover:bg-white/5 rounded-lg text-zinc-400 hover:text-white cursor-pointer relative shrink-0 border border-white/5"
              title="System Alert Broadcasts"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500 animate-ping" />
            </button>

            {/* High Contrast eye toggle */}
            <button
              onClick={() => setHighContrast(!highContrast)}
              className={`p-2 rounded-lg cursor-pointer border shrink-0 ${
                highContrast
                  ? "bg-blue-600/10 border-blue-500 text-blue-400"
                  : "bg-transparent border-white/5 text-zinc-400 hover:text-white"
              }`}
              title="High Contrast Toggle"
            >
              <Eye className="w-4 h-4" />
            </button>

            {/* Logout */}
            <button
              onClick={handleLogout}
              className="bg-red-950/20 hover:bg-red-900/60 border border-red-500/30 text-red-400 p-2 rounded-lg shrink-0 cursor-pointer transition-colors"
              title={isHindi ? "लॉग आउट" : "LOG OUT"}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* 3. SUB-BAR: METRIC LEDGERS */}
        <div className="bg-[#070a14] border-b border-white/5 py-2.5 px-4 md:px-6 flex items-center justify-end gap-4 font-mono text-[11px] text-zinc-400 shrink-0">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded-lg border border-white/5">
              <Clock className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
              <span className="text-white font-bold">
                {timeStr || "00:00:00"}
              </span>
            </div>

            <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded-lg border border-white/5">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span>
                ALERTS:{" "}
                <strong className="text-white">{activeIncidents.length}</strong>
              </span>
            </div>

            <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded-lg border border-white/5">
              <CloudSun className="w-3.5 h-3.5 text-amber-400" />
              <span>{cityState.weather.temp}°C Sunny</span>
            </div>
          </div>
        </div>

        {/* 4. MAIN WORKSPACE */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-8 w-full flex flex-col relative bg-transparent scrollbar-hide">
          {/* VIEW 1: HOME PAGE */}
          {activeTab === "home" && (
            <SmartHome onNavigate={handleTabChange} language={language} />
          )}

          {/* VIEW 2: DASHBOARD */}
          {activeTab === "dashboard" && (
            <SmartDashboard
              cityState={cityState}
              onNavigate={handleTabChange}
              language={language}
              onTriggerQuickAction={handleTriggerQuickAction}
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
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                      viewMode === "2D"
                        ? "bg-blue-600 text-white font-bold"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    <Map className="w-3.5 h-3.5" /> 2D GIS Map
                  </button>
                  <button
                    onClick={() => setViewMode("3D")}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                      viewMode === "3D"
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
              addAuditLog={addAuditLog}
            />
          )}
          {activeTab === "home" && (
            <SmartHome onNavigate={handleTabChange} language={language} />
          )}

          {/* VIEW 2: DASHBOARD */}
          {activeTab === "dashboard" && (
            <SmartDashboard
              cityState={cityState}
              onNavigate={handleTabChange}
              language={language}
              onTriggerQuickAction={handleTriggerQuickAction}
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
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                      viewMode === "2D"
                        ? "bg-blue-600 text-white font-bold"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    <Map className="w-3.5 h-3.5" /> 2D GIS Map
                  </button>
                  <button
                    onClick={() => setViewMode("3D")}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                      viewMode === "3D"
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
              addAuditLog={addAuditLog}
            />
          )}

          {/* VIEW 7: AI ASSISTANT FULL PAGE CHAT */}
          {activeTab === "ai-assistant" && (
            <div className="bg-slate-900/40 border border-white/10 rounded-2xl p-6 flex flex-col h-[520px]">
              <div className="flex items-center gap-3 border-b border-white/10 pb-4 mb-4">
                <div className="bg-blue-600 p-2.5 rounded-xl text-white">
                  <Bot className="w-5 h-5 animate-bounce" />
                </div>
                <div>
                  <h3 className="text-sm font-bold font-display text-white tracking-wider uppercase">
                    CityGPT Command Hub
                  </h3>
                  <p className="text-[10px] text-zinc-500 font-mono">
                    Autonomous municipal planner assistant. Ingesting RAG
                    indices, traffic reports, and citizen bills.
                  </p>
                </div>
              </div>
              <div className="flex-1 overflow-hidden">
                <CityGPT />
              </div>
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

          {/* VIEW 11: REUSED HIDDEN DEDICATED ADMIN WORKSTATION */}
          {activeTab === "profile" && (
            <div className="mt-8 border-t border-white/5 pt-8">
              <SmartAdminPanel
                auditLogs={auditLogs}
                setAuditLogs={setAuditLogs}
                addAuditLog={addAuditLog}
                language={language}
              />
            </div>
          )}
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
                      className={`px-1.5 py-0.2 rounded text-[8px] font-bold uppercase ${
                        n.type === "warning"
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
                      className={`px-2.5 py-1.5 rounded-xl leading-normal max-w-[85%] ${
                        chat.sender === "user"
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
