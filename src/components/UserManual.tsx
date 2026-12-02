import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  BookOpen, 
  Search, 
  Layers, 
  Cpu, 
  Compass, 
  Workflow, 
  Sliders, 
  Bot, 
  History, 
  HelpCircle, 
  ChevronDown, 
  CheckCircle, 
  AlertTriangle, 
  ArrowRight,
  ShieldAlert,
  Info,
  Terminal,
  Play,
  Smartphone
} from "lucide-react";

interface UserManualProps {
  language: "en" | "hi";
}

interface ManualTopic {
  id: string;
  category: "getting-started" | "surveillance" | "ai-features" | "troubleshooting";
  titleEn: string;
  titleHi: string;
  icon: React.ReactNode;
  stepsEn: string[];
  stepsHi: string[];
  tipsEn: string;
  tipsHi: string;
}

export default function UserManual({ language }: UserManualProps) {
  const isHindi = language === "hi";
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "getting-started" | "surveillance" | "ai-features" | "troubleshooting">("all");
  const [expandedTopic, setExpandedTopic] = useState<string | null>("overview");

  const topics: ManualTopic[] = [
    {
      id: "overview",
      category: "getting-started",
      titleEn: "1. Overview of Metropolis Shield Command Center",
      titleHi: "1. मेट्रोपोलिस शील्ड कमांड सेंटर का अवलोकन",
      icon: <BookOpen className="w-5 h-5 text-red-500" />,
      stepsEn: [
        "Metropolis Shield is a state-of-the-art spatial digital twin surveillance engine for Sector 62 Noida & the NH-24 corridor.",
        "It acts as a primary operator console, integrating GIS data, AI camera feeds, autonomous drone tactical patrols, and smart IoT actuators.",
        "Toggle between the 2D Leaflet Mapping and the 3D Vector WebGL stage using the perspective controller at the top-right.",
        "You can swap the overall operating language using the EN/हिन्दी selector in the top-right header at any time."
      ],
      stepsHi: [
        "मेट्रोपोलिस शील्ड सेक्टर 62 नोएडा और एनएच-24 कॉरिडोर के लिए एक अत्याधुनिक स्थानिक डिजिटल ट्विन निगरानी इंजन है।",
        "यह मुख्य ऑपरेटर कंसोल के रूप में कार्य करता है, जो जीआईएस डेटा, एआई कैमरा फीड, स्वायत्त ड्रोन गश्त और स्मार्ट आईओटी सेंसर को जोड़ता है।",
        "ऊपरी-दाएँ कोने में दिए गए व्यू-चेंजर का उपयोग करके 2D मैप और 3D मॉडल के बीच टॉगल करें।",
        "आप किसी भी समय ऊपरी-दाएँ शीर्षलेख में EN/हिन्दी चयनकर्ता का उपयोग करके काम करने की भाषा बदल सकते हैं।"
      ],
      tipsEn: "Pro-Tip: Click the 'Explain Section' button on any page to view live architecture blueprints, pipeline configurations, and diagnostic statuses.",
      tipsHi: "सलाह: लाइव आर्किटेक्चर ब्लूप्रिंट, डेटा पाइपलाइन और नैदानिक स्थिति देखने के लिए किसी भी पृष्ठ पर 'अनुभाग को समझें' बटन पर क्लिक करें।"
    },
    {
      id: "gis-hub",
      category: "surveillance",
      titleEn: "2. GIS Digital Twin Hub & Live Feeds",
      titleHi: "2. जीआईएस डिजिटल ट्विन हब और लाइव फीड",
      icon: <Layers className="w-5 h-5 text-cyan-400" />,
      stepsEn: [
        "Select 'GIS Digital Twin Hub' on the left navigation to view live arterial conditions.",
        "The 2D map renders real-time traffic speeds: Green (>55 km/h), Amber (25-55 km/h), and Red (<25 km/h).",
        "Identify stationary IoT gauges, drone coverage circles, and geofenced zones visually.",
        "Click on any active alert in the high-priority stream to trigger spatial zooming and highlight relevant locations instantly."
      ],
      stepsHi: [
        "लाइव यातायात स्थितियों को देखने के लिए बाईं ओर के नेविगेशन में 'जीआईएस डिजिटल ट्विन हब' का चयन करें।",
        "2D मानचित्र वास्तविक समय की गति दर्शाता है: हरा (>55 किमी/घंटा), पीला (25-55 किमी/घंटा), और लाल (<25 किमी/घंटा)।",
        "स्थिर आईओटी मीटर, ड्रोन कवरेज क्षेत्र और भू-बाड़े वाले क्षेत्रों को दृश्य रूप से पहचानें।",
        "संबद्ध स्थान पर तुरंत ज़ूम करने के लिए अलर्ट स्ट्रीम में किसी भी सक्रिय चेतावनी पर क्लिक करें।"
      ],
      tipsEn: "Pro-Tip: Check the 'Recent Alarms' stream on the right side of the Hub for automated hazard detections and fast dispatch options.",
      tipsHi: "सलाह: स्वचालित खतरे की पहचान और त्वरित ड्रोन भेजने के विकल्पों के लिए हब के दाईं ओर 'हालिया अलार्म' स्ट्रीम की जांच करें।"
    },
    {
      id: "cctv-wall",
      category: "surveillance",
      titleEn: "3. Citizen On-Spot Video Evidence Operations",
      titleHi: "3. नागरिक फील्ड वीडियो साक्ष्य संचालन",
      icon: <Cpu className="w-5 h-5 text-teal-400" />,
      stepsEn: [
        "Open the 'Citizen Field Evidence' wall to inspect real-time video recordings and live mobile streams uploaded directly by citizens present on the spot.",
        "Instead of synthetic CCTV feeds, each video stream provides 100% verified ground truth from mobile phone cameras.",
        "AI vision algorithms inspect every citizen video frame to detect infrastructure hazards, potholes, water leaks, and traffic obstructions.",
        "Dispatch emergency responders or drones directly to the GPS coordinates embedded in citizen video evidence."
      ],
      stepsHi: [
        "मेजर सेक्टर 62 चौराहों से लाइव सीसीटीवी फीड सिमुलेशन देखने के लिए 'न्यूरल सीसीटीवी कैमरा वॉल' पेज खोलें।",
        "प्रत्येक वीडियो स्ट्रीम वास्तविक समय में वाहनों और पैदल चलने वालों के चारों ओर न्यूरल बाउंडिंग बॉक्स खींचती है।",
        "मेट्रो टर्मिनलों पर भीड़ के खतरे का मूल्यांकन करने के लिए पैदल यात्री घनत्व को रंगीन हीटमैप के रूप में दिखाया गया है।",
        "किसी भी कैमरे को रिबूट या नैदानिक विश्लेषण के लिए चालू/बंद किया जा सकता है।"
      ],
      tipsEn: "Pro-Tip: Keep an eye on cameras displaying high pedestrian density or emergency vehicle blockages to dispatch assistance.",
      tipsHi: "सलाह: सहायता भेजने के लिए उच्च पैदल यात्री घनत्व या आपातकालीन वाहन अवरोध प्रदर्शित करने वाले कैमरों पर पैनी नज़र रखें।"
    },
    {
      id: "drone-patrol",
      category: "surveillance",
      titleEn: "4. Drone Tactical Command & AI Diagnostics",
      titleHi: "4. ड्रोन सामरिक कमान और एआई निदान",
      icon: <Compass className="w-5 h-5 text-purple-400" />,
      stepsEn: [
        "Navigate to 'Drone Tactical Command' to command autonomous patrol aircraft (UAVs).",
        "Monitor live UAV status indicators: Battery levels, altitudes, flight speeds, and diagnostic systems.",
        "Click the joystick-style buttons (Pitch, Roll, Yaw, Altitude) to simulate manual flight corrections.",
        "Use the Upload panel to submit emergency photos; the Gemini Multimodal engine will analyze the frame and produce rigorous diagnostic logs."
      ],
      stepsHi: [
        "स्वायत्त गश्ती ड्रोन (UAV) को कमांड करने के लिए 'ड्रोन सामरिक कमान' पर नेविगेट करें।",
        "लाइव ड्रोन स्थिति की निगरानी करें: बैटरी स्तर, ऊंचाई, उड़ान की गति और नैदानिक प्रणाली।",
        "मैनुअल उड़ान सुधारों का अनुकरण करने के लिए जॉयस्टिक-स्टाइल बटन (पिच, रोल, यॉ, एल्टीट्यूड) पर क्लिक करें।",
        "आपातकालीन तस्वीरें सबमिट करने के लिए अपलोड पैनल का उपयोग करें; जेमिनी मल्टीमॉडल एआई इंजन फ्रेम का विश्लेषण करेगा और तत्काल निदान देगा।"
      ],
      tipsEn: "Pro-Tip: If a drone's battery drops below 15%, the system will automatically dispatch it to the nearest recharge pad.",
      tipsHi: "सलाह: यदि किसी ड्रोन की बैटरी 15% से नीचे गिरती है, तो सिस्टम स्वचालित रूप से उसे निकटतम रिचार्ज पैड पर वापस भेज देगा।"
    },
    {
      id: "sop-matrix",
      category: "getting-started",
      titleEn: "5. Standard Operating Procedures (SOP) & Citizen SOS",
      titleHi: "5. मानक संचालन प्रक्रियाएं (SOP) और नागरिक SOS",
      icon: <Workflow className="w-5 h-5 text-red-400" />,
      stepsEn: [
        "Go to the 'SOP Control Matrix' page to manage emergency responses systematically.",
        "The system auto-triages incidents and suggests strict step-by-step SOP steps (e.g., routing responders, adjusting signals, triggering alarms).",
        "The Citizen SOS Dispatcher Portal allows citizens to simulate logging an emergency directly.",
        "Submit a citizen complaint via the form, specifying the category (Fire, Water Logging, Collision, Stampede) and coordinates to trigger immediate SOP checklists."
      ],
      stepsHi: [
        "व्यवस्थित रूप से आपातकालीन प्रतिक्रियाओं का प्रबंधन करने के लिए 'एसओपी नियंत्रण मैट्रिक्स' पृष्ठ पर जाएं।",
        "सिस्टम स्वचालित रूप से घटनाओं को वर्गीकृत करता है और सख्त कदम दर कदम एसओपी प्रक्रियाएं सुझाता है।",
        "नागरिक एसओएस पोर्टल आम लोगों को आपातकालीन शिकायत सीधे दर्ज करने की अनुमति देता है।",
        "त्वरित चेकलिस्ट शुरू करने के लिए फॉर्म के माध्यम से आपातकालीन घटना (आग, जलभराव, टक्कर, भगदड़) दर्ज करें।"
      ],
      tipsEn: "Pro-Tip: Execute suggested steps sequentially to resolve the emergency. Clicking 'Resolve Incident' marks the threat as cleared.",
      tipsHi: "सलाह: आपातकाल को हल करने के लिए अनुशंसित कदम उठाएं। 'अलार्म नोड को हल करें' पर क्लिक करने से संकट समाप्त हो जाता है।"
    },
    {
      id: "iot-actuators",
      category: "surveillance",
      titleEn: "6. IoT Environment Sensors & Signal Actuators",
      titleHi: "6. आईओटी पर्यावरण सेंसर और सिग्नल एक्चुएटर्स",
      icon: <Sliders className="w-5 h-5 text-amber-400" />,
      stepsEn: [
        "Open 'IoT Sensors & Actuators' to view real-time environmental telemetry across Noida Sector 62.",
        "Track variables including underpass water level gauges, Air Quality Indexes (AQI), acoustic noise pollution, and average vehicle flow rates.",
        "The Traffic Light Controller operates using a Reinforcement Learning (RL) flow model.",
        "Use manual override switches to force critical traffic signals RED or GREEN during emergency response scenarios."
      ],
      stepsHi: [
        "नोएडा सेक्टर 62 में वास्तविक समय के पर्यावरणीय डेटा को देखने के लिए 'आईओटी सेंसर और एक्चुएटर्स' खोलें।",
        "जल स्तर मीटर, वायु गुणवत्ता सूचकांक (AQI), ध्वनि प्रदूषण, और औसत वाहन गति जैसे चरों को ट्रैक करें।",
        "ट्रैफिक लाइट कंट्रोलर रीइन्फोर्समेंट लर्निंग (RL) फ्लो मॉडल का उपयोग करके स्वचालित रूप से काम करता है।",
        "आपातकालीन आपात स्थिति के दौरान यातायात संकेतों को मैन्युअल रूप से लाल या हरा करने के लिए ओवरराइड बटन दबाएं।"
      ],
      tipsEn: "Pro-Tip: Underpass flooding alerts automatically trigger signal lights to RED and request towing support on nearby avenues.",
      tipsHi: "सलाह: अंडरपास जलभराव अलर्ट स्वचालित रूप से ट्रैफिक लाइट को लाल कर देता है और नजदीकी क्रेन दस्तों को अलर्ट भेजता है।"
    },
    {
      id: "citygpt-copilot",
      category: "ai-features",
      titleEn: "7. Conversational CityGPT & Spatial Queries",
      titleHi: "7. संवादात्मक सिटीजीपीटी और स्थानिक प्रश्न",
      icon: <Bot className="w-5 h-5 text-emerald-400" />,
      stepsEn: [
        "Select 'CityGPT AI Copilot' to access the natural-language tactical AI terminal.",
        "Use the command input to ask questions, query distances (e.g., 'Find all cameras within 1km of Fortis'), or draft official security announcements.",
        "Use the built-in quick prompts to immediately see example queries and automated actions.",
        "CityGPT uses RAG (Retrieval-Augmented Generation) to fetch official city safety manuals and SOP guidelines."
      ],
      stepsHi: [
        "प्राकृतिक-भाषा सामरिक एआई टर्मिनल तक पहुंचने के लिए 'सिटीजीपीटी एआई सहायक' का चयन करें।",
        "प्रश्न पूछने, दूरी आधारित जानकारी प्राप्त करने, या आधिकारिक सुरक्षा घोषणाएं तैयार करने के लिए कमांड इनपुट का उपयोग करें।",
        "त्वरित उदाहरण देखने और स्वचालित कार्यों को परखने के लिए अंतर्निहित त्वरित प्रश्नों पर क्लिक करें।",
        "सिटीजीपीटी आधिकारिक सुरक्षा मैनुअल और एसओपी दिशानिर्देशों को पुनः प्राप्त करने के लिए आरएजी का उपयोग करता है।"
      ],
      tipsEn: "Pro-Tip: Try typing 'dispatch drone to fortis hospital' to witness interactive command parsing and autonomous action trigger simulations.",
      tipsHi: "सलाह: बातचीत आधारित कमांड विश्लेषण देखने के लिए 'dispatch drone to fortis hospital' टाइप करने का प्रयास करें।"
    },
    {
      id: "phone-camera-link",
      category: "ai-features",
      titleEn: "8. Mobile Guard AI: Phone Camera Link",
      titleHi: "8. एआई मोबाइल कैमरा लिंक और लाइव सुरक्षा पहचान",
      icon: <Smartphone className="w-5 h-5 text-blue-400" />,
      stepsEn: [
        "Go to the 'Mobile AI Cam' tab from the top navigation to synchronize any device camera.",
        "You can instantly run direct real-time Gemini computer-vision inference on your laptop webcam, or link an external mobile phone.",
        "For remote phone linking, start the server and scan the generated high-contrast QR Code with any mobile phone.",
        "The phone transforms into a secure surveillance client, capturing rear-lens snapshots and streaming them to the command center.",
        "The server running the Gemini 3.5 Multimodal model processes the footage, flags threats (like intrusion, fire, or crowd spikes), and draws bounding boxes.",
        "If a security breach is detected, you can click 'Force Tactical Dispatch' to instantly plot the active incident onto the 2D/3D GIS city map."
      ],
      stepsHi: [
        "किसी भी डिवाइस कैमरे को सिंक्रनाइज़ करने के लिए शीर्ष नेविगेशन से 'एआई मोबाइल कैमरा' टैब पर जाएं।",
        "आप तुरंत अपने लैपटॉप वेबकैम पर लाइव जेमिनी कंप्यूटर-विज़न विश्लेषण चला सकते हैं, या किसी बाहरी मोबाइल फोन को जोड़ सकते हैं।",
        "रिमोट फोन लिंकिंग के लिए, सर्वर शुरू करें और किसी भी स्मार्टफोन के साथ उत्पन्न उच्च-विपरीत क्यूआर कोड को स्कैन करें।",
        "फोन एक सुरक्षित निगरानी क्लाइंट में बदल जाता है, रियर-लेंस स्नैपशॉट लेता है और उन्हें कमांड सेंटर में स्ट्रीम करता है।",
        "जेमिनी मल्टीमॉडल मॉडल फुटेज कों संसाधित करता है, खतरों को चिह्नित करता है और वास्तविक समय में खतरे की श्रेणी निर्धारित करता है।",
        "यदि सुरक्षा उल्लंघन का पता चलता है, तो आप 'आपातकालीन बल भेजें' पर क्लिक करके सक्रिय घटना को सीधे डिजिटल मैप पर प्लॉट कर सकते हैं।"
      ],
      tipsEn: "Pro-Tip: When a threat is detected on remote cameras, the mobile phone client will automatically trigger haptic warning vibrations and auditory warnings to assist patrolling officers on the ground.",
      tipsHi: "सलाह: जब रिमोट कैमरों पर खतरे का पता चलता है, तो मोबाइल फोन क्लाइंट गश्त कर रहे अधिकारियों की सहायता के लिए चेतावनी कंपन को सक्रिय करेगा।"
    },
    {
      id: "troubleshoot-faq",
      category: "troubleshooting",
      titleEn: "8. Troubleshooting, Audits & Operational Security",
      titleHi: "8. समस्या निवारण, ऑडिट और परिचालन सुरक्षा",
      icon: <HelpCircle className="w-5 h-5 text-slate-400" />,
      stepsEn: [
        "Every critical operation, actuator override, or login attempt is logged into the 'Operations Ledger'.",
        "Logs are structured sequentially with ISO timestamps and cryptographic hashes to guarantee audit-trail integrity.",
        "If a sensor loses connectivity, use the 'Execute Central Telemetry Self-Check' quick action to reset grid interfaces.",
        "Ensure your internet connection is stable; drone image diagnostics require active connection to the server-side Gemini model."
      ],
      stepsHi: [
        "प्रत्येक महत्वपूर्ण संचालन, मैनुअल ओवरराइड या लॉगिन प्रयास को 'संचालन बहीखाता' में लॉग किया जाता है।",
        "लेखा परीक्षा की अखंडता की गारंटी के लिए लॉग्स को सुसंगत समय और सुरक्षा कोड के साथ व्यवस्थित किया जाता है।",
        "यदि कोई सेंसर कनेक्टिविटी खो देता है, तो ग्रिड इंटरफेस को रीसेट करने के लिए 'केंद्रीय टेलीमेट्री स्व-जांच निष्पादित करें' का उपयोग करें।",
        "सुनिश्चित करें कि आपका इंटरनेट कनेक्शन स्थिर है; ड्रोन डायग्नोस्टिक्स के लिए जेमिनी एआई मॉडल की आवश्यकता होती है।"
      ],
      tipsEn: "Pro-Tip: Log entries display a severity tag (INFO, WARNING, CRITICAL, ACTION) for rapid forensic scanning during audits.",
      tipsHi: "सलाह: ऑडिट के दौरान त्वरित फॉरेंसिक जांच के लिए लॉग प्रविष्टियों में गंभीरता टैग (INFO, WARNING, CRITICAL, ACTION) प्रदर्शित होते हैं।"
    }
  ];

  const filteredTopics = topics.filter(topic => {
    const isTabMatched = activeTab === "all" || topic.category === activeTab;
    const isSearchMatched = 
      topic.titleEn.toLowerCase().includes(searchTerm.toLowerCase()) ||
      topic.titleHi.toLowerCase().includes(searchTerm.toLowerCase()) ||
      topic.stepsEn.some(s => s.toLowerCase().includes(searchTerm.toLowerCase())) ||
      topic.stepsHi.some(s => s.toLowerCase().includes(searchTerm.toLowerCase()));
    return isTabMatched && isSearchMatched;
  });

  return (
    <div className="bg-[#0b0c10] border border-red-500/20 rounded-xl p-6 shadow-2xl relative overflow-hidden" id="user-manual-section">
      {/* Visual background details */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-red-600/5 rounded-full filter blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-cyan-500/5 rounded-full filter blur-3xl pointer-events-none" />

      {/* Manual Header */}
      <div className="border-b border-white/10 pb-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-red-950/30 border border-red-500/30 rounded-xl">
            <BookOpen className="w-6 h-6 text-red-400 animate-pulse" />
          </div>
          <div>
            <div className="text-[10px] font-mono text-red-400 font-bold tracking-widest uppercase">
              {isHindi ? "मेट्रोपोलिस शील्ड // उपयोगकर्ता नियमावली" : "METROPOLIS SHIELD // OPERATIONS MANUAL"}
            </div>
            <h3 className="text-lg font-bold text-white uppercase tracking-wider font-display">
              {isHindi ? "सुरक्षा कमान केंद्र यूजर मैनुअल" : "Security Command Center Operations Manual"}
            </h3>
            <p className="text-zinc-400 text-xs mt-0.5">
              {isHindi 
                ? "शहर के सुरक्षा कर्मियों और प्रशासकों के लिए सुविधाओं और प्रणालियों का व्यापक मार्गदर्शिका" 
                : "Comprehensive guide for dispatch officers to master spatial twin commands, CCTV feeds, and tactical response matrixes."}
            </p>
          </div>
        </div>

        {/* Quick Diagnostic Shield */}
        <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-950/10 border border-emerald-500/20 rounded-lg text-[11px] font-mono text-emerald-400">
          <ShieldAlert className="w-4 h-4" />
          <span>{isHindi ? "दस्तावेज़ीकरण संस्करण: v4.2 // अद्यतन" : "Manual Version: v4.2 // Active-Secure"}</span>
        </div>
      </div>

      {/* Search and Category Control Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-6">
        {/* Search Bar */}
        <div className="md:col-span-4 relative">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            className="w-full bg-black/40 border border-white/10 rounded-lg pl-9 pr-4 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-red-500/40 font-sans"
            placeholder={isHindi ? "मैनुअल विषय खोजें..." : "Search manual topics..."}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Category Tabs */}
        <div className="md:col-span-8 flex flex-wrap gap-1.5 justify-start md:justify-end">
          {[
            { id: "all", labelEn: "All Topics", labelHi: "सभी विषय" },
            { id: "getting-started", labelEn: "Getting Started", labelHi: "शुरुआत करें" },
            { id: "surveillance", labelEn: "Surveillance Layers", labelHi: "निगरानी परतें" },
            { id: "ai-features", labelEn: "AI Capabilities", labelHi: "एआई क्षमताएं" },
            { id: "troubleshooting", labelEn: "Troubleshooting", labelHi: "समस्या निवारण" }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                activeTab === tab.id
                  ? "bg-red-600 text-white font-bold"
                  : "bg-black/30 text-zinc-400 border border-white/5 hover:text-white hover:bg-white/5"
              }`}
            >
              {isHindi ? tab.labelHi : tab.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* Manual Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Topic list (Accordion-like) */}
        <div className="lg:col-span-8 space-y-3">
          {filteredTopics.length === 0 ? (
            <div className="bg-black/20 border border-white/5 rounded-xl p-8 text-center text-zinc-500 text-xs">
              <Info className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
              {isHindi ? "कोई मेल खाते हुए विषय नहीं मिले। कृपया अन्य शब्द का प्रयास करें।" : "No matching topics found. Try another search term."}
            </div>
          ) : (
            filteredTopics.map((topic) => {
              const isExpanded = expandedTopic === topic.id;
              return (
                <div 
                  key={topic.id}
                  className={`border rounded-xl transition-all overflow-hidden ${
                    isExpanded 
                      ? "bg-black/40 border-red-500/35 shadow-lg" 
                      : "bg-[#0c0d12] border-white/5 hover:border-white/10"
                  }`}
                >
                  {/* Topic Title Bar */}
                  <button
                    onClick={() => setExpandedTopic(isExpanded ? null : topic.id)}
                    className="w-full flex items-center justify-between p-4 text-left cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-1.5 rounded-lg border transition-all ${
                        isExpanded ? "bg-red-950/20 border-red-500/30 text-red-400" : "bg-black/40 border-white/5 text-zinc-400"
                      }`}>
                        {topic.icon}
                      </div>
                      <span className={`text-xs font-bold tracking-wider uppercase font-mono ${
                        isExpanded ? "text-white" : "text-zinc-300"
                      }`}>
                        {isHindi ? topic.titleHi : topic.titleEn}
                      </span>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-zinc-500 transition-transform ${
                      isExpanded ? "rotate-180 text-red-400" : ""
                    }`} />
                  </button>

                  {/* Expanded Content Panel */}
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <div className="px-4 pb-5 pt-1 border-t border-white/5 space-y-3 bg-[#0d0e14]/50">
                          {/* Sequential steps */}
                          <div className="space-y-2">
                            {(isHindi ? topic.stepsHi : topic.stepsEn).map((step, idx) => (
                              <div key={idx} className="flex gap-2.5 text-xs text-zinc-300 leading-relaxed font-sans">
                                <span className="bg-red-500/10 text-red-400 border border-red-500/20 font-bold font-mono w-4 h-4 rounded-full flex items-center justify-center text-[9px] mt-0.5 shrink-0">
                                  {idx + 1}
                                </span>
                                <span>{step}</span>
                              </div>
                            ))}
                          </div>

                          {/* Quick tip highlight */}
                          <div className="bg-cyan-950/10 border border-cyan-500/15 rounded-lg p-3 flex items-start gap-2 text-[11px] text-cyan-400 font-sans mt-3">
                            <Info className="w-4 h-4 shrink-0 text-cyan-400 mt-0.5" />
                            <p className="leading-relaxed">
                              <strong>{isHindi ? "महत्वपूर्ण सलाह:" : "Operational Tip:"}</strong> {isHindi ? topic.tipsHi : topic.tipsEn}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>

        {/* Right Side: Quick Tactical Glossary & Commands */}
        <div className="lg:col-span-4 space-y-4">
          {/* Quick Glossary Panel */}
          <div className="bg-black/35 border border-white/5 rounded-xl p-4">
            <h4 className="text-xs font-mono font-bold uppercase text-white tracking-widest border-b border-white/10 pb-2 mb-3 flex items-center gap-2">
              <Terminal className="w-3.5 h-3.5 text-red-400" />
              {isHindi ? "त्वरित कुंजी शब्द" : "Tactical Glossary"}
            </h4>
            <div className="space-y-2.5">
              {[
                { 
                  term: "GIS Twin", 
                  descEn: "Aggregates geographic markers and speeds overlaying standard coordinates.", 
                  descHi: "भौगोलिक मार्कर और औसत गतियों को समन्वित रूप से दर्शाता है।" 
                },
                { 
                  term: "YOLOv11 Inference", 
                  descEn: "Computer vision algorithm running on IoT streams detecting targets at sub-15ms speeds.", 
                  descHi: "सड़क कैमरा फीड पर sub-15ms में वाहनों की लाइव पहचान करता है।" 
                },
                { 
                  term: "RAG SOP Engine", 
                  descEn: "Retrieval-Augmented guidelines matching alarms directly to emergency manuals.", 
                  descHi: "अलार्म को सीधे आपातकालीन सुरक्षा मैनुअल से मिलान करने वाली प्रक्रिया।" 
                },
                { 
                  term: "Gemini Multimodal AI", 
                  descEn: "Ingests structural aerial imagery to detect cracks, structural wear, or flame sources.", 
                  descHi: "दरारें, अग्नि स्रोतों या असामान्य धुएं का पता लगाने के लिए हवाई चित्रों का विश्लेषण करता है।" 
                }
              ].map((g, idx) => (
                <div key={idx} className="border-b border-white/5 pb-2 last:border-0 last:pb-0">
                  <span className="text-[10px] font-mono text-cyan-400 uppercase font-bold block">{g.term}</span>
                  <span className="text-[10px] text-zinc-400 font-sans leading-relaxed block mt-0.5">
                    {isHindi ? g.descHi : g.descEn}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* SOP Emergency Alert Workflow */}
          <div className="bg-black/35 border border-white/5 rounded-xl p-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-red-600/10 rounded-full filter blur-xl" />
            <h4 className="text-xs font-mono font-bold uppercase text-white tracking-widest border-b border-white/10 pb-2 mb-3 flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-yellow-500" />
              {isHindi ? "एसओएस आपातकाल प्रवाह" : "Emergency SOS Flow"}
            </h4>
            <div className="flex flex-col gap-1.5 text-[10px] font-mono">
              <div className="bg-[#12131a] border border-white/5 rounded-lg p-2 flex items-center gap-2">
                <span className="bg-red-500/20 text-red-400 w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold">1</span>
                <span>{isHindi ? "नागरिक या प्रणाली का अलार्म ट्रिगर" : "Citizen / AI SOS Incident Triggered"}</span>
              </div>
              <div className="flex justify-center">
                <ArrowRight className="w-3 h-3 text-zinc-600 rotate-90" />
              </div>
              <div className="bg-[#12131a] border border-white/5 rounded-lg p-2 flex items-center gap-2">
                <span className="bg-cyan-500/20 text-cyan-400 w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold">2</span>
                <span>{isHindi ? "संवाददाता जीआईएस मैपिंग और एसओपी सक्रिय" : "GIS Zoom-Highlight & SOP Matrix Activated"}</span>
              </div>
              <div className="flex justify-center">
                <ArrowRight className="w-3 h-3 text-zinc-600 rotate-90" />
              </div>
              <div className="bg-[#12131a] border border-white/5 rounded-lg p-2 flex items-center gap-2">
                <span className="bg-purple-500/20 text-purple-400 w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold">3</span>
                <span>{isHindi ? "एआई ड्रोन प्रेषण और प्रथम प्रतिक्रियाकर्ता तैनाती" : "Drone Dispatch & Responder Coordination"}</span>
              </div>
              <div className="flex justify-center">
                <ArrowRight className="w-3 h-3 text-zinc-600 rotate-90" />
              </div>
              <div className="bg-[#12131a] border border-white/5 rounded-lg p-2 flex items-center gap-2">
                <span className="bg-emerald-500/20 text-emerald-400 w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold">4</span>
                <span>{isHindi ? "गहन समाधान और डिजिटल बहीखाता में संचय" : "Incident Resolved & Operations Ledger Persistent Write"}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
