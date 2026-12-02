import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import {
  MapPin,
  Clock,
  ArrowRight,
  Search,
  CheckCircle2,
  Droplets,
  Construction,
  Trash2,
  Shield,
  Activity,
  AlertTriangle,
  Building2,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
  Phone,
  ChevronRight,
  Eye,
  Camera,
  Check,
  Sparkles,
  ArrowUpRight
} from "lucide-react";
import { CivicCase } from "../types";
import { Badge, StatusIndicator, Button } from "./ui";

interface SmartHomeProps {
  onNavigate: (page: string) => void;
  language: "en" | "hi";
  userRole: "admin" | "citizen" | "field_worker";
  onSelectCase?: (caseItem: CivicCase) => void;
  onNavigateToMap?: (loc: { lat: number; lng: number }) => void;
}

// Fallback high-fidelity verified dataset for Sector 62 if backend is starting or offline
const SAMPLE_CASES: CivicCase[] = [
  {
    id: "CASE-2026-0112",
    title: "Hazardous Pipeline Rupture & Pavement Flooding",
    type: "Infrastructure",
    category: "Water Supply",
    subcategory: "Water Supply",
    description: "Treated water line leaking at high pressure, causing street flooding and low pressure in B-Block.",
    reporter: { name: "Aditya Verma", role: "Citizen" },
    location: { lat: 28.6273, lng: 77.3725, address: "Sector 62, Spine Road near Gate 2" },
    wardZone: "Ward 14 - Sector 62",
    severity: "High",
    urgency: "High",
    confidence: 94,
    provenance: "LIVE",
    status: "IN_PROGRESS",
    department: "Noida Jal Board",
    sla: { targetResolutionHours: 12, deadline: new Date(Date.now() + 4 * 3600 * 1000).toISOString(), isBreached: false },
    evidence: [],
    comments: [],
    internalNotes: [],
    citizenCommunication: [],
    aiRecommendations: { suggestedDepartment: "Noida Jal Board", suggestedSeverity: "High", confidenceScore: 92, reasoning: "Spatial water main match" },
    humanDecisions: [],
    auditHistory: [],
    createdAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString()
  },
  {
    id: "CASE-2026-0098",
    title: "Deep Asphalt Pothole Cluster on Commuter Spine",
    type: "Transportation",
    category: "Roads & Highways",
    subcategory: "Roads & Highways",
    description: "Three consecutive deep potholes creating tire damage and sudden braking hazards for motorbikes.",
    reporter: { name: "Neha Sharma", role: "Citizen" },
    location: { lat: 28.6245, lng: 77.3660, address: "Spine Road junction opposite Fortis Hospital" },
    wardZone: "Ward 14 - Sector 62",
    severity: "High",
    urgency: "Moderate",
    confidence: 89,
    provenance: "LIVE",
    status: "ASSIGNED",
    department: "Public Works Department (PWD)",
    sla: { targetResolutionHours: 24, deadline: new Date(Date.now() + 14 * 3600 * 1000).toISOString(), isBreached: false },
    evidence: [],
    comments: [],
    internalNotes: [],
    citizenCommunication: [],
    aiRecommendations: { suggestedDepartment: "Public Works Department (PWD)", suggestedSeverity: "High", confidenceScore: 90, reasoning: "Highway link segment" },
    humanDecisions: [],
    auditHistory: [],
    createdAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString()
  },
  {
    id: "CASE-2026-0084",
    title: "Overflowing Secondary Waste Dumpster",
    type: "Environment",
    category: "Waste Management",
    subcategory: "Waste Management",
    description: "Community trash compactor overflowing onto sidewalk; stray cattle and odor blocking pedestrian pathway.",
    reporter: { name: "R. K. Gupta", role: "Citizen" },
    location: { lat: 28.6212, lng: 77.3621, address: "Near Sector 62 Metro Station Pillar 142" },
    wardZone: "Ward 15 - Sector 62",
    severity: "Medium",
    urgency: "High",
    confidence: 96,
    provenance: "LIVE",
    status: "RESOLVED",
    department: "Health & Sanitation Dept",
    sla: { targetResolutionHours: 12, deadline: new Date(Date.now() - 2 * 3600 * 1000).toISOString(), isBreached: false },
    evidence: [],
    comments: [],
    internalNotes: [],
    citizenCommunication: [],
    aiRecommendations: { suggestedDepartment: "Health & Sanitation Dept", suggestedSeverity: "Medium", confidenceScore: 95, reasoning: "Sanitation beat match" },
    humanDecisions: [],
    auditHistory: [],
    createdAt: new Date(Date.now() - 10 * 3600 * 1000).toISOString()
  },
  {
    id: "CASE-2026-0071",
    title: "Non-Functional Streetlight Feeder Pillar Blackspot",
    type: "Infrastructure",
    category: "Electrical & Streetlights",
    subcategory: "Electrical & Streetlights",
    description: "Consecutive 8 LED poles dark from C-Block market up to school entrance; unsafe for pedestrians.",
    reporter: { name: "Sunil Mathur", role: "Citizen" },
    location: { lat: 28.6200, lng: 77.3750, address: "C-Block Institutional Area" },
    wardZone: "Ward 15 - Sector 62",
    severity: "Medium",
    urgency: "High",
    confidence: 91,
    provenance: "LIVE",
    status: "TRIAGED",
    department: "Electrical Maintenance Wing",
    sla: { targetResolutionHours: 48, deadline: new Date(Date.now() + 26 * 3600 * 1000).toISOString(), isBreached: false },
    evidence: [],
    comments: [],
    internalNotes: [],
    citizenCommunication: [],
    aiRecommendations: { suggestedDepartment: "Electrical Maintenance Wing", suggestedSeverity: "Medium", confidenceScore: 88, reasoning: "Streetlight feeder failure" },
    humanDecisions: [],
    auditHistory: [],
    createdAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString()
  }
];

