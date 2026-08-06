import React, { useState } from "react";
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
  Eye 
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

  // Contact States
  const [msgName, setMsgName] = useState("");
  const [msgEmail, setMsgEmail] = useState("");
  const [msgBody, setMsgBody] = useState("");
  const [msgSent, setMsgSent] = useState(false);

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
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Noida Operator License</span>
                <span className="text-emerald-400 font-mono text-[9px] bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded font-bold">CLEARANCE LEVEL 4</span>
              </div>

              {/* ID info */}
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-slate-950 border border-white/15 flex items-center justify-center text-blue-400 shadow-inner">
                  <User className="w-6 h-6" />
                </div>
                <div className="font-mono text-xs">
                  <span className="text-white font-bold text-sm block tracking-wider uppercase">{officer.username}</span>
                  <span className="text-zinc-500 text-[10px] block mt-0.5">{officer.role}</span>
                </div>
              </div>

              <div className="border-t border-white/5 pt-4 space-y-2.5 font-mono text-[11px] text-zinc-400">
                <div className="flex justify-between"><span>SECTOR ZONE:</span><span className="text-white font-bold">SECTOR 62 CORRIDOR</span></div>
                <div className="flex justify-between"><span>LAST LOGIN STAMP:</span><span className="text-white">{officer.lastLogin}</span></div>
                <div className="flex justify-between"><span>BIOMETRIC KEY:</span><span className="text-blue-400 font-bold">ACTIVE_FINGER_SHA256</span></div>
              </div>
            </div>

            <div className="bg-[#0b0c10] border border-white/10 p-3 rounded-xl flex items-center gap-2.5 text-[10px] text-zinc-500 font-mono">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Identity verified against central municipal registry.</span>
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
        </div>
      )}
    </div>
  );
}
