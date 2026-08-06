import React, { useState, useEffect } from "react";
import { Shield, Lock, User, LogIn, Key, Terminal, Eye, EyeOff, AlertTriangle, Cpu, CheckCircle } from "lucide-react";

interface LoginProps {
  onLoginSuccess: (user: { username: string; role: string }) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("admin");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [systemLogs, setSystemLogs] = useState<string[]>([]);
  const [accessMode, setAccessMode] = useState<"login" | "register">("login");

  // Registration states
  const [regUser, setRegUser] = useState("");
  const [regPass, setRegPass] = useState("");
  const [regConfirm, setRegConfirm] = useState("");

  useEffect(() => {
    // Generate fancy cyber-security surveillance bootup logs
    const logs = [
      "Initializing Surveillance Guard protocol v9.8.1...",
      "Connecting to Metropolis core mainframe...",
      "GIS spatial indexes: Verified [ACTIVE]",
      "AI CCTV drone feed encryption keys: Synced",
      "YOLOv11 neural network weight models: Loaded",
      "Ready for biometric / credential authentication..."
    ];
    let currentIdx = 0;
    const interval = setInterval(() => {
      if (currentIdx < logs.length) {
        setSystemLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${logs[currentIdx]}`]);
        currentIdx++;
      } else {
        clearInterval(interval);
      }
    }, 450);
    return () => clearInterval(interval);
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError("Please fill out all credentials.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    // Simulate mainframe decryption verification
    setTimeout(() => {
      // Check in localStorage for registered accounts
      const accounts = JSON.parse(localStorage.getItem("surveillance_accounts") || "{}");
      
      // Default fallback
      if (username === "admin" && password === "admin") {
        setIsSubmitting(false);
        onLoginSuccess({ username: "Admin Officer", role: "Superintendent" });
        return;
      }

      if (accounts[username] && accounts[username] === password) {
        setIsSubmitting(false);
        onLoginSuccess({ username: username, role: "Surveillance Operator" });
      } else {
        setIsSubmitting(false);
        setError("AUTHENTICATION FAILED: Invalid security officer ID or passcode clearance.");
      }
    }, 1200);
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regUser.trim() || !regPass.trim() || !regConfirm.trim()) {
      setError("All registration fields are required.");
      return;
    }
    if (regPass !== regConfirm) {
      setError("Passcodes do not match.");
      return;
    }
    if (regUser.toLowerCase() === "admin") {
      setError("Username 'admin' is reserved by system.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    setTimeout(() => {
      const accounts = JSON.parse(localStorage.getItem("surveillance_accounts") || "{}");
      if (accounts[regUser]) {
        setError("An operator account with this clearance ID already exists.");
        setIsSubmitting(false);
        return;
      }

      accounts[regUser] = regPass;
      localStorage.setItem("surveillance_accounts", JSON.stringify(accounts));
      setIsSubmitting(false);
      
      // Notify & switch
      alert(`Access clearance registered successfully for Operator ID: ${regUser}`);
      setUsername(regUser);
      setPassword(regPass);
      setAccessMode("login");
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-[#030303] flex flex-col justify-center items-center p-4 md:p-6 font-sans relative overflow-hidden">
      {/* Background Cyber-grid overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#111_1px,transparent_1px),linear-gradient(to_bottom,#111_1px,transparent_1px)] bg-[size:30px_30px] opacity-35 pointer-events-none"></div>
      
      {/* Radial sweep light */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-red-950/10 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Security Level Indicator Ribbon */}
      <div className="absolute top-0 inset-x-0 bg-red-600/10 border-b border-red-500/30 text-red-400 text-[10px] font-mono tracking-[0.25em] text-center py-1 uppercase font-bold flex items-center justify-center gap-2">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
        </span>
        WARNING: CLASSIFIED SURVEILLANCE GATEWAY // UNAUTHORIZED ENTRY WILL BE LOGGED
      </div>

      <div className="w-full max-w-lg bg-[#0a0a0a]/90 backdrop-blur-xl border border-red-500/20 rounded-2xl p-6 md:p-8 shadow-2xl relative z-10 my-8">
        
        {/* Glowing visual indicators */}
        <div className="absolute top-0 right-8 -translate-y-1/2 bg-red-600 text-white font-mono text-[9px] px-2 py-0.5 rounded uppercase tracking-wider font-extrabold border border-red-500/50">
          SECURE LOG
        </div>

        {/* Header Title Area */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center bg-red-500/10 text-red-500 p-3 rounded-2xl border border-red-500/20 shadow-md mb-3.5">
            <Shield className="w-8 h-8" />
          </div>
          <h2 className="font-display font-extrabold text-2xl tracking-wider text-white uppercase flex items-center justify-center gap-2">
            METROPOLIS TWIN <span className="text-red-500 font-mono text-xs font-semibold px-2 py-0.5 bg-red-500/10 border border-red-500/20 rounded">HQ-1</span>
          </h2>
          <p className="text-[10px] text-zinc-500 font-mono tracking-widest uppercase mt-1">
            Surveillance Command & Threat-Detection Center
          </p>
        </div>

        {/* Tab Selector */}
        <div className="flex border-b border-zinc-800 mb-6">
          <button
            onClick={() => { setAccessMode("login"); setError(""); }}
            className={`flex-1 pb-3 text-xs font-mono font-bold tracking-wider uppercase transition-colors relative ${
              accessMode === "login" ? "text-red-400" : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            Access Terminal
            {accessMode === "login" && (
              <span className="absolute bottom-0 inset-x-0 h-0.5 bg-red-500"></span>
            )}
          </button>
          <button
            onClick={() => { setAccessMode("register"); setError(""); }}
            className={`flex-1 pb-3 text-xs font-mono font-bold tracking-wider uppercase transition-colors relative ${
              accessMode === "register" ? "text-red-400" : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            Register Clearance
            {accessMode === "register" && (
              <span className="absolute bottom-0 inset-x-0 h-0.5 bg-red-500"></span>
            )}
          </button>
        </div>

        {error && (
          <div className="mb-5 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-mono p-3 rounded-lg flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex flex-col gap-0.5">
              <span className="font-extrabold uppercase text-[10px]">Security Exception Logged</span>
              <span>{error}</span>
            </div>
          </div>
        )}

        {accessMode === "login" ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-[10px] font-mono text-zinc-400 tracking-wider uppercase mb-1.5 font-bold">
                Officer Security Code / ID
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500">
                  <User className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-zinc-950/60 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 focus:border-red-500 text-white font-mono text-sm pl-9 pr-4 py-2.5 rounded-xl transition duration-150 outline-none placeholder:text-zinc-600"
                  placeholder="e.g. admin or custom ID"
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono text-zinc-400 tracking-wider uppercase mb-1.5 font-bold">
                Biometric Encryption Passcode
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-zinc-950/60 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 focus:border-red-500 text-white font-mono text-sm pl-9 pr-10 py-2.5 rounded-xl transition duration-150 outline-none placeholder:text-zinc-600"
                  placeholder="Passcode / Password"
                  disabled={isSubmitting}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-500 hover:text-zinc-300 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-red-600 hover:bg-red-500 active:bg-red-700 disabled:opacity-50 text-white font-display font-semibold text-sm tracking-wider uppercase py-3 rounded-xl transition duration-150 flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-red-600/10 border border-red-500/20"
              >
                {isSubmitting ? (
                  <>
                    <Cpu className="w-4 h-4 animate-spin" />
                    Decryption in Progress...
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    Request Surveillance Clearance
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-[10px] font-mono text-zinc-400 tracking-wider uppercase mb-1.5 font-bold">
                Assign Security ID
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500">
                  <User className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  value={regUser}
                  onChange={(e) => setRegUser(e.target.value)}
                  className="w-full bg-zinc-950/60 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 focus:border-red-500 text-white font-mono text-sm pl-9 pr-4 py-2.5 rounded-xl transition duration-150 outline-none placeholder:text-zinc-600"
                  placeholder="Choose an Operator ID"
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono text-zinc-400 tracking-wider uppercase mb-1.5 font-bold">
                Clearance Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500">
                  <Key className="w-4 h-4" />
                </span>
                <input
                  type="password"
                  value={regPass}
                  onChange={(e) => setRegPass(e.target.value)}
                  className="w-full bg-zinc-950/60 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 focus:border-red-500 text-white font-mono text-sm pl-9 pr-4 py-2.5 rounded-xl transition duration-150 outline-none placeholder:text-zinc-600"
                  placeholder="Surveillance Master Key"
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono text-zinc-400 tracking-wider uppercase mb-1.5 font-bold">
                Confirm Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500">
                  <CheckCircle className="w-4 h-4" />
                </span>
                <input
                  type="password"
                  value={regConfirm}
                  onChange={(e) => setRegConfirm(e.target.value)}
                  className="w-full bg-zinc-950/60 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 focus:border-red-500 text-white font-mono text-sm pl-9 pr-4 py-2.5 rounded-xl transition duration-150 outline-none placeholder:text-zinc-600"
                  placeholder="Re-enter passcode"
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-900 disabled:opacity-50 text-white font-display font-semibold text-sm tracking-wider uppercase py-3 rounded-xl transition duration-150 flex items-center justify-center gap-2 cursor-pointer border border-zinc-700"
              >
                {isSubmitting ? (
                  <>
                    <Cpu className="w-4 h-4 animate-spin" />
                    Registering Access Credentials...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Configure Access Credentials
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Simulated Surveillance Console Logs */}
        <div className="mt-6 border border-zinc-800 rounded-xl bg-black p-3.5">
          <div className="flex items-center gap-2 text-red-500 font-mono text-[9px] uppercase tracking-wider font-extrabold mb-2 border-b border-zinc-800 pb-1.5">
            <Terminal className="w-3.5 h-3.5" /> SECURE CONSOLE STACK
          </div>
          <div className="h-28 overflow-y-auto space-y-1.5 scrollbar-thin text-zinc-500 font-mono text-[9px] leading-relaxed">
            {systemLogs.map((log, index) => (
              <div key={index} className="truncate">
                <span className="text-red-500/50 mr-1">&gt;</span>
                {log}
              </div>
            ))}
          </div>
        </div>

        {/* Demo Account Indicator */}
        <div className="mt-5 text-center text-[10px] font-mono text-zinc-500 bg-zinc-950/40 p-2 rounded border border-zinc-900">
          🔑 Pre-authorized access key: <span className="text-zinc-300 font-bold">admin</span> / passcode: <span className="text-zinc-300 font-bold">admin</span>
        </div>
      </div>

      <footer className="text-center font-mono text-[9px] text-zinc-600 relative z-10 max-w-md px-4 mt-4 leading-normal uppercase">
        Metropolis Twin HQ-1 // State Surveillance & Noida Security Control Hub // All telemetry & accesses recorded.
      </footer>
    </div>
  );
}
