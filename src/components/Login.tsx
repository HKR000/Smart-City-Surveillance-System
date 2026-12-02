import React, { useState, useEffect } from "react";
import {
  Shield,
  Lock,
  User,
  UserPlus,
  LogIn,
  Eye,
  EyeOff,
  AlertTriangle,
  HardHat,
  Users,
  ChevronDown,
  Globe,
  CheckCircle2,
  HelpCircle,
  Building2,
  BadgeCheck,
  Phone,
  MapPin,
  FileBadge,
  ArrowLeft
} from "lucide-react";
import { useUIStore } from "../store/useUIStore";

interface LoginProps {
  onLoginSuccess: (user: { username: string; role: string }) => void;
  initialMode?: "login" | "register";
  initialRole?: RoleType;
  onCancel?: () => void;
}

type RoleType = "citizen" | "field_worker" | "admin";

export default function Login({ 
  onLoginSuccess,
  initialMode = "login",
  initialRole = "admin",
  onCancel
}: LoginProps) {
  const setToken = useUIStore((state) => state.setToken);
  const setRole = useUIStore((state) => state.setRole);
  const setUsernameState = useUIStore((state) => state.setUsername);

  // Authentication Mode: Sign In vs Sign Up
  const [accessMode, setAccessMode] = useState<"login" | "register">(initialMode);

  // Selected Persona: Citizen vs Field Crew vs Command Authority
  const [selectedRole, setSelectedRole] = useState<RoleType>(initialRole);

  useEffect(() => {
    if (initialMode) setAccessMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (initialRole) setSelectedRole(initialRole);
  }, [initialRole]);

  // Sign In States
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("admin");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Error and Submission States
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [lang, setLang] = useState<"en" | "hi">("en");

  // Registration States - Shared
  const [regUsername, setRegUsername] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regFullName, setRegFullName] = useState("");
  const [regPhone, setRegPhone] = useState("");

  // Registration States - Role Specific
  // 1. Citizen Specific
  const [regWard, setRegWard] = useState("Ward 14 (Sector 62)");
  const [regAadhaarRef, setRegAadhaarRef] = useState("");

  // 2. Field Worker Specific
  const [regBadgeId, setRegBadgeId] = useState("");
  const [regDepartment, setRegDepartment] = useState("Noida Jal Board");
  const [regTeam, setRegTeam] = useState("Rapid Repair Unit 3");

  // 3. Command Authority Specific
  const [regServiceId, setRegServiceId] = useState("");
  const [regDivision, setRegDivision] = useState("Central Surveillance & Video Matrix");

  // Quick Demo Credential Filler
  const handleQuickFill = (role: RoleType) => {
    setSelectedRole(role);
    setAccessMode("login");
    setError("");
    setSuccessMessage("");
    if (role === "admin") {
      setUsername("admin");
      setPassword("admin");
    } else if (role === "field_worker") {
      setUsername("field1");
      setPassword("field123");
    } else {
      setUsername("citizen1");
      setPassword("citizen123");
    }
  };

  // Sign In Handler
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError("Please fill out all credentials.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    setSuccessMessage("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          password: password.trim(),
          portalRole: selectedRole,
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Authentication failed. Invalid username or passcode.");
      }

      setToken(data.token);
      setRole(data.user.role);
      setUsernameState(data.user.username);
      onLoginSuccess({ username: data.user.username, role: data.user.role });
    } catch (err: any) {
      setError(err.message || "Failed to authenticate against Metropolis database. Please verify your registered credentials.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Sign Up Handler - Supports 3 distinct forms & payloads
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!regUsername.trim() || !regPassword.trim() || !regConfirmPassword.trim() || !regFullName.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setError("Passcodes do not match. Please verify.");
      return;
    }

    if (regPassword.length < 4) {
      setError("Passcode must be at least 4 characters.");
      return;
    }

    setIsSubmitting(true);

    // Map role type to system role string
    const roleString = selectedRole === "admin" ? "Admin" : selectedRole === "field_worker" ? "Field_Worker" : "Citizen";

    // Build role-tailored registration payload
    let payload: any = {
      username: regUsername.trim(),
      password: regPassword.trim(),
      role: roleString,
      name: regFullName.trim(),
      phone: regPhone.trim()
    };

    if (selectedRole === "citizen") {
      payload.ward = regWard;
      payload.badgeId = regAadhaarRef.trim() || undefined;
    } else if (selectedRole === "field_worker") {
      payload.badgeId = regBadgeId.trim() || "NJB-STAFF-1";
      payload.department = regDepartment;
      payload.team = regTeam.trim() || "Rapid Response Squad Alpha";
    } else if (selectedRole === "admin") {
      payload.badgeId = regServiceId.trim() || "ICCC-HQ-01";
      payload.department = regDivision;
    }

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Registration failed.");
      }

      setSuccessMessage(`Account created successfully as ${roleString}! Auto-logging in...`);

      // Auto-log in after successful registration
      setTimeout(async () => {
        try {
          const loginRes = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username: regUsername.trim(), password: regPassword.trim() })
          });
          const loginData = await loginRes.json();
          if (loginRes.ok) {
            setToken(loginData.token);
            setRole(loginData.user.role);
            setUsernameState(loginData.user.username);
            onLoginSuccess({ username: loginData.user.username, role: loginData.user.role });
          } else {
            setUsername(regUsername);
            setPassword(regPassword);
            setAccessMode("login");
          }
        } catch {
          setUsername(regUsername);
          setPassword(regPassword);
          setAccessMode("login");
        }
      }, 1000);
    } catch (err: any) {
      setError(err.message || "Failed to register account.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#141414] text-white flex flex-col justify-between font-sans selection:bg-[#E50914] selection:text-white overflow-x-hidden">

      {/* 1. CINEMATIC NETFLIX-STYLE BACKGROUND */}
      <div
        className="absolute inset-0 bg-cover bg-center pointer-events-none opacity-40 mix-blend-luminosity scale-105 filter blur-[0.5px]"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=2000&q=80')`
        }}
      />

      {/* High-contrast Netflix vignette overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/90 pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.8)_80%)] pointer-events-none" />

      {/* 2. NETFLIX-STYLE TOP HEADER */}
      <header className="relative z-20 flex items-center justify-between px-6 py-5 md:px-16 md:py-7">
        <div className="flex items-center gap-3">
          <h1 className="text-[#E50914] font-black text-3xl md:text-5xl tracking-tighter uppercase font-display select-none drop-shadow-[0_2px_12px_rgba(229,9,20,0.6)]">
            METROPOLIS
          </h1>
          <span className="hidden sm:inline-block text-[10px] font-mono tracking-widest text-zinc-400 bg-white/5 border border-white/10 px-2 py-0.5 rounded">
            CIVIC OS // SECTOR 62
          </span>
        </div>

        <div className="flex items-center gap-3">
          {onCancel && (
            <button
              onClick={onCancel}
              className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-lg px-3 py-1.5 text-xs font-mono font-medium cursor-pointer transition shadow-sm"
              title="Return to City Map & Dashboard"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to App</span>
            </button>
          )}

          {/* Language Selector */}
          <div className="relative inline-block text-left">
            <button
              onClick={() => setLang(lang === "en" ? "hi" : "en")}
              className="flex items-center gap-2 bg-black/60 hover:bg-black/90 text-zinc-200 border border-white/20 rounded px-3 py-1 text-xs font-medium cursor-pointer transition"
            >
              <Globe className="w-3.5 h-3.5 text-zinc-400" />
              <span>{lang === "en" ? "English" : "हिन्दी"}</span>
              <ChevronDown className="w-3 h-3 text-zinc-400" />
            </button>
          </div>

          {/* System Status Pill */}
          <div className="hidden md:flex items-center gap-1.5 bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 text-[11px] font-mono px-2.5 py-1 rounded-full">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>ICCC GRID ONLINE</span>
          </div>
        </div>
      </header>

      {/* 3. CENTERED FLOATING PORTAL SIGN-IN / SIGN-UP CARD */}
      <main className="relative z-20 flex-1 flex flex-col items-center justify-center px-4 py-6 md:py-10 max-w-4xl mx-auto w-full">

        {/* THREE DEDICATED PORTAL GATEWAY CARDS */}
        <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
          {/* PORTAL 1: CITIZEN */}
          <button
            type="button"
            onClick={() => { setSelectedRole("citizen"); setError(""); setSuccessMessage(""); }}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
              selectedRole === "citizen"
                ? "bg-emerald-950/40 border-emerald-500 shadow-xl shadow-emerald-500/10 ring-1 ring-emerald-500"
                : "bg-black/60 border-white/10 hover:border-white/20 hover:bg-black/80 text-zinc-400"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className={`p-2 rounded-xl ${selectedRole === "citizen" ? "bg-emerald-500 text-black" : "bg-zinc-800 text-zinc-400"}`}>
                <Users className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                PORTAL 1
              </span>
            </div>
            <div>
              <h3 className="text-white font-bold text-sm">Citizen Portal</h3>
              <p className="text-xs text-zinc-400 line-clamp-2 mt-0.5">
                Report civic issues with on-spot mobile evidence, panic SOS alerts & SLA tracking.
              </p>
            </div>
            <span className={`text-[11px] font-mono font-semibold ${selectedRole === "citizen" ? "text-emerald-400" : "text-zinc-500"}`}>
              {selectedRole === "citizen" ? "● Active Gateway" : "Select Portal →"}
            </span>
          </button>

          {/* PORTAL 2: FIELD OPS */}
          <button
            type="button"
            onClick={() => { setSelectedRole("field_worker"); setError(""); setSuccessMessage(""); }}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
              selectedRole === "field_worker"
                ? "bg-amber-950/40 border-amber-500 shadow-xl shadow-amber-500/10 ring-1 ring-amber-500"
                : "bg-black/60 border-white/10 hover:border-white/20 hover:bg-black/80 text-zinc-400"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className={`p-2 rounded-xl ${selectedRole === "field_worker" ? "bg-amber-500 text-black" : "bg-zinc-800 text-zinc-400"}`}>
                <HardHat className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
                PORTAL 2
              </span>
            </div>
            <div>
              <h3 className="text-white font-bold text-sm">Field Operations Portal</h3>
              <p className="text-xs text-zinc-400 line-clamp-2 mt-0.5">
                Dispatch orders, turn-by-turn Google Maps navigation, on-site check-in & resolution proof.
              </p>
            </div>
            <span className={`text-[11px] font-mono font-semibold ${selectedRole === "field_worker" ? "text-amber-400" : "text-zinc-500"}`}>
              {selectedRole === "field_worker" ? "● Active Gateway" : "Select Portal →"}
            </span>
          </button>

          {/* PORTAL 3: COMMAND AUTHORITY */}
          <button
            type="button"
            onClick={() => { setSelectedRole("admin"); setError(""); setSuccessMessage(""); }}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
              selectedRole === "admin"
                ? "bg-blue-950/40 border-blue-500 shadow-xl shadow-blue-500/10 ring-1 ring-blue-500"
                : "bg-black/60 border-white/10 hover:border-white/20 hover:bg-black/80 text-zinc-400"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className={`p-2 rounded-xl ${selectedRole === "admin" ? "bg-blue-500 text-white" : "bg-zinc-800 text-zinc-400"}`}>
                <Shield className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30">
                PORTAL 3
              </span>
            </div>
            <div>
              <h3 className="text-white font-bold text-sm">Command Authority</h3>
              <p className="text-xs text-zinc-400 line-clamp-2 mt-0.5">
                ICCC central surveillance, case routing to departments & teams, drone matrix & SLA oversight.
              </p>
            </div>
            <span className={`text-[11px] font-mono font-semibold ${selectedRole === "admin" ? "text-blue-400" : "text-zinc-500"}`}>
              {selectedRole === "admin" ? "● Active Gateway" : "Select Portal →"}
            </span>
          </button>
        </div>

        {/* AUTHENTICATION FORM CARD */}
        <div className={`w-full max-w-[520px] bg-black/80 backdrop-blur-md rounded-2xl p-6 sm:p-10 border shadow-2xl transition-all ${
          selectedRole === "citizen"
            ? "border-emerald-500/40 shadow-emerald-950/30"
            : selectedRole === "field_worker"
            ? "border-amber-500/40 shadow-amber-950/30"
            : "border-blue-500/40 shadow-blue-950/30"
        }`}>

          {/* Form Header with Portal Badge */}
          <div className="mb-6 flex items-start justify-between border-b border-white/10 pb-4">
            <div>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border uppercase inline-block mb-1.5 ${
                selectedRole === "citizen"
                  ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                  : selectedRole === "field_worker"
                  ? "bg-amber-500/20 text-amber-400 border-amber-500/30"
                  : "bg-blue-500/20 text-blue-400 border-blue-500/30"
              }`}>
                {selectedRole === "citizen" && "Citizen Portal Login Gateway"}
                {selectedRole === "field_worker" && "Field Operations Login Gateway"}
                {selectedRole === "admin" && "Command Authority Login Gateway"}
              </span>
              <h2 className="text-white text-2xl font-bold tracking-tight">
                {accessMode === "login" ? "Sign In to Portal" : "Sign Up / Register Account"}
              </h2>
            </div>

            {/* Sign In vs Register toggle */}
            <div className="flex bg-zinc-900 rounded-xl p-1 border border-white/10 text-xs font-mono shadow-inner">
              <button
                type="button"
                onClick={() => { setAccessMode("login"); setError(""); setSuccessMessage(""); }}
                className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer font-bold ${
                  accessMode === "login" 
                    ? "bg-white text-black shadow-md" 
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setAccessMode("register"); setError(""); setSuccessMessage(""); }}
                className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer font-bold ${
                  accessMode === "register" 
                    ? "bg-white text-black shadow-md" 
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                Sign Up
              </button>
            </div>
          </div>

          {/* ONE-CLICK DEMO AUTHENTICATION SHORTCUT */}
          <div className="mb-5 p-3 bg-zinc-900/90 border border-white/10 rounded-xl flex items-center justify-between text-xs">
            <span className="text-zinc-400 text-[11px] font-mono">One-Click Test:</span>
            <button
              type="button"
              onClick={() => handleQuickFill(selectedRole)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm ${
                selectedRole === "citizen"
                  ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                  : selectedRole === "field_worker"
                  ? "bg-amber-500 hover:bg-amber-400 text-black"
                  : "bg-blue-600 hover:bg-blue-500 text-white"
              }`}
            >
              <span>⚡ Load {selectedRole === "citizen" ? "Resident Aakash" : selectedRole === "field_worker" ? "Crew Er. Ramesh" : "Director Sharma"}</span>
            </button>
          </div>

          {/* ERROR ALERT */}
          {error && (
            <div className="mb-5 p-3 rounded-xl bg-rose-950/60 border border-rose-500/50 text-rose-200 text-xs flex items-start gap-2 animate-shake">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* SUCCESS ALERT */}
          {successMessage && (
            <div className="mb-5 p-3 rounded-xl bg-emerald-950/80 border border-emerald-500 text-emerald-200 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 1: SIGN IN FORM FOR SELECTED ROLE                                     */}
          {/* ========================================================================= */}
          {accessMode === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">

              {/* Username Input */}
              <div>
                <label className="block text-[11px] text-zinc-400 font-medium mb-1 font-mono">
                  {selectedRole === "citizen" && "Citizen Username or Mobile Phone"}
                  {selectedRole === "field_worker" && "Field Officer Staff ID or Username"}
                  {selectedRole === "admin" && "Command Clearance ID or Username"}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={
                      selectedRole === "citizen" ? "e.g. citizen1 or 9876543210" :
                        selectedRole === "field_worker" ? "e.g. field1 or NJB-RR-03" : "e.g. admin"
                    }
                    className="w-full bg-[#222] hover:bg-[#282828] focus:bg-[#303030] text-white px-4 py-3 rounded-xl text-sm outline-none transition border border-white/10 focus:border-white/30 placeholder-zinc-500 font-mono"
                  />
                  <div className="absolute right-3.5 top-3.5 text-zinc-400 pointer-events-none">
                    {selectedRole === "citizen" && <User className="w-4 h-4 text-emerald-400" />}
                    {selectedRole === "field_worker" && <HardHat className="w-4 h-4 text-amber-400" />}
                    {selectedRole === "admin" && <Shield className="w-4 h-4 text-blue-400" />}
                  </div>
                </div>
              </div>

              {/* Password Input */}
              <div>
                <label className="block text-[11px] text-zinc-400 font-medium mb-1 font-mono">
                  Passcode / Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter passcode"
                    className="w-full bg-[#222] hover:bg-[#282828] focus:bg-[#303030] text-white px-4 py-3 rounded-xl text-sm outline-none transition border border-white/10 focus:border-white/30 placeholder-zinc-500 pr-10 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3 text-zinc-400 hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Dynamic Branded Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full mt-2 font-mono font-bold py-3.5 px-4 rounded-xl text-sm transition-all duration-200 shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
                  selectedRole === "citizen"
                    ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30"
                    : selectedRole === "field_worker"
                    ? "bg-amber-500 hover:bg-amber-400 text-black shadow-amber-500/30"
                    : "bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/30"
                }`}
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Authenticating Credentials...
                  </span>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    Enter {selectedRole === "citizen" ? "Citizen Portal" : selectedRole === "field_worker" ? "Field Ops Portal" : "Command Authority"}
                  </>
                )}
              </button>

              {/* Netflix Style "Remember Me" & "Need Help" */}
              <div className="flex items-center justify-between text-xs text-zinc-400 pt-2">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded bg-[#333] border-zinc-600 text-[#E50914] focus:ring-0 w-3.5 h-3.5"
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowHelpModal(true)}
                  className="hover:underline text-zinc-400 hover:text-white cursor-pointer"
                >
                  Need help?
                </button>
              </div>

            </form>
          ) : (
            /* ========================================================================= */
            /* TAB 2: THREE DIFFERENT SIGN UP FORMS (CITIZEN / FIELD CREW / AUTHORITY)   */
            /* ========================================================================= */
            <form onSubmit={handleRegister} className="space-y-3.5">

              {/* 1. CITIZEN SIGN UP FORM */}
              {selectedRole === "citizen" && (
                <>
                  <div>
                    <label className="block text-[11px] text-zinc-400 font-medium mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={regFullName}
                      onChange={(e) => setRegFullName(e.target.value)}
                      placeholder="e.g. Rajesh Sharma"
                      className="w-full bg-[#333333] focus:bg-[#454545] text-white px-3.5 py-2.5 rounded text-xs outline-none border-b-2 border-transparent focus:border-[#E50914]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-zinc-400 font-medium mb-1">
                        Mobile Phone (+91) *
                      </label>
                      <input
                        type="tel"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="98112-XXXXX"
                        className="w-full bg-[#333333] focus:bg-[#454545] text-white px-3.5 py-2.5 rounded text-xs outline-none border-b-2 border-transparent focus:border-[#E50914]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 font-medium mb-1">
                        Sector / Ward
                      </label>
                      <select
                        value={regWard}
                        onChange={(e) => setRegWard(e.target.value)}
                        className="w-full bg-[#333333] text-white px-3 py-2.5 rounded text-xs outline-none border-b-2 border-transparent focus:border-[#E50914]"
                      >
                        <option value="Ward 14 (Sector 62)">Ward 14 (Sector 62)</option>
                        <option value="Ward 15 (Sector 63)">Ward 15 (Sector 63)</option>
                        <option value="Ward 12 (Sector 58)">Ward 12 (Sector 58)</option>
                        <option value="Ward 08 (NH-24 Corridor)">Ward 08 (NH-24 Corridor)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-zinc-400 font-medium mb-1">
                      Citizen Username *
                    </label>
                    <input
                      type="text"
                      value={regUsername}
                      onChange={(e) => setRegUsername(e.target.value)}
                      placeholder="e.g. citizen_rajesh"
                      className="w-full bg-[#333333] focus:bg-[#454545] text-white px-3.5 py-2.5 rounded text-xs outline-none border-b-2 border-transparent focus:border-[#E50914]"
                    />
                  </div>
                </>
              )}

              {/* 2. FIELD WORKER SIGN UP FORM */}
              {selectedRole === "field_worker" && (
                <>
                  <div>
                    <label className="block text-[11px] text-zinc-400 font-medium mb-1">
                      Officer / Technician Full Name *
                    </label>
                    <input
                      type="text"
                      value={regFullName}
                      onChange={(e) => setRegFullName(e.target.value)}
                      placeholder="e.g. Er. Devendra Singh"
                      className="w-full bg-[#333333] focus:bg-[#454545] text-white px-3.5 py-2.5 rounded text-xs outline-none border-b-2 border-transparent focus:border-[#E50914]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-zinc-400 font-medium mb-1">
                        Mobile Contact (+91) *
                      </label>
                      <input
                        type="tel"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="98112-XXXXX"
                        className="w-full bg-[#333333] focus:bg-[#454545] text-white px-3.5 py-2.5 rounded text-xs outline-none border-b-2 border-transparent focus:border-[#E50914]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 font-medium mb-1">
                        Staff / Badge ID *
                      </label>
                      <input
                        type="text"
                        value={regBadgeId}
                        onChange={(e) => setRegBadgeId(e.target.value)}
                        placeholder="e.g. NJB-FW-402"
                        className="w-full bg-[#333333] focus:bg-[#454545] text-white px-3.5 py-2.5 rounded text-xs outline-none border-b-2 border-transparent focus:border-[#E50914]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-zinc-400 font-medium mb-1">
                        Department
                      </label>
                      <select
                        value={regDepartment}
                        onChange={(e) => setRegDepartment(e.target.value)}
                        className="w-full bg-[#333333] text-white px-3 py-2.5 rounded text-xs outline-none border-b-2 border-transparent focus:border-[#E50914]"
                      >
                        <option value="Noida Jal Board">Noida Jal Board</option>
                        <option value="Public Works Department (PWD)">Public Works Department (PWD)</option>
                        <option value="Power Discom (PVVNL)">Power Discom (PVVNL)</option>
                        <option value="Traffic Police & Fire Services">Traffic Police & Fire Services</option>
                        <option value="Noida Electrical Maintenance">Noida Electrical Maintenance</option>
                        <option value="Municipal Solid Waste & Sanitation">Sanitation & Health</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 font-medium mb-1">
                        Team / Squad Name *
                      </label>
                      <input
                        type="text"
                        value={regTeam}
                        onChange={(e) => setRegTeam(e.target.value)}
                        placeholder="e.g. Rapid Valve Crew Alpha"
                        className="w-full bg-[#333333] focus:bg-[#454545] text-white px-3.5 py-2.5 rounded text-xs outline-none border-b-2 border-transparent focus:border-[#E50914]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-zinc-400 font-medium mb-1">
                      Field Terminal Username *
                    </label>
                    <input
                      type="text"
                      value={regUsername}
                      onChange={(e) => setRegUsername(e.target.value)}
                      placeholder="e.g. field_worker_singh"
                      className="w-full bg-[#333333] focus:bg-[#454545] text-white px-3.5 py-2.5 rounded text-xs outline-none border-b-2 border-transparent focus:border-[#E50914]"
                    />
                  </div>
                </>
              )}

              {/* 3. COMMAND AUTHORITY SIGN UP FORM */}
              {selectedRole === "admin" && (
                <>
                  <div>
                    <label className="block text-[11px] text-zinc-400 font-medium mb-1">
                      Officer Full Name & Title *
                    </label>
                    <input
                      type="text"
                      value={regFullName}
                      onChange={(e) => setRegFullName(e.target.value)}
                      placeholder="e.g. Dy. Comm. V. K. Malhotra"
                      className="w-full bg-[#333333] focus:bg-[#454545] text-white px-3.5 py-2.5 rounded text-xs outline-none border-b-2 border-transparent focus:border-[#E50914]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-zinc-400 font-medium mb-1">
                        Service ID *
                      </label>
                      <input
                        type="text"
                        value={regServiceId}
                        onChange={(e) => setRegServiceId(e.target.value)}
                        placeholder="e.g. ICCC-SEC-99"
                        className="w-full bg-[#333333] focus:bg-[#454545] text-white px-3.5 py-2.5 rounded text-xs outline-none border-b-2 border-transparent focus:border-[#E50914]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 font-medium mb-1">
                        Division
                      </label>
                      <select
                        value={regDivision}
                        onChange={(e) => setRegDivision(e.target.value)}
                        className="w-full bg-[#333333] text-white px-3 py-2.5 rounded text-xs outline-none border-b-2 border-transparent focus:border-[#E50914]"
                      >
                        <option value="Central Surveillance & Video Matrix">Central Surveillance</option>
                        <option value="Drone Reconnaissance Fleet">Drone Recon Fleet</option>
                        <option value="Executive Command & SLA">Executive Command</option>
                        <option value="Emergency Cross-Dispatch">Emergency Dispatch</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-zinc-400 font-medium mb-1">
                      Authority Master Username *
                    </label>
                    <input
                      type="text"
                      value={regUsername}
                      onChange={(e) => setRegUsername(e.target.value)}
                      placeholder="e.g. admin_malhotra"
                      className="w-full bg-[#333333] focus:bg-[#454545] text-white px-3.5 py-2.5 rounded text-xs outline-none border-b-2 border-transparent focus:border-[#E50914]"
                    />
                  </div>
                </>
              )}

              {/* Passcode Fields (Shared Across All 3 Sign-Up Forms) */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-zinc-400 font-medium mb-1">
                    Passcode *
                  </label>
                  <input
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Min 4 chars"
                    className="w-full bg-[#333333] focus:bg-[#454545] text-white px-3.5 py-2.5 rounded text-xs outline-none border-b-2 border-transparent focus:border-[#E50914]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 font-medium mb-1">
                    Confirm *
                  </label>
                  <input
                    type="password"
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder="Re-enter"
                    className="w-full bg-[#333333] focus:bg-[#454545] text-white px-3.5 py-2.5 rounded text-xs outline-none border-b-2 border-transparent focus:border-[#E50914]"
                  />
                </div>
              </div>

              {/* Submit Registration Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-3 bg-[#E50914] hover:bg-[#c11119] active:scale-[0.99] disabled:opacity-50 text-white font-bold py-3 px-4 rounded text-sm transition-all duration-200 shadow-lg hover:shadow-red-600/30 flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Registering Profile...
                  </span>
                ) : (
                  <>
                    <BadgeCheck className="w-4 h-4" />
                    Register {selectedRole === "citizen" ? "Citizen Profile" : selectedRole === "field_worker" ? "Field Terminal" : "Clearance Pass"}
                  </>
                )}
              </button>

            </form>
          )}

          {/* NETFLIX-STYLE TOGGLE: SIGN UP NOW / SIGN IN NOW */}
          <div className="mt-8 pt-6 border-t border-zinc-800 text-sm text-zinc-400">
            {accessMode === "login" ? (
              <p>
                New to Metropolis?{" "}
                <button
                  type="button"
                  onClick={() => { setAccessMode("register"); setError(""); setSuccessMessage(""); }}
                  className="text-white hover:underline font-medium cursor-pointer"
                >
                  Sign up now.
                </button>
              </p>
            ) : (
              <p>
                Already have an authorized ID?{" "}
                <button
                  type="button"
                  onClick={() => { setAccessMode("login"); setError(""); setSuccessMessage(""); }}
                  className="text-white hover:underline font-medium cursor-pointer"
                >
                  Sign in here.
                </button>
              </p>
            )}

            {/* Netflix-style Security Notice */}
            <p className="mt-3 text-[11px] text-zinc-500 leading-relaxed">
              This page is protected by Metropolis Civic Guard and ISO-27001 Public Security Protocols to verify credential provenance.
            </p>
          </div>

        </div>
      </main>

      {/* 4. NETFLIX-STYLE PAGE FOOTER */}
      <footer className="relative z-20 border-t border-zinc-800/80 bg-black/80 backdrop-blur-sm px-6 py-8 md:px-16 md:py-10 text-xs text-zinc-500 font-sans">
        <div className="max-w-6xl mx-auto space-y-6">
          <p className="text-zinc-400">
            Questions? Contact Integrated Command Center Helpline:{" "}
            <span className="text-white font-mono hover:underline cursor-pointer">
              1800-METROPOLIS-NOIDA (0120-2422000)
            </span>
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-[11px]">
            <div className="space-y-2.5">
              <p className="hover:underline cursor-pointer">FAQ</p>
              <p className="hover:underline cursor-pointer">Investor & ULB Relations</p>
              <p className="hover:underline cursor-pointer">Privacy Charter</p>
              <p className="hover:underline cursor-pointer">Bandwidth & Telemetry Test</p>
            </div>
            <div className="space-y-2.5">
              <p className="hover:underline cursor-pointer">Citizen Help Centre</p>
              <p className="hover:underline cursor-pointer">Municipal Crew Recruitment</p>
              <p className="hover:underline cursor-pointer">Cookie Preferences</p>
              <p className="hover:underline cursor-pointer">Statutory Notices</p>
            </div>
            <div className="space-y-2.5">
              <p className="hover:underline cursor-pointer">Account & Biometric Security</p>
              <p className="hover:underline cursor-pointer">Supported Field Devices</p>
              <p className="hover:underline cursor-pointer">Corporate & Authority Info</p>
              <p className="hover:underline cursor-pointer">Only on Metropolis</p>
            </div>
            <div className="space-y-2.5">
              <p className="hover:underline cursor-pointer">Media & Press Room</p>
              <p className="hover:underline cursor-pointer">Terms of Service</p>
              <p className="hover:underline cursor-pointer">Contact City Engineers</p>
              <p className="hover:underline cursor-pointer">Noida Sector 62 Digital Twin</p>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[10px] text-zinc-600 font-mono">
            <p>© 2026 Metropolis Smart City Governance Platform. All Rights Reserved.</p>
            <p>BUILD 9.8.4-REL // NOIDA JAL BOARD • PVVNL • TRAFFIC POLICE • DISASTER WING</p>
          </div>
        </div>
      </footer>

      {/* HELP MODAL */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#181818] border border-white/10 rounded-lg max-w-md w-full p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-[#E50914]" />
                Authorized Demo Credentials
              </h3>
              <button
                onClick={() => setShowHelpModal(false)}
                className="text-zinc-400 hover:text-white text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs text-zinc-300">
              <div className="p-3 bg-black/50 border border-white/5 rounded">
                <p className="font-semibold text-red-400 mb-1">1. Command Authority (Admin)</p>
                <p>Username: <code className="text-white bg-zinc-800 px-1 py-0.5 rounded">admin</code></p>
                <p>Passcode: <code className="text-white bg-zinc-800 px-1 py-0.5 rounded">admin</code></p>
                <p className="text-[10px] text-zinc-400 mt-1">Full access to digital twin, surveillance, and executive dispatch.</p>
              </div>

              <div className="p-3 bg-black/50 border border-white/5 rounded">
                <p className="font-semibold text-amber-400 mb-1">2. Field Crew (Engineer / Unit)</p>
                <p>Username: <code className="text-white bg-zinc-800 px-1 py-0.5 rounded">field1</code></p>
                <p>Passcode: <code className="text-white bg-zinc-800 px-1 py-0.5 rounded">field123</code></p>
                <p className="text-[10px] text-zinc-400 mt-1">Direct access to mobile dispatch orders and proof uploads.</p>
              </div>

              <div className="p-3 bg-black/50 border border-white/5 rounded">
                <p className="font-semibold text-blue-400 mb-1">3. Citizen (Resident)</p>
                <p>Username: <code className="text-white bg-zinc-800 px-1 py-0.5 rounded">citizen1</code></p>
                <p>Passcode: <code className="text-white bg-zinc-800 px-1 py-0.5 rounded">citizen123</code></p>
                <p className="text-[10px] text-zinc-400 mt-1">Direct access to civic complaints, SOS reports, and SLA tracker.</p>
              </div>
            </div>

            <button
              onClick={() => setShowHelpModal(false)}
              className="mt-5 w-full bg-zinc-800 hover:bg-zinc-700 text-white font-semibold py-2 rounded text-xs cursor-pointer transition"
            >
              Close Guide
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
