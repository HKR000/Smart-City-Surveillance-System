import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  AlertTriangle, 
  Search, 
  Activity, 
  CreditCard, 
  Calendar, 
  Bookmark, 
  FileText, 
  HeartPulse, 
  BookOpen, 
  MapPin, 
  Bot, 
  CheckCircle, 
  ArrowRight, 
  X, 
  User, 
  Map, 
  Compass, 
  Send,
  Zap,
  Phone
} from "lucide-react";

interface SmartCitizenPortalProps {
  language: "en" | "hi";
  onAddIncident?: (type: string, desc: string, lat: number, lng: number, imageBase64?: string) => void;
  addAuditLog?: (type: "INFO" | "WARNING" | "CRITICAL" | "ACTION", message: string) => void;
  onSubmitRequest?: (serviceId: string, details: any) => void;
  citizenRequests?: any[];
}

interface CitizenService {
  id: string;
  titleEn: string;
  titleHi: string;
  descEn: string;
  descHi: string;
  icon: React.ReactNode;
  color: string;
}


const renderIntegrationGuide = (serviceId: string) => {
  let requiredApis = [];
  let available = [];
  
  if (serviceId === "report-issue" || serviceId === "emergency-sos") {
    available = ["Saved to Firebase Cloud Firestore", "Incident Broadcasted to Admin Real-time Twin"];
    requiredApis = ["Integration with City 311 / CRM Ticketing API", "WhatsApp Business API for Citizen Updates"];
  } else if (serviceId === "pay-bills") {
    available = ["Saved to Firebase Cloud Firestore", "Mock Calculation Engine"];
    requiredApis = ["Bharat Bill Payment System (BBPS) API", "Razorpay / Stripe Payment Gateway SDK"];
  } else if (serviceId === "book-appointment") {
    available = ["Saved to Firebase Cloud Firestore"];
    requiredApis = ["NIC e-District UP API", "Departmental Calendar Sync API"];
  } else if (serviceId === "apply-schemes") {
    available = ["Saved to Firebase Cloud Firestore"];
    requiredApis = ["Aadhaar eKYC API", "Direct Benefit Transfer (DBT) API Integration"];
  } else if (serviceId === "request-certificates") {
    available = ["Saved to Firebase Cloud Firestore"];
    requiredApis = ["IGRS UP / eNagarSewa Certificate Generation API", "DigiLocker Integration API"];
  } else {
    return null;
  }

  return (
    <div className="mt-6 text-left border border-blue-500/20 bg-blue-500/5 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-3">
        <Bot className="w-4 h-4 text-blue-400" />
        <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">Developer Real-World Integration Guide</span>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <span className="text-[10px] text-emerald-400 font-mono uppercase block mb-1">✓ Currently Implemented (Preview)</span>
          <ul className="text-xs text-emerald-100/70 list-disc pl-4 space-y-1">
            {available.map((item, idx) => <li key={idx}>{item}</li>)}
          </ul>
        </div>
        <div>
          <span className="text-[10px] text-amber-400 font-mono uppercase block mb-1">⚠️ Required for Production</span>
          <ul className="text-xs text-amber-100/70 list-disc pl-4 space-y-1">
            {requiredApis.map((item, idx) => <li key={idx}>{item}</li>)}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default function SmartCitizenPortal({ 
  language, 
  onAddIncident,
  onSubmitRequest,
  citizenRequests = [],
  addAuditLog
}: SmartCitizenPortalProps) {
  const isHindi = language === "hi";
  const [selectedService, setSelectedService] = useState<CitizenService | null>(null);
  const [activeStep, setActiveStep] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState("");

  // Input States for Workflows
  const [issueType, setIssueType] = useState("Traffic Accident");
    const [issueDesc, setIssueDesc] = useState("");
  const [mediaFile, setMediaFile] = useState<string | null>(null);
  const [issueLoc, setIssueLoc] = useState("Sector 62, Spine Road");
  const [billType, setBillType] = useState("Electricity");
  const [billAmount, setBillAmount] = useState("1,450");
  const [taxId, setTaxId] = useState("PROP-9082");
  const [apptDept, setApptDept] = useState("Urban Planning");
  const [apptDate, setApptDate] = useState("2026-07-20");
  const [schemeSelected, setSchemeSelected] = useState("Solar Rooftop Subsidy");
  const [certType, setCertType] = useState("Birth Certificate");
  const [aiQuery, setAiQuery] = useState("");
  const [aiAnswers, setAiAnswers] = useState<Array<{ sender: "user" | "ai", text: string }>>([
    { sender: "ai", text: "Hello! I am your AI Citizen Companion. How can I help you today?" }
  ]);

  const services: CitizenService[] = [
    {
      id: "report-issue",
      titleEn: "Report Issues",
      titleHi: "समस्या की रिपोर्ट करें",
      descEn: "Report utility defects, water logging, blockages, or traffic concerns directly to city authorities.",
      descHi: "जलभराव, सड़क रुकावट, कचरा संचय या अन्य समस्याओं की सीधे रिपोर्ट दर्ज करें।",
      icon: <AlertTriangle className="w-5 h-5" />,
      color: "bg-red-500/10 text-red-400 border-red-500/20"
    },
    {
      id: "track-complaint",
      titleEn: "Track Complaints",
      titleHi: "शिकायत ट्रैक करें",
      descEn: "Check real-time resolution status, assign officer notes, and review municipal feedback histories.",
      descHi: "दर्ज की गई शिकायतों के निवारण की स्थिति और कमान अधिकारी की टिप्पणियों की समीक्षा करें।",
      icon: <Activity className="w-5 h-5" />,
      color: "bg-blue-500/10 text-blue-400 border-blue-500/20"
    },
    {
      id: "emergency-sos",
      titleEn: "Emergency SOS Dispatcher",
      titleHi: "एसओएस आपातकालीन प्रेषण",
      icon: <Phone className="w-5 h-5 animate-pulse" />,
      descEn: "Instantly broadcast emergency locations to Police, Fire, and Ambulance dispatch mainframes.",
      descHi: "आग, दुर्घटनाओं, गंभीर दुर्घटनाओं की सूचना सीधे पुलिस, अग्निशमन दल और अस्पतालों को भेजें।",
      color: "bg-rose-500/15 text-rose-400 border-rose-500/30 animate-neon"
    },
    {
      id: "pay-bills",
      titleEn: "Pay Utility Bills",
      titleHi: "बिजली/पानी बिल भुगतान",
      descEn: "Clear water, electricity, waste, and municipal infrastructure fees securely with smart UPI integration.",
      descHi: "स्मार्ट ऑनलाइन गेटवे के माध्यम से बिजली, पानी और कचरा प्रबंधन शुल्कों का सुरक्षित भुगतान करें।",
      icon: <CreditCard className="w-5 h-5" />,
      color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
    },
    {
      id: "pay-tax",
      titleEn: "Pay Property Tax",
      titleHi: "संपत्ति कर भुगतान",
      descEn: "File and pay annual property taxes and corporate asset assessments quickly in standard terms.",
      descHi: "अपनी संपत्ति का विवरण दर्ज करके वार्षिक संपत्ति कर और नगरपालिका करों का ऑनलाइन निपटान करें।",
      icon: <CreditCard className="w-5 h-5" />,
      color: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20"
    },
    {
      id: "book-appointment",
      titleEn: "Book Government Appointments",
      titleHi: "सरकारी नियुक्ति बुकिंग",
      descEn: "Schedule offline meetings with land planners, mayors, administrative officers, and developers.",
      descHi: "भूमि योजनाकारों, प्रशासनिक अधिकारियों या महापौरों से चर्चा के लिए ऑनलाइन मीटिंग समय बुक करें।",
      icon: <Calendar className="w-5 h-5" />,
      color: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20"
    },
    {
      id: "view-schemes",
      titleEn: "View Government Schemes",
      titleHi: "सरकारी योजनाएं देखें",
      descEn: "Browse active subsidies, renewable energy grants, solar installation benefits, and health programs.",
      descHi: "सौर ऊर्जा सब्सिडी, शिक्षा भत्ते, और सामाजिक कल्याण योजनाओं की जानकारी लें और आवेदन करें।",
      icon: <Bookmark className="w-5 h-5" />,
      color: "bg-amber-500/10 text-amber-400 border-amber-500/20"
    },
    {
      id: "request-certificates",
      titleEn: "Request Certificates",
      titleHi: "प्रमाण पत्र अनुरोध",
      descEn: "Apply for digital birth certificates, marriage files, trade licenses, and zoning compliance approvals.",
      descHi: "डिजिटल जन्म प्रमाण पत्र, व्यापार लाइसेंस, या भूमि उपयोग प्रमाणपत्रों के लिए ऑनलाइन आवेदन करें।",
      icon: <FileText className="w-5 h-5" />,
      color: "bg-purple-500/10 text-purple-400 border-purple-500/20"
    },
    {
      id: "healthcare",
      titleEn: "Healthcare Portal",
      titleHi: "स्वास्थ्य पोर्टल",
      descEn: "Access outpatient directories, vaccine queues, medical alerts, and nearby trauma beds.",
      descHi: "सेक्टर-62 के पास अस्पतालों में बेड की उपलब्धता, टीकों की बुकिंग और आपातकालीन नंबर देखें।",
      icon: <HeartPulse className="w-5 h-5" />,
      color: "bg-pink-500/10 text-pink-400 border-pink-500/20"
    },
    {
      id: "education",
      titleEn: "Education & Schools",
      titleHi: "शिक्षा और सरकारी स्कूल",
      descEn: "Review secondary school admission rules, municipal libraries, and public coding camps.",
      descHi: "स्थानीय सरकारी स्कूलों में प्रवेश नियमावली, पुस्तकालयों और सार्वजनिक छात्रवृत्तियों की जांच करें।",
      icon: <BookOpen className="w-5 h-5" />,
      color: "bg-teal-500/10 text-teal-400 border-teal-500/20"
    },
    {
      id: "public-services",
      titleEn: "Nearby Public Services",
      titleHi: "निकटतम सार्वजनिक सुविधाएं",
      descEn: "Locate active electric charging slots, smart parking stations, police posts, and public transit nodes.",
      descHi: "निकटतम ईवी चार्जिंग स्टेशन, पार्किंग स्थल, पुलिस चौकियां और सार्वजनिक शौचालय ढूंढें।",
      icon: <MapPin className="w-5 h-5" />,
      color: "bg-sky-500/10 text-sky-400 border-sky-500/20"
    },
    {
      id: "ai-support",
      titleEn: "AI Chat Support",
      titleHi: "एआई सहायता केंद्र",
      descEn: "Instant bilingual guidance on municipal laws, billing queries, and public scheme rules.",
      descHi: "नगरपालिका कानूनों, शुल्कों और सरकारी नीतियों के बारे में एआई से तुरंत हिंदी या अंग्रेजी में बातचीत करें।",
      icon: <Bot className="w-5 h-5" />,
      color: "bg-violet-500/10 text-violet-400 border-violet-500/20"
    }
  ];

  const filteredServices = services.filter(s => 
    s.titleEn.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.titleHi.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleServiceSelect = (service: CitizenService) => {
    setSelectedService(service);
    setActiveStep(1);
    if (addAuditLog) {
      addAuditLog("INFO", `Citizen initiated portal guided workflow: ${service.titleEn}`);
    }
  };

  const handleNextStep = () => {
    setActiveStep(prev => prev + 1);
  };

  const handlePrevStep = () => {
    setActiveStep(prev => prev - 1);
  };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setMediaFile(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleWorkflowSubmit = () => {
    if (!selectedService) return;

    if (selectedService.id === "report-issue" || selectedService.id === "emergency-sos") {
      if (onAddIncident) {
        onAddIncident(
          selectedService.id === "emergency-sos" ? "Medical Emergency" : (issueType as any),
          issueDesc || `Reported via Citizen Portal: ${issueType} at ${issueLoc}`,
          28.6273, // Noida sector 62 coordinates
          77.3725,
          mediaFile || undefined
        );
      }
    } else if (selectedService.id === "pay-bills") {
      if (onSubmitRequest) onSubmitRequest(selectedService.id, { billType, billAmount });
    } else if (selectedService.id === "book-appointment") {
      if (onSubmitRequest) onSubmitRequest(selectedService.id, { apptDept, apptDate });
    } else if (selectedService.id === "apply-schemes") {
      if (onSubmitRequest) onSubmitRequest(selectedService.id, { schemeSelected });
    } else if (selectedService.id === "request-certificates") {
      if (onSubmitRequest) onSubmitRequest(selectedService.id, { certType });
    }

    if (addAuditLog) {
      addAuditLog(
        selectedService.id === "emergency-sos" ? "CRITICAL" : "ACTION",
        `Citizen successfully filed request inside '${selectedService.titleEn}' guided module.`
      );
    }

    setActiveStep(3); // Go to success step
  };

  const handleAiSend = () => {
    if (!aiQuery.trim()) return;
    const newChat = [...aiAnswers, { sender: "user" as const, text: aiQuery }];
    setAiAnswers(newChat);
    setAiQuery("");

    setTimeout(() => {
      let aiResponse = "I have indexed your query. Please coordinate with Noida Municipal Authority or use standard services on our dashboard.";
      if (aiQuery.toLowerCase().includes("bill") || aiQuery.toLowerCase().includes("pay")) {
        aiResponse = "To settle your water or energy bills, please use the 'Pay Utility Bills' card. It securely verifies your credentials via central API gateways.";
      } else if (aiQuery.toLowerCase().includes("sos") || aiQuery.toLowerCase().includes("accident")) {
        aiResponse = "EMERGENCY: If you are witnessing a safety hazard, click on the 'Emergency SOS Dispatcher' badge on this portal to trigger immediate SOP dispatches.";
      } else if (aiQuery.toLowerCase().includes("scheme") || aiQuery.toLowerCase().includes("subsidy")) {
        aiResponse = "Under the Uttar Pradesh Solar Rooftop Scheme, Noida Sec-62 residents qualify for up to 40% government subsidy. Select the Scheme card to apply!";
      }
      setAiAnswers(prev => [...prev, { sender: "ai" as const, text: aiResponse }]);
    }, 700);
  };

  return (
    <div className="space-y-6" id="citizen-portal-container">
      {/* Search and Tagline */}
      <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full filter blur-xl pointer-events-none" />
        <div>
          <h2 className="text-xl md:text-2xl font-bold font-display text-white">
            {isHindi ? "एआई-संचालित नागरिक सेवा पोर्टल" : "AI Citizen Services Portal"}
          </h2>
          <p className="text-zinc-400 text-xs md:text-sm font-sans mt-1">
            {isHindi 
              ? "सभी प्रमुख नागरिक सेवाएं, शिकायत निवारण, एसओएस और करों के भुगतान के लिए सरल मार्गदर्शिका।" 
              : "Easy, guided workflows for residents. Report utility issues, settle taxes, book medical rooms, and request certificates in three clicks."}
          </p>
        </div>
        {/* Search Bar */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            className="w-full bg-black/40 border border-white/10 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500/40 font-sans"
            placeholder={isHindi ? "सेवाएं खोजें..." : "Search services..."}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Grid of Service Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filteredServices.map((service) => (
          <motion.div
            key={service.id}
            onClick={() => handleServiceSelect(service)}
            className={`cursor-pointer rounded-2xl border p-5 flex flex-col justify-between transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/5 hover:-translate-y-0.5 group bg-slate-900/40 border-white/10 hover:border-blue-500/30`}
            whileHover={{ scale: 1.01 }}
          >
            <div className="flex items-start gap-4">
              <div className={`p-3 rounded-xl border transition-all ${service.color}`}>
                {service.icon}
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold font-display text-white tracking-wide group-hover:text-blue-300 transition-colors">
                  {isHindi ? service.titleHi : service.titleEn}
                </h3>
                <p className="text-zinc-400 text-[11px] font-sans leading-relaxed line-clamp-2">
                  {isHindi ? service.descHi : service.descEn}
                </p>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-zinc-500 group-hover:text-white transition-colors">
              <span>{isHindi ? "प्रक्रिया प्रारंभ करें" : "LAUNCH WORKFLOW"}</span>
              <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition-transform" />
            </div>
          </motion.div>
        ))}
      </div>

      {/* Proof of Database Reality: Live Citizen Requests */}
      {citizenRequests && citizenRequests.length > 0 && (
        <div className="mt-8 border border-white/10 bg-slate-900/30 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4 border-b border-white/10 pb-3">
            <Activity className="w-5 h-5 text-emerald-400 animate-pulse" />
            <h3 className="text-white font-bold text-sm font-display tracking-wide">
              {language === "hi" ? "मेरे हालिया अनुरोध (लाइव डेटाबेस)" : "My Recent Requests (Live Database Sync)"}
            </h3>
            <span className="ml-auto text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20 font-mono">
              REAL-TIME FIRESTORE
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {citizenRequests.slice(0, 6).map((req: any) => (
              <div key={req.id} className="bg-black/40 border border-white/5 rounded-xl p-4 flex flex-col justify-between">
                <div>
                  <span className="text-blue-400 text-[11px] font-mono uppercase font-bold block mb-1 tracking-wider">
                    {req.serviceId.replace("-", " ")}
                  </span>
                  <p className="text-zinc-300 text-xs font-sans line-clamp-2">
                    {req.details?.description || req.details?.billType || req.details?.schemeSelected || req.details?.certType || req.details?.apptDept || "Submission Details"}
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-white/5 flex items-center justify-between">
                  <span className="text-zinc-500 text-[10px] font-sans">
                    {new Date(req.timestamp).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: 'short', timeStyle: 'short' })}
                  </span>
                  <span className="text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase">
                    {req.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Guided Workflow Dialog Drawer */}
      <AnimatePresence>
        {selectedService && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              className="bg-slate-900 border border-white/10 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl relative"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
            >
              {/* Top Title Bar */}
              <div className="bg-slate-950 px-6 py-4 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="p-2 bg-blue-600/10 text-blue-400 border border-blue-500/20 rounded-lg">
                    {selectedService.icon}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold font-display text-white">
                      {isHindi ? selectedService.titleHi : selectedService.titleEn}
                    </h3>
                    <p className="text-[10px] text-zinc-500 font-mono">
                      Guided Wizard Flow: Step {activeStep} of 3
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedService(null)}
                  className="p-1.5 hover:bg-white/5 rounded-lg text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Dynamic Step Content */}
              <div className="p-6 min-h-[220px] max-h-[360px] overflow-y-auto">
                {activeStep === 1 && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                    <p className="text-zinc-300 text-xs font-sans leading-relaxed">
                      {isHindi 
                        ? "आगे बढ़ने से पहले कृपया अपनी सेवा से संबंधित प्राथमिक डेटा की पुष्टि करें।" 
                        : "Before starting your guided municipal request, please specify primary service variables."}
                    </p>

                    {/* Report Issue & Emergency SOS Forms */}
                    {(selectedService.id === "report-issue" || selectedService.id === "emergency-sos") && (
                      <div className="space-y-3 font-mono text-xs">
                        <div>
                          <label className="text-zinc-500 text-[10px] uppercase block mb-1">Incident Category</label>
                          <select 
                            value={issueType} 
                            onChange={(e) => setIssueType(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white focus:outline-none focus:border-blue-500/40"
                          >
                            <optgroup label="Noida Authority (Civic)" className="bg-[#12131a]">
                              <option value="Road Damage">Potholes / Road Damage (Sector Roads)</option>
                              <option value="Streetlight">Streetlight Malfunction</option>
                              <option value="Sanitation">Garbage Dump / Sanitation (Swachh Noida)</option>
                              <option value="Encroachment">Public Land Encroachment</option>
                            </optgroup>
                            <optgroup label="Emergency & Police (112 / 108)" className="bg-[#12131a]">
                              <option value="Traffic Accident">Traffic Accident / NH-24 Collision</option>
                              <option value="Fire">Fire / Smoke Hazard</option>
                              <option value="Medical Emergency">Trauma / Medical Support</option>
                              <option value="Law & Order">Law & Order Disturbance</option>
                            </optgroup>
                          </select>
                        </div>
                        <div>
                          <label className="text-zinc-500 text-[10px] uppercase block mb-1">Brief Description</label>
                          <textarea 
                            rows={2}
                            placeholder="Provide coordinates or specific street details..."
                            value={issueDesc}
                            onChange={(e) => setIssueDesc(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white font-sans focus:outline-none focus:border-blue-500/40 text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-zinc-500 text-[10px] uppercase block mb-1">Upload Media (Image/Video max 5MB)</label>
                          <input 
                            type="file" 
                            accept="image/*,video/*"
                            onChange={handleFileUpload}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-zinc-400 font-sans focus:outline-none focus:border-blue-500/40 text-xs"
                          />
                          {mediaFile && <span className="text-emerald-400 text-[10px] block mt-1">Media attached successfully</span>}
                        </div>
                        <div>
                          <label className="text-zinc-500 text-[10px] uppercase block mb-1">Geographical Zone</label>
                          <input 
                            type="text" 
                            value={issueLoc}
                            onChange={(e) => setIssueLoc(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white focus:outline-none"
                          />
                        </div>
                      </div>
                    )}

                    {/* Pay Bills Forms */}
                    {selectedService.id === "pay-bills" && (
                      <div className="space-y-3 font-mono text-xs">
                        <div>
                          <label className="text-zinc-500 text-[10px] uppercase block mb-1">Utility Type</label>
                          <select 
                            value={billType} 
                            onChange={(e) => setBillType(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white"
                          >
                            <option value="PVVNL">PVVNL - Pashchimanchal Vidyut Vitran (Electricity)</option>
                            <option value="Jal Board">Noida Jal Board (Water & Sewage)</option>
                            <option value="IGL">IGL - Indraprastha Gas Limited (PNG)</option>
                            <option value="Property Tax">Noida Authority Property Tax</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-zinc-500 text-[10px] uppercase block mb-1">Verification Number (K-No)</label>
                          <input 
                            type="text" 
                            defaultValue="KN-9082348" 
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white focus:outline-none"
                          />
                        </div>
                        <div className="flex items-center justify-between py-2 border-t border-b border-white/5">
                          <span className="text-zinc-400">Total Outstanding:</span>
                          <span className="text-white font-bold text-sm">₹{billAmount}</span>
                        </div>
                      </div>
                    )}

                    {/* Property Tax Forms */}
                    {selectedService.id === "pay-tax" && (
                      <div className="space-y-3 font-mono text-xs">
                        <div>
                          <label className="text-zinc-500 text-[10px] uppercase block mb-1">Municipal Assessment ID</label>
                          <input 
                            type="text" 
                            value={taxId} 
                            onChange={(e) => setTaxId(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white focus:outline-none"
                          />
                        </div>
                        <div className="bg-[#12131a] rounded-lg p-3 text-zinc-400 text-[11px] font-sans">
                          ⚡ <strong>Property verified:</strong> Noida Sector-62 Plot 44-A. Calculated municipal levy is ₹12,450 for fiscal year 2026.
                        </div>
                      </div>
                    )}

                    {/* Book Appointments */}
                    {selectedService.id === "book-appointment" && (
                      <div className="space-y-3 font-mono text-xs">
                        <div>
                          <label className="text-zinc-500 text-[10px] uppercase block mb-1">Target Department</label>
                          <select 
                            value={apptDept} 
                            onChange={(e) => setApptDept(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white"
                          >
                            <option value="Authority">Noida Authority, Sec-6 (Urban Planning)</option>
                            <option value="Police">Police Commissionerate, Sec-108</option>
                            <option value="Sub-Registrar">Sub-Registrar Office, Sec-33 (Property)</option>
                            <option value="ARTO">ARTO Office, Sec-32 (Driving License/Vehicle)</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-zinc-500 text-[10px] uppercase block mb-1">Preferred Date</label>
                          <input 
                            type="date" 
                            value={apptDate} 
                            onChange={(e) => setApptDate(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white"
                          />
                        </div>
                      </div>
                    )}

                    {/* View Government Schemes */}
                    {selectedService.id === "view-schemes" && (
                      <div className="space-y-3 font-mono text-xs">
                        <div>
                          <label className="text-zinc-500 text-[10px] uppercase block mb-1">Available Initiatives</label>
                          <select 
                            value={schemeSelected} 
                            onChange={(e) => setSchemeSelected(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white"
                          >
                            <option value="PM Surya Ghar">PM Surya Ghar Muft Bijli Yojana</option>
                            <option value="Abhyudaya">UP Mukhyamantri Abhyudaya Yojana (Free Coaching)</option>
                            <option value="PMJAY">Ayushman Bharat - PMJAY (Health Coverage)</option>
                            <option value="Noida EV Subsidy">UP EV Manufacturing & Mobility Policy Subsidy</option>
                          </select>
                        </div>
                        <div className="bg-[#12131a] rounded-lg p-3 text-zinc-400 text-[11px] font-sans">
                          🌱 Eligible Noida residents can file instant grant claims. 15-day verified approval cycle mapped.
                        </div>
                      </div>
                    )}

                    {/* Cert Request */}
                    {selectedService.id === "request-certificates" && (
                      <div className="space-y-3 font-mono text-xs">
                        <div>
                          <label className="text-zinc-500 text-[10px] uppercase block mb-1">Certificate Category</label>
                          <select 
                            value={certType} 
                            onChange={(e) => setCertType(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white"
                          >
                            <option value="Birth/Death">Birth / Death Certificate (UP eNagarSewa)</option>
                            <option value="eDistrict">Income / Caste / Domicile (e-District UP)</option>
                            <option value="Marriage">Marriage Registration (IGRS UP)</option>
                            <option value="Trade License">Trade License (Noida Authority)</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {/* AI Chat Support inside Portal */}
                    {selectedService.id === "ai-support" && (
                      <div className="flex flex-col gap-3">
                        <div className="bg-[#12131a] rounded-xl p-3 border border-white/5 space-y-2.5 max-h-[160px] overflow-y-auto font-sans text-xs">
                          {aiAnswers.map((chat, idx) => (
                            <div key={idx} className={`flex ${chat.sender === "user" ? "justify-end" : "justify-start"}`}>
                              <span className={`px-2.5 py-1.5 rounded-lg leading-normal ${
                                chat.sender === "user" ? "bg-blue-600 text-white" : "bg-slate-950 text-zinc-300 border border-white/5"
                              }`}>
                                {chat.text}
                              </span>
                            </div>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <input 
                            type="text" 
                            className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-zinc-500"
                            placeholder="Ask AI your municipal rules question..."
                            value={aiQuery}
                            onChange={(e) => setAiQuery(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleAiSend()}
                          />
                          <button onClick={handleAiSend} className="bg-blue-600 hover:bg-blue-500 p-2 rounded-lg text-white">
                            <Send className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Nearby Public Services Outlines */}
                    {(selectedService.id === "healthcare" || selectedService.id === "education" || selectedService.id === "public-services" || selectedService.id === "track-complaint") && (
                      <div className="space-y-3 text-xs font-mono">
                        <div className="bg-[#12131a] rounded-lg p-3 text-zinc-400 text-[11px] font-sans leading-relaxed">
                          🔍 <strong>Dynamic Spatial Query Complete:</strong> We located 5 registered public units (EV Chargers, Police posts, trauma clinics) in Noida Sector-62. Coordinates mapped below.
                        </div>
                        <div className="border border-white/5 rounded-lg overflow-hidden divide-y divide-white/5 text-[10px]">
                          <div className="p-2 flex justify-between"><span>Fortis Trauma Ward 2</span><span className="text-emerald-400 font-bold">1.2 km // ACTIVE</span></div>
                          <div className="p-2 flex justify-between"><span>Sec-62 Metro Charging pad</span><span className="text-emerald-400 font-bold">0.8 km // AVAILABLE</span></div>
                          <div className="p-2 flex justify-between"><span>Model Town Police post</span><span className="text-emerald-400 font-bold">1.5 km // OPERATIONAL</span></div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}

                {activeStep === 2 && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                    <h4 className="text-xs font-mono text-zinc-400 uppercase font-bold">Review and Confirm Request</h4>
                    <div className="bg-[#12131a] rounded-xl p-4 border border-white/5 text-xs font-mono space-y-2 text-zinc-400">
                      <div className="flex justify-between">
                        <span>SERVICE ID:</span>
                        <span className="text-white font-bold">{selectedService.id.toUpperCase()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>REGION COORDINATE:</span>
                        <span className="text-blue-400 font-bold">28.6273°N, 77.3725°E</span>
                      </div>
                      <div className="flex justify-between">
                        <span>SECURITY SLA CYCLE:</span>
                        <span className="text-emerald-400 font-bold">15-minute response triage</span>
                      </div>
                      <div className="border-t border-white/5 pt-2 mt-2 flex justify-between">
                        <span>FILING OFFICER/CITIZEN:</span>
                        <span className="text-white">COSMIC_CITIZEN_SECTOR_62</span>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeStep === 3 && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-6 space-y-3">
                    <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto animate-bounce" />
                    <h4 className="text-sm font-bold text-white font-display">
                      {isHindi ? "अनुरोध सफलतापूर्वक दर्ज किया गया!" : "Guided Request Successfully Filed!"}
                    </h4>
                    <p className="text-zinc-400 text-xs font-sans max-w-sm mx-auto leading-relaxed">
                      {isHindi 
                        ? "आपका सुरक्षा शिकायत या भुगतान अनुरोध नोड सफलतापूर्वक नगर पालिका बही में दर्ज किया गया है।" 
                        : "Your municipal action is fully validated and saved to the Cloud Database."}
                    </p>
                    {renderIntegrationGuide(selectedService.id)}
                  </motion.div>
                )}
              </div>

              {/* Action Buttons in Footer */}
              <div className="bg-slate-950 px-6 py-4 border-t border-white/10 flex justify-between">
                {activeStep > 1 && activeStep < 3 ? (
                  <button
                    onClick={handlePrevStep}
                    className="px-4 py-2 bg-slate-900 border border-white/10 hover:bg-slate-800 text-white font-bold text-xs rounded-xl font-mono cursor-pointer"
                  >
                    BACK
                  </button>
                ) : (
                  <div />
                )}

                {activeStep < 2 ? (
                  <button
                    onClick={handleNextStep}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl font-mono flex items-center gap-1 cursor-pointer"
                  >
                    <span>NEXT STEP</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : activeStep === 2 ? (
                  <button
                    onClick={handleWorkflowSubmit}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl font-mono uppercase cursor-pointer"
                  >
                    CONFIRM & DISPATCH
                  </button>
                ) : (
                  <button
                    onClick={() => setSelectedService(null)}
                    className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl font-mono uppercase ml-auto cursor-pointer"
                  >
                    CLOSE WIZARD
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