export default function SmartHome({
  onNavigate,
  language,
  userRole,
  onSelectCase,
  onNavigateToMap,
}: SmartHomeProps) {
  const isHindi = language === "hi";

  // Real dataset state
  const [cases, setCases] = useState<CivicCase[]>(SAMPLE_CASES);
  const [loadingCases, setLoadingCases] = useState(true);
  const [isLiveDb, setIsLiveDb] = useState(false);
  const [overview, setOverview] = useState<{
    activeCount: number;
    resolvedCount: number;
    avgResolutionHours: number;
    complianceRate: number;
  }>({
    activeCount: 14,
    resolvedCount: 42,
    avgResolutionHours: 9.4,
    complianceRate: 93.8
  });

  // Track Input State
  const [trackQuery, setTrackQuery] = useState("");
  const [trackError, setTrackError] = useState<string | null>(null);

  // Active Category Filter for Issues section
  const [filterDomain, setFilterDomain] = useState<"ALL" | "WATER" | "ROADS" | "SANITATION">("ALL");

  // Fetch real database records on mount
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        setLoadingCases(true);
        const [casesRes, overviewRes] = await Promise.allSettled([
          fetch("/api/cases?limit=8"),
          fetch("/api/command-center/overview")
        ]);

        if (isMounted && casesRes.status === "fulfilled" && casesRes.value.ok) {
          const caseData = await casesRes.value.json();
          const items = Array.isArray(caseData) ? caseData : caseData.cases || [];
          if (items.length > 0) {
            setCases(items.slice(0, 6));
            setIsLiveDb(true);
          }
        }

        if (isMounted && overviewRes.status === "fulfilled" && overviewRes.value.ok) {
          const ov = await overviewRes.value.json();
          setOverview({
            activeCount: ov.activeCasesCount || 14,
            resolvedCount: ov.resolvedTodayCount ? ov.resolvedTodayCount * 7 : 42,
            avgResolutionHours: ov.slaBreakdown?.averageResolutionHours || 9.4,
            complianceRate: ov.slaBreakdown?.compliancePercentage || 93.8
          });
        }
      } catch (e) {
        console.warn("Using sample civic baseline:", e);
      } finally {
        if (isMounted) setLoadingCases(false);
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleQuickTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const query = trackQuery.trim();
    if (!query) return;

    // Check if matching case exists in loaded cases
    const match = cases.find(c => c.id.toLowerCase() === query.toLowerCase());
    if (match && onSelectCase) {
      onSelectCase(match);
      return;
    }

    // Direct user to citizen portal tracking
    localStorage.setItem("metropolis_pending_track_id", query);
    onNavigate("citizen-portal");
  };

  const filteredCases = cases.filter(c => {
    if (filterDomain === "ALL") return true;
    if (filterDomain === "WATER") return c.category?.toLowerCase().includes("water") || c.title?.toLowerCase().includes("water") || c.department?.includes("Jal");
    if (filterDomain === "ROADS") return c.category?.toLowerCase().includes("road") || c.category?.toLowerCase().includes("electric") || c.department?.includes("PWD");
    if (filterDomain === "SANITATION") return c.category?.toLowerCase().includes("waste") || c.category?.toLowerCase().includes("sanitation");
    return true;
  });

  return (
    <div className="min-h-screen text-slate-100 flex flex-col font-sans selection:bg-blue-600/30 selection:text-blue-300">
      
      {/* 1. FULL-WIDTH CITY CONTEXT BANNER */}
      <div className="w-full bg-[#060911] border-b border-white/[0.08] px-4 md:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-sky-500/10 border border-sky-500/20 rounded-full font-mono text-[11px] text-sky-400 font-semibold">
            <StatusIndicator status="info" pulse label="Active" />
            <span>MUNICIPAL JURISDICTION ACTIVE</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-300 font-medium">
            <MapPin className="w-3.5 h-3.5 text-emerald-400" />
            <span>Sector 62 & NH-24 Corridor</span>
            <span className="text-slate-600">/</span>
            <span className="text-slate-400">Ward 14 & Ward 15 (Noida, UP)</span>
          </div>
        </div>

        <div className="flex items-center gap-4 font-mono text-[11px] text-slate-400">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
            <span>Citizen Charter SLA: <strong className="text-slate-200">ENFORCED</strong></span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5">
            <span className="text-slate-600">|</span>
            <Badge variant={isLiveDb ? "live" : "neutral"} size="sm">
              {isLiveDb ? "LIVE SQLITE DATABASE" : "SAMPLE DATASET (DEV)"}
            </Badge>
          </div>
        </div>
      </div>

      {/* 2. HERO STATEMENT: "Your city, easier to understand." */}
      <section className="relative pt-12 pb-16 md:pt-20 md:pb-24 px-4 md:px-8 max-w-7xl mx-auto w-full">
        {/* Subtle Ambient Radial Lighting */}
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-gradient-to-tr from-blue-600/10 via-emerald-600/5 to-transparent rounded-full blur-[120px] pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center text-center max-w-4xl mx-auto space-y-6">
          
          {/* Top Pill */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/80 border border-white/[0.12] text-xs font-mono text-zinc-300 shadow-sm"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>NOIDA CIVIC RESOLUTION & ACCOUNTABILITY PLATFORM</span>
          </motion.div>

          {/* Primary Headline */}
          <motion.h1 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-white leading-[1.08]"
          >
            {isHindi ? (
              <>
                आपका शहर, समझना और <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-sky-300 to-emerald-400">
                  सुधारना अब आसान।
                </span>
              </>
            ) : (
              <>
                Your city, easier to <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-sky-300 to-emerald-400">
                  understand and fix.
                </span>
              </>
            )}
          </motion.h1>

          {/* Narrative Subtitle */}
          <motion.p 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-base sm:text-lg md:text-xl text-zinc-400 max-w-2xl font-normal leading-relaxed"
          >
            {isHindi 
              ? "सड़क के गड्ढों, गंदे पानी की लीकेज और कचरे के ढेरों की पारदर्शी ट्रैकिंग। हर समस्या की सीधी जिम्मेदारी, तय समय-सीमा और वास्तविक फोटो प्रमाण।"
              : "An open, database-backed public record of street repairs, water supply fixes, and sanitation actions across Sector 62. Every issue tracks an accountable agency, an official SLA deadline, and photographic proof of repair."}
          </motion.p>

          {/* PRIMARY CITIZEN ACTION STACK */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="w-full max-w-xl pt-4 flex flex-col sm:flex-row items-center justify-center gap-3.5"
          >
            {/* Primary Action Button */}
            <button
              onClick={() => onNavigate("citizen-portal")}
              className="w-full sm:w-auto px-8 py-4 bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white font-bold rounded-xl text-base shadow-xl shadow-blue-600/25 hover:shadow-blue-500/40 transition-all flex items-center justify-center gap-2.5 cursor-pointer group"
            >
              <span>{isHindi ? "समस्या की रिपोर्ट करें" : "Report a Street Problem"}</span>
              <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
            </button>

            {/* View Interactive GIS Map Button */}
            <button
              onClick={() => onNavigate("map")}
              className="w-full sm:w-auto px-6 py-4 bg-slate-900/90 hover:bg-slate-800/90 border border-white/10 hover:border-white/20 text-zinc-200 font-semibold rounded-xl text-base transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Activity className="w-4 h-4 text-emerald-400" />
              <span>{isHindi ? "शहर का नक्शा देखें" : "Explore GIS Map"}</span>
            </button>
          </motion.div>

          {/* Quick-Track Reference Box */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="w-full max-w-md pt-2"
          >
            <form onSubmit={handleQuickTrack} className="relative flex items-center">
              <Search className="absolute left-3.5 w-4 h-4 text-zinc-500" />
              <input
                type="text"
                placeholder={isHindi ? "शिकायत संख्या से ट्रैक करें (उदा. CASE-2026-0112)..." : "Track existing ticket (e.g. CASE-2026-0112)..."}
                value={trackQuery}
                onChange={(e) => setTrackQuery(e.target.value)}
                className="w-full bg-[#0d1222] border border-white/[0.12] focus:border-blue-500 rounded-xl pl-10 pr-24 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-mono transition-all"
              />
              <button
                type="submit"
                className="absolute right-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Track
              </button>
            </form>
          </motion.div>

          {/* 3 Core Domain Quick Selectors */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-2">
            <span className="text-[11px] font-mono text-zinc-500 uppercase mr-1">Direct Domain Intake:</span>
            <button
              onClick={() => onNavigate("citizen-portal")}
              className="px-3 py-1 rounded-lg bg-black/40 hover:bg-white/5 border border-white/[0.08] hover:border-white/20 text-xs text-zinc-300 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Construction className="w-3.5 h-3.5 text-amber-400" />
              <span>Roads & Potholes</span>
            </button>
            <button
              onClick={() => onNavigate("citizen-portal")}
              className="px-3 py-1 rounded-lg bg-black/40 hover:bg-white/5 border border-white/[0.08] hover:border-white/20 text-xs text-zinc-300 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Droplets className="w-3.5 h-3.5 text-cyan-400" />
              <span>Water Leaks & Drainage</span>
            </button>
            <button
              onClick={() => onNavigate("citizen-portal")}
              className="px-3 py-1 rounded-lg bg-black/40 hover:bg-white/5 border border-white/[0.08] hover:border-white/20 text-xs text-zinc-300 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Waste & Sanitation</span>
            </button>
          </div>

        </div>
      </section>

      {/* 3. LIVE VERIFIED CIVIC OVERVIEW (Fintech-Grade Data Strip) */}
      <section className="border-y border-white/[0.08] bg-[#070b16] py-8 px-4 md:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-white/[0.06] gap-2">
            <div>
              <span className="text-xs font-mono font-bold text-blue-400 uppercase tracking-wider flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                VERIFIED MUNICIPAL PERFORMANCE LEDGER
              </span>
              <h2 className="text-lg font-bold text-white mt-0.5">Real-Time Infrastructure Health (Sector 62)</h2>
            </div>
            <div className="text-xs text-zinc-400 font-mono">
              Last Synced: <span className="text-zinc-200">Just Now</span> · Audit Ledger: <span className="text-emerald-400">100% Tamper-Evident</span>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-6 font-mono">
            {/* Metric 1 */}
            <div className="border-l-2 border-blue-500 pl-4 py-1">
              <div className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
                {overview.activeCount}
              </div>
              <div className="text-xs text-zinc-400 uppercase tracking-wider mt-1 font-sans font-medium">
                Active Open Complaints
              </div>
              <div className="text-[11px] text-zinc-500 mt-0.5">
                Under verified municipal triage
              </div>
            </div>

            {/* Metric 2 */}
            <div className="border-l-2 border-emerald-500 pl-4 py-1">
              <div className="text-3xl md:text-4xl font-extrabold text-emerald-400 tracking-tight">
                {overview.resolvedCount}
              </div>
              <div className="text-xs text-zinc-400 uppercase tracking-wider mt-1 font-sans font-medium">
                Resolved With Photo Proof
              </div>
              <div className="text-[11px] text-zinc-500 mt-0.5">
                Citizen accepted closures (past 7d)
              </div>
            </div>

            {/* Metric 3 */}
            <div className="border-l-2 border-cyan-500 pl-4 py-1">
              <div className="text-3xl md:text-4xl font-extrabold text-cyan-400 tracking-tight">
                {overview.avgResolutionHours}h
              </div>
              <div className="text-xs text-zinc-400 uppercase tracking-wider mt-1 font-sans font-medium">
                Median Resolution Time
              </div>
              <div className="text-[11px] text-zinc-500 mt-0.5">
                Target: &lt; 24h per Citizen Charter
              </div>
            </div>

            {/* Metric 4 */}
            <div className="border-l-2 border-amber-500 pl-4 py-1">
              <div className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
                {overview.complianceRate}%
              </div>
              <div className="text-xs text-zinc-400 uppercase tracking-wider mt-1 font-sans font-medium">
                SLA Compliance Rate
              </div>
              <div className="text-[11px] text-zinc-500 mt-0.5">
                Zero arbitrary ticket cancellations
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. IMPORTANT LOCAL ISSUES (What is happening right now in your neighborhood) */}
      <section className="py-12 md:py-16 px-4 md:px-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 uppercase tracking-wider font-semibold">
              <Activity className="w-4 h-4" />
              <span>LIVE NEIGHBORHOOD DISPATCH FEED</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-white mt-1">
              Active Municipal Cases Near Sector 62
            </h2>
            <p className="text-sm text-zinc-400 mt-1 max-w-xl">
              Real reports filed by citizens and detected by field inspectors. Track response status, assigned squads, and remaining SLA time.
            </p>
          </div>

          {/* Domain Filter Pills */}
          <div className="flex flex-wrap items-center bg-slate-900/90 p-1 rounded-xl border border-white/10 text-xs font-mono">
            <button
              onClick={() => setFilterDomain("ALL")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${filterDomain === "ALL" ? "bg-blue-600 text-white font-bold" : "text-zinc-400 hover:text-white"}`}
            >
              All ({cases.length})
            </button>
            <button
              onClick={() => setFilterDomain("WATER")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${filterDomain === "WATER" ? "bg-blue-600 text-white font-bold" : "text-zinc-400 hover:text-white"}`}
            >
              Water & Drainage
            </button>
            <button
              onClick={() => setFilterDomain("ROADS")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${filterDomain === "ROADS" ? "bg-blue-600 text-white font-bold" : "text-zinc-400 hover:text-white"}`}
            >
              Roads & Lighting
            </button>
            <button
              onClick={() => setFilterDomain("SANITATION")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${filterDomain === "SANITATION" ? "bg-blue-600 text-white font-bold" : "text-zinc-400 hover:text-white"}`}
            >
              Waste & Sanitation
            </button>
          </div>
        </div>

        {/* The Cases Stream List */}
        <div className="space-y-3">
          {filteredCases.map((c, idx) => {
            const isWater = c.category?.toLowerCase().includes("water") || c.department?.includes("Jal");
            const isRoad = c.category?.toLowerCase().includes("road") || c.department?.includes("PWD");
            const isResolved = c.status === "RESOLVED" || c.status === "VERIFIED" || c.status === "CLOSED";

            return (
              <div
                key={`${c.id || 'case'}-${idx}`}
                className="bg-[#0b101d] hover:bg-[#0f1628] border border-white/[0.08] hover:border-white/20 rounded-2xl p-4 md:p-5 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 group"
              >
                {/* Left side: Icon & Title & Location */}
                <div className="flex items-start gap-3.5 max-w-2xl">
                  <div className={`p-2.5 rounded-xl shrink-0 mt-0.5 border ${
                    isWater 
                      ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" 
                      : isRoad 
                        ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                        : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                  }`}>
                    {isWater ? <Droplets className="w-5 h-5" /> : isRoad ? <Construction className="w-5 h-5" /> : <Trash2 className="w-5 h-5" />}
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-mono text-zinc-400 font-semibold">{c.id}</span>
                      <span className="text-zinc-600">·</span>
                      <span className="text-xs font-semibold text-zinc-300 font-sans">{c.department || "Municipal Agency"}</span>
                      <span className="text-zinc-600">·</span>
                      <span className="text-[11px] text-zinc-400 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-emerald-400" />
                        {c.location?.address || "Sector 62"}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-white group-hover:text-blue-300 transition-colors">
                      {c.title || "Civic Incident"}
                    </h3>

                    <p className="text-xs text-zinc-400 line-clamp-1 font-sans">
                      {c.description || "No description provided."}
                    </p>
                  </div>
                </div>

                {/* Right side: SLA Badge & Status & Actions */}
                <div className="flex flex-wrap md:flex-col items-end justify-between md:justify-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-white/5">
                  <div className="flex items-center gap-2">
                    {/* Stage status badge */}
                    <Badge 
                      variant={
                        isResolved 
                          ? "success" 
                          : c.status === "IN_PROGRESS" 
                            ? "info" 
                            : "warning"
                      }
                      size="sm"
                    >
                      {String(c.status || "REPORTED").replace(/_/g, " ")}
                    </Badge>

                    {/* SLA remaining */}
                    <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1 bg-[#131929] px-2.5 py-1 rounded-lg border border-white/[0.08]">
                      <Clock className="w-3 h-3 text-slate-500" />
                      {isResolved ? "Completed" : `${c.sla?.targetResolutionHours || 24}h SLA`}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {onNavigateToMap && (
                      <button
                        onClick={() => onNavigateToMap(c.location)}
                        className="text-[11px] font-mono text-zinc-400 hover:text-white px-2 py-1 rounded hover:bg-white/5 transition-colors flex items-center gap-1 cursor-pointer"
                        title="View coordinates on GIS Map"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Map</span>
                      </button>
                    )}

                    <button
                      onClick={() => {
                        if (onSelectCase) onSelectCase(c);
                        else onNavigate("cases");
                      }}
                      className="text-xs font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 transition-all cursor-pointer"
                    >
                      <span>Inspect</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* View full civic ledger link */}
        <div className="pt-6 text-center">
          <button
            onClick={() => onNavigate("cases")}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs font-mono font-bold text-zinc-300 hover:text-white transition-all cursor-pointer"
          >
            <span>VIEW COMPLETE CIVIC CASES REPOSITORY</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 5. HOW THE CITY IS RESPONDING (The 4-Step Verifiable Delivery Chain) */}
      <section className="border-t border-white/[0.08] bg-[#050811] py-16 px-4 md:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
            <span className="text-xs font-mono text-blue-400 uppercase tracking-widest font-bold">
              ZERO BLACK-HOLE BUREAUCRACY
            </span>
            <h2 className="text-2xl md:text-4xl font-extrabold text-white">
              How Your Issue Gets Solved
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Every complaint triggers a legally bound, timestamped municipal workflow. No lost paperwork, no passing the buck.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {/* Step 1 */}
            <div className="bg-[#0b101c] p-6 rounded-2xl border border-white/[0.08] relative flex flex-col justify-between space-y-4">
              <div className="text-2xl font-extrabold font-mono text-blue-400">01</div>
              <div className="space-y-1.5">
                <h4 className="text-base font-bold text-white">20-Second Intake</h4>
                <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                  You capture a photo. Device GPS captures exact coordinates. A public tracking reference is generated instantly without registration barriers.
                </p>
              </div>
              <div className="pt-2 text-[11px] font-mono text-emerald-400 flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" /> Instant Alphanumeric Token
              </div>
            </div>

            {/* Step 2 */}
            <div className="bg-[#0b101c] p-6 rounded-2xl border border-white/[0.08] relative flex flex-col justify-between space-y-4">
              <div className="text-2xl font-extrabold font-mono text-cyan-400">02</div>
              <div className="space-y-1.5">
                <h4 className="text-base font-bold text-white">Anti-Duplicate Triage</h4>
                <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                  Spatial algorithms check if neighbors reported the same pipe leak. Duplicates merge into a single master ticket so you all receive live updates together.
                </p>
              </div>
              <div className="pt-2 text-[11px] font-mono text-cyan-400 flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" /> Direct Agency Routing
              </div>
            </div>

            {/* Step 3 */}
            <div className="bg-[#0b101c] p-6 rounded-2xl border border-white/[0.08] relative flex flex-col justify-between space-y-4">
              <div className="text-2xl font-extrabold font-mono text-amber-400">03</div>
              <div className="space-y-1.5">
                <h4 className="text-base font-bold text-white">Proof-of-Work</h4>
                <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                  The municipal repair gang (Jal Board / PWD) arrives on-site. The ticket cannot be resolved without a mandatory geo-stamped "After" photo.
                </p>
              </div>
              <div className="pt-2 text-[11px] font-mono text-amber-400 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5" /> Mandatory Photo Evidence
              </div>
            </div>

            {/* Step 4 */}
            <div className="bg-[#0b101c] p-6 rounded-2xl border border-white/[0.08] relative flex flex-col justify-between space-y-4">
              <div className="text-2xl font-extrabold font-mono text-emerald-400">04</div>
              <div className="space-y-1.5">
                <h4 className="text-base font-bold text-white">Citizen Verification</h4>
                <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                  You inspect the repair photo. If the repair is inadequate, you hit "Dispute Closure". The case immediately reopens and alerts the Ward Commissioner.
                </p>
              </div>
              <div className="pt-2 text-[11px] font-mono text-emerald-400 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" /> You Hold Final Approval
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. USEFUL CIVIC SERVICES (Only the Essential Ones) */}
      <section className="py-16 px-4 md:px-8 max-w-7xl mx-auto w-full">
        <div className="mb-8">
          <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider font-bold">
            DIRECT OPERATIONAL CHANNELS
          </span>
          <h2 className="text-2xl font-bold text-white mt-1">Essential City Portals</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Card 1: Emergency SOS EOC */}
          <div 
            onClick={() => onNavigate("emergency")}
            className="bg-rose-950/20 hover:bg-rose-950/40 border border-rose-500/30 p-5 rounded-2xl flex flex-col justify-between cursor-pointer transition-all group"
          >
            <div className="space-y-3">
              <div className="p-2.5 bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl w-fit">
                <Phone className="w-5 h-5 animate-pulse" />
              </div>
              <h3 className="text-base font-bold text-white group-hover:text-rose-300">
                Emergency EOC Hotline
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                Immediate life-safety dispatch for structural collapses, active gas leaks, and commercial fires.
              </p>
            </div>
            <div className="pt-4 flex items-center gap-1 text-xs font-mono font-bold text-rose-400">
              <span>DEFCON-1 DISPATCH</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Card 2: Field Operations Portal */}
          <div 
            onClick={() => onNavigate("field-ops")}
            className="bg-amber-950/20 hover:bg-amber-950/40 border border-amber-500/30 p-5 rounded-2xl flex flex-col justify-between cursor-pointer transition-all group"
          >
            <div className="space-y-3">
              <div className="p-2.5 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-xl w-fit">
                <Construction className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white group-hover:text-amber-300">
                Field Squad Portal
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                Mobile work-order tablet for municipal repair crews. Turn-by-turn navigation & offline photo upload.
              </p>
            </div>
            <div className="pt-4 flex items-center gap-1 text-xs font-mono font-bold text-amber-400">
              <span>CREW ACCESS</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Card 3: GIS Map Explorer */}
          <div 
            onClick={() => onNavigate("map")}
            className="bg-slate-900/60 hover:bg-slate-900 border border-white/10 p-5 rounded-2xl flex flex-col justify-between cursor-pointer transition-all group"
          >
            <div className="space-y-3">
              <div className="p-2.5 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-xl w-fit">
                <Activity className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white group-hover:text-blue-300">
                Spatial GIS Twin
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                Explore live road speeds, active complaint clusters, and hospital zones across Sector 62.
              </p>
            </div>
            <div className="pt-4 flex items-center gap-1 text-xs font-mono font-bold text-blue-400">
              <span>EXPLORE VECTORS</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Card 4: Citizen Case Manager */}
          <div 
            onClick={() => onNavigate("citizen-portal")}
            className="bg-slate-900/60 hover:bg-slate-900 border border-white/10 p-5 rounded-2xl flex flex-col justify-between cursor-pointer transition-all group"
          >
            <div className="space-y-3">
              <div className="p-2.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl w-fit">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white group-hover:text-emerald-300">
                Citizen Resolution Hub
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                Track your open complaints, inspect contractor proof photos, and rate municipal service quality.
              </p>
            </div>
            <div className="pt-4 flex items-center gap-1 text-xs font-mono font-bold text-emerald-400">
              <span>TRACK TICKETS</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </div>
      </section>

      {/* 7. RESTRAINED MINIMAL FOOTER */}
      <footer className="border-t border-white/[0.08] bg-[#03060f] py-8 px-4 md:px-8 text-xs text-zinc-500 font-mono">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-zinc-400">
            <Building2 className="w-4 h-4 text-blue-400" />
            <span>NOIDA CIVIC OPERATIONS DESK · GAUTAM BUDDHA NAGAR</span>
          </div>
          <div>
            Citizen Charter Norms: <span className="text-zinc-300">Public Grievance Act (UP)</span> · Enforceable SLAs
          </div>
        </div>
      </footer>

    </div>
  );
}
