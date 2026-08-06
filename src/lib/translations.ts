export type Language = "en" | "hi";

export interface TranslationDictionary {
  pathIndicator: string;
  clearanceLevel: string;
  explainSectionBtn: string;
  navHub: string;
  navCctv: string;
  navDrones: string;
  navIncidents: string;
  navIot: string;
  navGpt: string;
  navLogs: string;
  connectedCount: string;
  activeIncidents: string;
  threatMatrix: string;
  weatherWarning: string;
  quickActions: string;
  emergencySos: string;
  broadcastWarning: string;
  systemSelfCheck: string;
  recentAlarms: string;
  confidence: string;
  reportingSource: string;
  status: string;
  sopRecommended: string;
  resolveBtn: string;
  dispatchDroneBtn: string;
  viewMapBtn: string;
  intelFeeds: string;
  noAlertsSecured: string;
  backToHub: string;
  currentActiveDrones: string;
  activeCommuters: string;
  criticalSensors: string;
  citizenSosPortal: string;
  citizensPortalDesc: string;
  navManual: string;
}

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  en: {
    pathIndicator: "PATH //",
    clearanceLevel: "Clearance Level: Supervised Security Officer",
    explainSectionBtn: "Explain Section",
    navHub: "GIS Digital Twin Hub",
    navCctv: "Neural CCTV Wall",
    navDrones: "Drone Tactical Command",
    navIncidents: "SOP Control Matrix",
    navIot: "IoT Sensors & Actuators",
    navGpt: "CityGPT AI Copilot",
    navLogs: "Operations Ledger",
    connectedCount: "Connected",
    activeIncidents: "Active Incident Warnings",
    threatMatrix: "Threat Matrix & SOP Engine",
    weatherWarning: "Monsoon Level 3 Flood Warning Active",
    quickActions: "Tactical Response Directives",
    emergencySos: "Trigger Manual Citizen SOS Alarm",
    broadcastWarning: "Broadcast Multi-Sector Warning Sirens",
    systemSelfCheck: "Execute Central Telemetry Self-Check",
    recentAlarms: "Real-time High-Priority Alert Ingestion Stream",
    confidence: "CONFIDENCE WEIGHT",
    reportingSource: "REPORTING SOURCE",
    status: "STATUS",
    sopRecommended: "RECOMMENDED SOP PROTOCOLS",
    resolveBtn: "Resolve Alarm Node",
    dispatchDroneBtn: "Dispatch UAV Squad",
    viewMapBtn: "View GIS Map Node",
    intelFeeds: "Municipal Intelligence Stream",
    noAlertsSecured: "No active high-priority alarms. Metropolis Shield is fully secure.",
    backToHub: "Return to GIS Twin Command Hub",
    currentActiveDrones: "Autonomous Air Nodes",
    activeCommuters: " comms / vehicles tracked",
    criticalSensors: "Edge Sensors Hydrant Nodes",
    citizenSosPortal: "Central Public Safety SOS Dispatcher Portal",
    citizensPortalDesc: "For citizens of Noida Sec-62 & Model Town to report fires, accidents, surges, and secure first-responder support immediately.",
    navManual: "User Command Manual"
  },
  hi: {
    pathIndicator: "पथ //",
    clearanceLevel: "निकासी स्तर: पर्यवेक्षित सुरक्षा अधिकारी",
    explainSectionBtn: "अनुभाग को समझें",
    navHub: "जीआईएस डिजिटल ट्विन हब",
    navCctv: "न्यूरल सीसीटीवी कैमरा वॉल",
    navDrones: "ड्रोन सामरिक कमान",
    navIncidents: "एसओपी नियंत्रण मैट्रिक्स",
    navIot: "आईओटी सेंसर और एक्चुएटर्स",
    navGpt: "सिटीजीपीटी एआई सहायक",
    navLogs: "संचालन बहीखाता लेखा",
    connectedCount: "कनेक्टेड",
    activeIncidents: "सक्रिय घटना चेतावनी",
    threatMatrix: "खतरा मैट्रिक्स और एसओपी इंजन",
    weatherWarning: "मानसून स्तर 3 बाढ़ चेतावनी सक्रिय है",
    quickActions: "सामरिक प्रतिक्रिया निर्देश",
    emergencySos: "मैनुअल नागरिक एसओएस अलार्म ट्रिगर करें",
    broadcastWarning: "बहु-क्षेत्र चेतावनी सायरन प्रसारित करें",
    systemSelfCheck: "केंद्रीय टेलीमेट्री स्व-जांच निष्पादित करें",
    recentAlarms: "वास्तविक समय उच्च प्राथमिकता चेतावनी स्ट्रीम",
    confidence: "आत्मविश्वास सूचकांक",
    reportingSource: "रिपोर्टिंग स्रोत",
    status: "स्थिति",
    sopRecommended: "अनुशंसित एसओपी प्रतिक्रिया कदम",
    resolveBtn: "अलार्म नोड को हल करें",
    dispatchDroneBtn: "यूएवी ड्रोन दस्ता भेजें",
    viewMapBtn: "जीआईएस मानचित्र नोड देखें",
    intelFeeds: "नगर निगम सुरक्षा खुफिया स्ट्रीम",
    noAlertsSecured: "कोई सक्रिय उच्च प्राथमिकता वाले अलार्म नहीं हैं। मेट्रोपोलिस शील्ड पूरी तरह से सुरक्षित है।",
    backToHub: "जीआईएस ट्विन कमांड हब पर लौटें",
    currentActiveDrones: "स्वायत्त वायु नोड्स (ड्रोन)",
    activeCommuters: " संचार / वाहन ट्रैक किए गए",
    criticalSensors: "एज सेंसर हाइड्रेंट नोड्स",
    citizenSosPortal: "केंद्रीय सार्वजनिक सुरक्षा एसओएस पोर्टल",
    citizensPortalDesc: "नोएडा सेक्टर-62 और मॉडल टाउन के नागरिकों के लिए आग, दुर्घटनाओं, भीड़ की भीड़ की रिपोर्ट करने और तुरंत सुरक्षा सहायता प्राप्त करने के लिए।",
    navManual: "उपयोगकर्ता कमांड नियमावली"
  }
};
