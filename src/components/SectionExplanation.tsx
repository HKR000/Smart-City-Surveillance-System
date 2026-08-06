import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Info, 
  Layers, 
  Cpu, 
  Radio, 
  Workflow, 
  Sliders, 
  Bot, 
  History, 
  X, 
  CheckCircle, 
  Activity, 
  Zap, 
  TrendingUp, 
  Compass, 
  Server,
  Terminal,
  ShieldCheck,
  BookOpen
} from "lucide-react";

interface SectionExplanationProps {
  activePage: string;
  isOpen: boolean;
  onClose: () => void;
  language?: "en" | "hi";
}

interface BlueprintDetails {
  title: string;
  icon: React.ReactNode;
  status: string;
  version: string;
  realWorldContext: string;
  description: string;
  mandateLabel: string;
  coreComponentsLabel: string;
  components: { name: string; desc: string }[];
  pipelineLabel: string;
  pipeline: string[];
  techStackLabel: string;
  techStack: string;
  diagnosticLabel: string;
}

export default function SectionExplanation({ activePage, isOpen, onClose, language = "en" }: SectionExplanationProps) {
  if (!isOpen) return null;

  const isHindi = language === "hi";

  // Get content depending on the active page and language
  const getSubsystemDetails = (): BlueprintDetails => {
    switch (activePage) {
      case "hub":
        return {
          title: isHindi ? "भू-स्थानिक जीआईएस और डिजिटल ट्विन कमान" : "Geospatial GIS & Digital Twin Command",
          icon: <Layers className="w-5 h-5 text-red-500 animate-pulse" />,
          status: isHindi ? "पूरी तरह से सिंक्रनाइज़" : "Fully Synchronized",
          version: "v3.8.2-spatial",
          realWorldContext: isHindi ? "नोएडा सेक्टर 62 और एनएच-24 एक्सप्रेसवे कॉरिडोर, दिल्ली एनसीआर" : "Noida Sector 62 & NH-24 Expressway Corridor, Delhi NCR",
          description: isHindi 
            ? "यह मुख्य कमान केंद्र वास्तविक समय में स्थानिक सुरक्षा खुफिया प्रदान करने के लिए कई निगरानी परतों को एक उच्च प्रदर्शन वाले भू-स्थानिक चरण में एकत्रित करता है।"
            : "This main command hub aggregates multiple surveillance layers into a synchronized, high-performance geospatial stage, providing real-time spatial intelligence.",
          mandateLabel: isHindi ? "परिचालन जनादेश (Operational Mandate)" : "Operational Mandate",
          coreComponentsLabel: isHindi ? "मुख्य उपप्रणाली घटक (Core Components)" : "Core Subsystem Components",
          components: isHindi ? [
            { name: "2डी जीआईएस मैपिंग (लीफलेट)", desc: "लाइव धमनी गति, भीड़ सूचकांक (स्पीड गन रडार का उपयोग करके), भू-बाड़े वाले ड्रोन स्थानों और स्थिर आईओटी सेंसर को मैप करता है।" },
            { name: "3डी डिजिटल ट्विन (थ्रीजेएस)", desc: "एक उत्तरदायी 3डी मॉडल जो लेन कतारों, सिग्नल राज्यों और उड़ान पथों को स्थानिक रूप से दर्शाता है।" },
            { name: "एकीकृत खतरा प्रेषण स्ट्रीम", desc: "स्थानीयकृत अलार्म को एकत्रित करता है और उच्च-प्राथमिकता वाले सेंसर फीड को एक एकीकृत ऑपरेटर डैशबोर्ड में संसाधित करता है।" }
          ] : [
            { name: "2D GIS Mapping (Leaflet)", desc: "Dynamically plots live arterial speeds, congestion indexes (using speed gun radars), geofenced drone locations, and stationary IoT gauge coordinates." },
            { name: "3D Digital Twin (ThreeJS)", desc: "A vector-based, responsive 3D model that reconstructs lane queues, signal states, and flight paths in a spatial layout." },
            { name: "Unified Threat Dispatch Stream", desc: "Aggregates localized alarms and processes high-priority sensor feeds into a unified operator dashboard." }
          ],
          pipelineLabel: isHindi ? "वास्तुकला डेटा पाइपलाइन" : "Architectural Data Pipeline",
          pipeline: isHindi ? [
            "एज रडार और आईओटी सेंसर",
            "जीआईएस मानचित्र रेंडरर इंजन",
            "थ्रीजेएस वेक्टर रेंडरर",
            "ऑपरेटर खतरा ट्राइएज डेस्क"
          ] : [
            "Edge Radars & IoT Sensors",
            "GIS Map Renderer (Leaflet Engine)",
            "ThreeJS Vector Renderer",
            "Operator Threat Triage Desk"
          ],
          techStackLabel: isHindi ? "सबसिस्टम तकनीक स्टैक" : "Subsystem Tech Stack",
          techStack: "React-Leaflet, Three.js WebGL, GeoJSON Vectors, Haversine Spatial Queries.",
          diagnosticLabel: isHindi ? "नैदानिक प्रणाली सत्यापन: सामान्य। कोई डेटा रुकावट या पाइपलाइन रिसाव नहीं।" : "Diagnostic System Verification: Nominal. No data blockages or pipeline leakages."
        };
      case "cctv":
        return {
          title: isHindi ? "न्यूरल ऑब्जेक्ट ट्रैकिंग और कैमरा वॉल" : "Neural Object Tracking & Camera Wall",
          icon: <Cpu className="w-5 h-5 text-cyan-400 animate-pulse" />,
          status: isHindi ? "न्यूरल इंफरेंस सक्रिय" : "Neural Inference Active",
          version: "YOLOv11-Edge-v2.1",
          realWorldContext: isHindi ? "मॉडल टाउन ओवरपास, फोर्टिस अस्पताल रोड, जेआईआईटी, इलेक्ट्रॉनिक सिटी स्टेशन" : "Model Town Overpass, Fortis Hospital Road, JIIT, Electronic City Station Gate",
          description: isHindi 
            ? "सक्रिय 1080p निगरानी वीडियो फीड पर गहन कंप्यूटर विज़न विश्लेषण करता है, वाहनों और पैदल चलने वालों की गिनती करता है।"
            : "Performs deep computer vision analysis on active 1080p surveillance video feeds, isolating bounding matrices and monitoring real-world urban flow rates.",
          mandateLabel: isHindi ? "परिचालन जनादेश (Operational Mandate)" : "Operational Mandate",
          coreComponentsLabel: isHindi ? "मुख्य उपप्रणाली घटक (Core Components)" : "Core Subsystem Components",
          components: isHindi ? [
            { name: "YOLOv11 ऑब्जेक्ट स्थानीयकरण", desc: "वाहनों, पैदल चलने वालों, आपातकालीन वाहनों और मलबे के लिए कस्टम बाउंडिंग निर्देशांक निकालता है।" },
            { name: "पैदल यात्री घनत्व हीटमैप", desc: "भीड़ के खतरों या अड़चनों की पहचान करने के लिए कम्यूटर टर्मिनलों के शीर्ष पर हीट एरेज़ लगाता है।" },
            { name: "सिग्नल ओवरराइड्स एक्चुएटर", desc: "ग्रीन-टाइम नियंत्रण को स्वचालित रूप से समायोजित करने के लिए सीधे सिग्नल जंक्शनों पर वाहन गिनती भेजता है।" }
          ] : [
            { name: "YOLOv11 Object Localization", desc: "Extracts custom bounding coordinates for vehicles, pedestrians, emergency vehicles, and debris with sub-15ms edge latency." },
            { name: "Pedestrian Density Heatmaps", desc: "Superimposes heat arrays on top of commuter terminals (like Sector 62 Metro Gate 1) to identify stampede risks or bottleneck crowd gathers." },
            { name: "Actuator Signal Overrides", desc: "Feeds vehicle counts straight to signal junctions to trigger RL-based green-time extent controllers automatically." }
          ],
          pipelineLabel: isHindi ? "वास्तुकला डेटा पाइपलाइन" : "Architectural Data Pipeline",
          pipeline: isHindi ? [
            "कैमरा स्ट्रीम अंतर्ग्रहण (H.264)",
            "टेंसरफ्लो ऑब्जेक्ट निष्कर्षण",
            "YOLOv11 बाउंडिंग-बॉक्स ओवरले",
            "यातायात प्रवाह सिग्नल एक्चुएटर"
          ] : [
            "H.264 Camera Stream Ingestion",
            "Tensorflow Object Extraction",
            "YOLOv11 Bounding-Box Overlay",
            "Traffic Flow Signal Actuator"
          ],
          techStackLabel: isHindi ? "सबसिस्टम तकनीक स्टैक" : "Subsystem Tech Stack",
          techStack: "YOLOv11 Neural Weights, HTML5 Canvas Contexts, Edge Tensor Ingestion, OpenCV Grid Overlays.",
          diagnosticLabel: isHindi ? "नैदानिक प्रणाली सत्यापन: सामान्य। कोई डेटा रुकावट या पाइपलाइन रिसाव नहीं।" : "Diagnostic System Verification: Nominal. No data blockages or pipeline leakages."
        };
      case "drones":
        return {
          title: isHindi ? "ड्रोन सामरिक कमान और जेमिनी एआई" : "Drone Tactical Command & Multimodal AI",
          icon: <Compass className="w-5 h-5 text-purple-400 animate-pulse" />,
          status: isHindi ? "स्वायत्त गश्ती सक्रिय" : "Autonomous Patrol Active",
          version: "UAV-Shield-v5.0",
          realWorldContext: isHindi ? "सेक्टर 62 इंडस्ट्रियल लूप और एनएच-24 कॉरिडोर हवाई क्षेत्र (ऊंचाई: 45 मीटर)" : "Sector 62 Industrial Loop & NH-24 Corridor Airspace (Altitude: 45m AGL)",
          description: isHindi 
            ? "हॉक-आई ड्रोन दस्ते के लिए स्वायत्त गश्ती पैटर्न का प्रबंधन करता है। सुरक्षा और आग की विसंगतियों के लिए जेमिनी मल्टीमॉडल तर्क का उपयोग करता है।"
            : "Manages autonomous patrol patterns for the Hawk-Eye drone squadron. Uses advanced Gemini Multimodal reasoning to inspect uploaded tactical footage for security, fire, and structural anomalies.",
          mandateLabel: isHindi ? "परिचालन जनादेश (Operational Mandate)" : "Operational Mandate",
          coreComponentsLabel: isHindi ? "मुख्य उपप्रणाली घटक (Core Components)" : "Core Subsystem Components",
          components: isHindi ? [
            { name: "यूएवी स्वायत्त परिक्रमा", desc: "सक्रिय बैटरी स्तर, उड़ान निर्देशांक, वर्तमान ऊंचाई और कनेक्टेड ड्रोन के मिशन को ट्रैक करता है।" },
            { name: "जेमिनी मल्टीमॉडल डायग्नोस्टिक्स", desc: "ड्रोन फुटेज फ़्रेम या अपलोड की गई छवियों को निगलने के लिए जेमिनी एपीआई का लाभ उठाता है, जो स्वचालित खतरा वर्गीकरण प्रदान करता है।" },
            { name: "गतिशील उड़ान एक्चुएटर्स", desc: "ऑपरेटरों को वास्तविक समय में ड्रोन को मैन्युअल रूप से नियंत्रित करने (पिच, रोल, यॉ) की अनुमति देता है।" }
          ] : [
            { name: "UAV Autonomous Orbiting", desc: "Tracks active battery levels, flight coordinates, current altitudes, and dispatch missions for connected drones." },
            { name: "Gemini Multimodal Diagnostics", desc: "Leverages Gemini API to ingest drone footage frames or custom uploaded images, producing rigorous diagnostic reasoning and automated threat classifications." },
            { name: "Dynamic Flight Actuators", desc: "Allows operators to manually control drones (pitch, roll, yaw) or reroute them to active coordinate alerts in real-time." }
          ],
          pipelineLabel: isHindi ? "वास्तुकला डेटा पाइपलाइन" : "Architectural Data Pipeline",
          pipeline: isHindi ? [
            "ड्रोन फुटेज स्ट्रीम अंतर्ग्रहण",
            "स्वायत्त मिशन नियंत्रक",
            "जेमिनी मल्टीमॉडल एआई प्रसंस्करण",
            "संरचित ट्राइएज और एसओपी प्रेषण"
          ] : [
            "Drone H.264 Footage Stream",
            "Autonomous Mission Controller",
            "Gemini Multimodal AI Ingestion",
            "Structured Triage & SOP Dispatch"
          ],
          techStackLabel: isHindi ? "सबसिस्टम तकनीक स्टैक" : "Subsystem Tech Stack",
          techStack: "Gemini 2.5 Flash, Multimodal Framing, Base64 Encoded Ingestion, UAV Flight Controllers.",
          diagnosticLabel: isHindi ? "नैदानिक प्रणाली सत्यापन: सामान्य। कोई डेटा रुकावट या पाइपलाइन रिसाव नहीं।" : "Diagnostic System Verification: Nominal. No data blockages or pipeline leakages."
        };
      case "incidents":
        return {
          title: isHindi ? "आपातकालीन प्रेषण और एसओपी नियंत्रण मैट्रिक्स" : "Emergency Dispatch & SOP Control Matrix",
          icon: <Workflow className="w-5 h-5 text-red-400 animate-pulse" />,
          status: isHindi ? "आपातकालीन प्रतिक्रिया ऑनलाइन" : "Emergency Response Online",
          version: "SOP-Matrix-v4.2",
          realWorldContext: isHindi ? "केंद्रीकृत आपातकालीन प्रेषण टर्मिनल, सेक्टर 62 नोएडा" : "Centralized Emergency Dispatch Terminal, Sector 62 Noida",
          description: isHindi 
            ? "आने वाले नागरिक एसओएस अलर्ट को सक्रिय ड्रोन गश्त और आपातकालीन उत्तरदाताओं के साथ समन्वयित करता है। मानकीकृत एसओपी रेंडर करता है।"
            : "Coordinates incoming citizen SOS alerts with active drone patrols and emergency responders. Renders standardized step-by-step Standard Operating Procedures (SOPs).",
          mandateLabel: isHindi ? "परिचालन जनादेश (Operational Mandate)" : "Operational Mandate",
          coreComponentsLabel: isHindi ? "मुख्य उपप्रणाली घटक (Core Components)" : "Core Subsystem Components",
          components: isHindi ? [
            { name: "नागरिक एसओएस पोर्टल", desc: "नागरिकों को तुरंत दुर्घटनाओं, पानी के भराव या आग का संकेत देने के लिए एक उत्तरदायी पोर्टल प्रदान करता है।" },
            { name: "एसओपी कार्यप्रवाह स्वचालन", desc: "स्वचालित खतरा वर्गीकरण के आधार पर सख्त प्रक्रियात्मक दिशानिर्देश लागू करता है।" },
            { name: "विश्वास और प्राथमिकता मानचित्रण", desc: "पुलिस, अग्नि या ईएमएस दस्तों को प्राथमिकता देने और तैनात करने के लिए वर्गीकरण संभाव्यता भार का उपयोग करता है।" }
          ] : [
            { name: "Citizen SOS Portal", desc: "Provides a responsive portal for citizens to immediately signal accidents, crowd surges, water logging, or fires, pinpointing precise coordinates." },
            { name: "SOP Workflow Automation", desc: "Applies rigid procedural guidelines (e.g. routing ambulance units, requesting towing, extending traffic signals) based on automated threat classification." },
            { name: "Confidence & Triage Mapping", desc: "Uses classification probability weights to prioritize dispatches and deploy police, fire, or EMS squads." }
          ],
          pipelineLabel: isHindi ? "वास्तुकला डेटा पाइपलाइन" : "Architectural Data Pipeline",
          pipeline: isHindi ? [
            "नागरिक एसओएस/एआई ट्रिगर अंतर्ग्रहण",
            "प्राथमिकता मैट्रिक्स वर्गीकरण",
            "एसओपी प्रेषण कार्यप्रवाह निर्माण",
            "प्रथम प्रतिक्रियाकर्ता तैनाती पाश"
          ] : [
            "Citizen SOS / AI Trigger Ingestion",
            "Priority Matrix Classification",
            "SOP Dispatch Workflow generation",
            "First Responder Deployment Loop"
          ],
          techStackLabel: isHindi ? "सबसिस्टम तकनीक स्टैक" : "Subsystem Tech Stack",
          techStack: "SOP Heuristic Engines, Automated Priority Triage, Centralized Emergency Dispatches.",
          diagnosticLabel: isHindi ? "नैदानिक प्रणाली सत्यापन: सामान्य। कोई डेटा रुकावट या पाइपलाइन रिसाव नहीं।" : "Diagnostic System Verification: Nominal. No data blockages or pipeline leakages."
        };
      case "iot":
        return {
          title: isHindi ? "आईओटी सेंसर ग्रिड और सिग्नल एक्चुएटर्स" : "IoT Sensor Grid & Signal Actuators",
          icon: <Sliders className="w-5 h-5 text-amber-400 animate-pulse" />,
          status: isHindi ? "आईओटी ग्रिड सिंक्रनाइज़" : "IoT Grid Synced",
          version: "IoT-MQTT-v11.4",
          realWorldContext: isHindi ? "एनएच-24 हाइड्रोमीटर, मेट्रो एक्यूआई नोड्स, जेआईआईटी ध्वनिकी" : "NH-24 Hydrometers, Metro AQI nodes, JIIT Acoustics, Stellar Park junctions",
          description: isHindi 
            ? "यातायात बत्तियों को नियंत्रित करता है और सेक्टर 62 में वितरित पर्यावरण और वाहन सेंसर से डेटा एकत्र करता है।"
            : "Controls physical actuators (traffic lights) and ingests continuous telemetry from environmental and vehicular sensors distributed across Sector 62.",
          mandateLabel: isHindi ? "परिचालन जनादेश (Operational Mandate)" : "Operational Mandate",
          coreComponentsLabel: isHindi ? "मुख्य उपप्रणाली घटक (Core Components)" : "Core Subsystem Components",
          components: isHindi ? [
            { name: "यातायात प्रकाश सिग्नल नियंत्रक", desc: "लाइव कैमरा मूल्यों का उपयोग करके कतारों पर नज़र रखता है और सिग्नल चक्रों को गतिशील रूप से समायोजित करता है।" },
            { name: "शहरी टेलीमेट्री नोड्स", desc: "महत्वपूर्ण मापदंडों की जांच करता है: जल स्तर (बाढ़ सुरक्षा), वायु गुणवत्ता सूचकांक (AQI), और शोर प्रदूषण।" },
            { name: "आपातकालीन ओवरराइड एक्चुएटर", desc: "ऑपरेटरों को आपातकालीन स्थिति में सिग्नल को जबरन हरा या लाल करने की अनुमति देता है।" }
          ] : [
            { name: "RL-Traffic Light Signal Controller", desc: "Monitors lane queues using live camera values and dynamically adjusts signal cycles based on automated reward feedback." },
            { name: "Urban Telemetry Nodes", desc: "Continuously checks critical parameters: Water level (underpass flood protection), Air Quality Index (AQI), acoustic decibels (noise pollution), and traffic flow gun rates." },
            { name: "Actuator State Overrides", desc: "Provides emergency overrides for operators to forcefully turn signals GREEN or RED during priority dispatches." }
          ],
          pipelineLabel: isHindi ? "वास्तुकला डेटा पाइपलाइन" : "Architectural Data Pipeline",
          pipeline: isHindi ? [
            "भौतिक आईओटी सेंसर टेलीमेट्री",
            "एमक्यूटीटी अंतर्ग्रहण ब्रिज",
            "आरएल सिग्नल अनुकूलन लूप",
            "एक्चुएटर राज्य परिवर्तन"
          ] : [
            "Physical IoT Sensor Telemetry",
            "MQTT Ingestion Bridge",
            "RL Signal Optimization Loop",
            "Physical Actuator State Write"
          ],
          techStackLabel: isHindi ? "सबसिस्टम तकनीक स्टैक" : "Subsystem Tech Stack",
          techStack: "Heuristic-RL Engine, MQTT Broker Protocols, Virtual Telemetry Generators.",
          diagnosticLabel: isHindi ? "नैदानिक प्रणाली सत्यापन: सामान्य। कोई डेटा रुकावट या पाइपलाइन रिसाव नहीं।" : "Diagnostic System Verification: Nominal. No data blockages or pipeline leakages."
        };
      case "gpt":
        return {
          title: isHindi ? "सिटीजीपीटी कमान सह-पायलट और स्थानिक आरएजी" : "CityGPT Command Copilot & Spatial RAG",
          icon: <Bot className="w-5 h-5 text-emerald-400 animate-pulse" />,
          status: isHindi ? "सह-पायलट संचालित" : "Copilot Operational",
          version: "CityGPT-LLM-v1.5",
          realWorldContext: isHindi ? "केंद्रीय सुरक्षा अभियान केंद्र कॉपायलट कोर" : "Central Security Operations Center Copilot Core",
          description: isHindi 
            ? "एक एआई-संचालित सामरिक सह-पायलट जो सुरक्षा अधिकारियों को स्थानिक डेटाबेस से पूछताछ करने, सक्रिय एसओपी पुनर्प्राप्त करने और ड्रोन भेजने में मदद करता है।"
            : "An AI-powered tactical copilot designed to help security officers query spatial databases, retrieve active SOP checklists, draft alert notices, and dispatch drone resources.",
          mandateLabel: isHindi ? "परिचालन जनादेश (Operational Mandate)" : "Operational Mandate",
          coreComponentsLabel: isHindi ? "मुख्य उपप्रणाली घटक (Core Components)" : "Core Subsystem Components",
          components: isHindi ? [
            { name: "प्राकृतिक भाषा स्थानिक प्रश्न", desc: "अधिकारियों को स्थानिक गणना का उपयोग करके निश्चित दूरी के भीतर तत्वों को खोजने में सक्षम बनाता है।" },
            { name: "आरएजी एसओपी ज्ञानकोष", desc: "मानक सुरक्षा प्रोटोकॉल और अग्नि सुरक्षा नियमों की त्वरित खोज और निष्कर्षण की अनुमति देता है।" },
            { name: "कॉपायलट स्वचालन ब्रिज", desc: "स्मार्ट सिटी कंट्रोल कोर से सीधे जुड़ा हुआ है, जिससे अधिकारी बातचीत के जरिए ड्रोन दस्ता भेज सकते हैं।" }
          ] : [
            { name: "Natural Language Spatial Queries", desc: "Enables officers to query elements within certain distances (e.g. 'find all online drones within 1km of Fortis hospital') using spatial computations." },
            { name: "RAG SOP Knowledge Base", desc: "Allows instant search and extraction of standard municipal manuals, fire safety regulations, and security protocols." },
            { name: "Copilot Automation Bridge", desc: "Directly connected to the smart city control core, allowing officers to dispatch drone squads directly via conversational text prompts." }
          ],
          pipelineLabel: isHindi ? "वास्तुकला डेटा पाइपलाइन" : "Architectural Data Pipeline",
          pipeline: isHindi ? [
            "ऑपरेटर संवादात्मक शीघ्र",
            "सिटीजीपीटी आरएजी प्रोसेसिंग इंजन",
            "स्थानिक डेटाबेस संगणना",
            "कोर नियंत्रण कार्रवाई निष्पादन"
          ] : [
            "Officer Conversational Prompt",
            "CityGPT RAG Processing Engine",
            "Spatial Database Computations",
            "Core Control Action Execution"
          ],
          techStackLabel: isHindi ? "सबसिस्टम तकनीक स्टैक" : "Subsystem Tech Stack",
          techStack: "Gemini 2.5 LLM, Vector Embeddings, Custom Spatial Distance Parsers, SOP Document Store.",
          diagnosticLabel: isHindi ? "नैदानिक प्रणाली सत्यापन: सामान्य। कोई डेटा रुकावट या पाइपलाइन रिसाव नहीं।" : "Diagnostic System Verification: Nominal. No data blockages or pipeline leakages."
        };
      case "manual":
        return {
          title: isHindi ? "सुरक्षा कमान संचालन नियमावली" : "Security Command Operations Manual",
          icon: <BookOpen className="w-5 h-5 text-red-500 animate-pulse" />,
          status: isHindi ? "मैनुअल अनुक्रमित" : "Manual Indexed",
          version: "Ops-Manual-v4.2",
          realWorldContext: isHindi ? "आधिकारिक परिचालन निर्देशिका, नोएडा सेक्टर 62" : "Official Operational Directory, Noida Sector 62",
          description: isHindi 
            ? "मंच की सभी तकनीकी और व्यावहारिक क्षमताओं के लिए एक एकीकृत, खोजी और संवादात्मक मार्गदर्शिका प्रदान करता है।"
            : "Provides a unified, searchable, and interactive operational guide for all core systems, telemetry layers, and manual overrides.",
          mandateLabel: isHindi ? "परिचालन जनादेश (Operational Mandate)" : "Operational Mandate",
          coreComponentsLabel: isHindi ? "मुख्य उपप्रणाली घटक (Core Components)" : "Core Subsystem Components",
          components: isHindi ? [
            { name: "अनुक्रमित खोज इंजन", desc: "खतरे के वर्गीकरण और प्रणाली नियंत्रणों पर त्वरित खोज परिणामों को सक्षम बनाता है।" },
            { name: "बहुभाषी अनुवाद ग्रिड", desc: "सभी परिचालन और नैदानिक मार्गदर्शिकाओं का अंग्रेजी और हिंदी में त्वरित अनुवाद।" },
            { name: "त्वरित सामरिक शब्दावली", desc: "सुरक्षा अधिकारियों के उपयोग के लिए कमान केंद्र की एआई और नेटवर्क शब्दावली का सारांश।" }
          ] : [
            { name: "Indexed Search Engine", desc: "Enables instant search queries across control guidelines, drone maneuvers, and emergency checklists." },
            { name: "Bilingual Translation Grid", desc: "Provides quick and precise transition between English and Hindi for operational clarity during emergency dispatches." },
            { name: "Tactical Glossary", desc: "Synthesizes advanced AI, GNN, and computer vision terminologies used in Metropolis Shield operations." }
          ],
          pipelineLabel: isHindi ? "वास्तुकला डेटा पाइपलाइन" : "Architectural Data Pipeline",
          pipeline: isHindi ? [
            "खोज क्वेरी इनपुट",
            "श्रेणी फ़िल्टर सक्रियण",
            "बहुभाषी शब्दकोश अनुवाद",
            "मंच परिचालन निर्देशिका प्रदर्शन"
          ] : [
            "Search Query Ingestion",
            "Category Filter Application",
            "Bilingual Dictionary Translation",
            "Platform Operations Directory Display"
          ],
          techStackLabel: isHindi ? "सबसिस्टम तकनीक स्टैक" : "Subsystem Tech Stack",
          techStack: "React 18+, Lucide React Vector Icons, Tailwind Dynamic Theme Engine.",
          diagnosticLabel: isHindi ? "नैदानिक प्रणाली सत्यापन: सामान्य। मार्गदर्शिका सुसंगत रूप से लोड की गई है।" : "Diagnostic System Verification: Nominal. Reference guide successfully loaded."
        };
      default:
        return {
          title: isHindi ? "संचालन बहीखाता और सुरक्षा ऑडिटिंग" : "Operations Ledger & Cryptographic Auditing",
          icon: <History className="w-5 h-5 text-slate-400 animate-pulse" />,
          status: isHindi ? "ऑडिट मोड सक्रिय" : "Audit Mode Active",
          version: "Sec-Audit-v9.0",
          realWorldContext: isHindi ? "अपरिवर्तनीय नगर निगम सुरक्षा रिकॉर्ड बही, नोएडा सेक्टर 62" : "Immutable Municipal Security Record Ledger, Noida Sector 62",
          description: isHindi 
            ? "जवाबदेही के लिए सभी कार्यों, ड्रोन उड़ानों और ऑपरेटर ओवरराइड्स का एक सुसंगत, क्रमिक रिकॉर्ड बनाए रखता है।"
            : "Maintains a persistent, sequential record of all actions, telemetry anomalies, drone flights, and manual overrides for accountability.",
          mandateLabel: isHindi ? "परिचालन जनादेश (Operational Mandate)" : "Operational Mandate",
          coreComponentsLabel: isHindi ? "मुख्य उपप्रणाली घटक (Core Components)" : "Core Subsystem Components",
          components: isHindi ? [
            { name: "अनुक्रमिक लेखा परीक्षा रिकॉर्डिंग", desc: "किसी भी महत्वपूर्ण घटना, नागरिक एसओएस अपलोड, या मैन्युअल ओवरराइड्स को लॉग करता है।" },
            { name: "विसंगति गंभीरता स्तर", desc: "त्वरित फोरेंसिक के लिए सटीक टाइमस्टैम्प के साथ लॉग इवेंट्स को गतिशील रूप से चिह्नित करता है।" },
            { name: "क्रिप्टोग्राफिक ईमानदारी ट्रेस", desc: "सत्यापित ऑपरेटर आईडी और सत्र पहचानकर्ता प्रदान करता है ताकि यह सुनिश्चित हो सके कि ऑडिट रिकॉर्ड बदले नहीं जा सकते।" }
          ] : [
            { name: "Sequential Audit Recording", desc: "Logs any critical events, citizen SOS uploads, signal override requests, or automated AI classifications." },
            { name: "Anomalous Severity Levels", desc: "Flags log events dynamically (INFO, WARNING, CRITICAL, ACTION) with precise timestamps for quick forensics." },
            { name: "Cryptographic Integrity Trace", desc: "Provides verified operator IDs, session identifiers, and status tags to guarantee audit records cannot be altered." }
          ],
          pipelineLabel: isHindi ? "वास्तुकला डेटा पाइपलाइन" : "Architectural Data Pipeline",
          pipeline: isHindi ? [
            "सिस्टम क्रिया या सेंसर ट्रिगर",
            "केंद्रीय बहीखाता अंतर्ग्रहण",
            "अपरिवर्तनीय बहीखाता लेखन पाश",
            "लेखा परीक्षा रेंडर बोर्ड"
          ] : [
            "System Action or Sensor Trigger",
            "Central Ledger Buffer Ingestion",
            "Persistent Audit Write Loop",
            "Immutable Ledger Render Board"
          ],
          techStackLabel: isHindi ? "सबसिस्टम तकनीक स्टैक" : "Subsystem Tech Stack",
          techStack: "Persistent Operations Buffer, ISO Timestamp Mapping, Multi-tier Severity Taggers.",
          diagnosticLabel: isHindi ? "नैदानिक प्रणाली सत्यापन: सामान्य। कोई डेटा रुकावट या पाइपलाइन रिसाव नहीं।" : "Diagnostic System Verification: Nominal. No data blockages or pipeline leakages."
        };
    }
  };

  const details = getSubsystemDetails();

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0, y: -15 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -15 }}
        className="bg-[#0b0c10] border border-red-500/30 rounded-xl p-5 text-slate-300 text-xs shadow-2xl relative overflow-hidden mb-4"
      >
        {/* Background glow effects */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/5 rounded-full filter blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-cyan-500/5 rounded-full filter blur-3xl pointer-events-none" />

        {/* Header bar */}
        <div className="flex items-start justify-between border-b border-white/10 pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-red-950/25 border border-red-500/20 rounded-xl">
              {details.icon}
            </div>
            <div>
              <div className="text-[10px] font-mono text-red-400 font-bold tracking-widest uppercase">
                {isHindi ? "मेट्रोपोलिस शील्ड // उपप्रणाली ब्लूप्रिंट" : "Metropolis Shield // Subsystem Blueprint"}
              </div>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
                {details.title}
                <span className="text-[9px] bg-red-500/10 text-red-400 border border-red-500/20 px-1.5 py-0.2 rounded font-mono font-normal lowercase">
                  {details.version}
                </span>
              </h4>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col text-right font-mono text-[9px] text-slate-500">
              <span>{isHindi ? "स्थिति:" : "STATUS:"} <b className="text-emerald-400">{details.status}</b></span>
              <span>{isHindi ? "भू-संदर्भ:" : "GEO-CONTEXT:"} <b className="text-zinc-300">{details.realWorldContext}</b></span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-white/5 rounded-lg text-slate-400 hover:text-white cursor-pointer transition-colors border border-white/5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Content body split */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Left Description Column */}
          <div className="md:col-span-7 space-y-4">
            <div>
              <span className="text-[10px] text-slate-500 font-mono block uppercase mb-1">{details.mandateLabel}</span>
              <p className="text-zinc-300 leading-relaxed font-sans text-xs">
                {details.description}
              </p>
            </div>

            {/* Subcomponents breakdown */}
            <div className="space-y-3">
              <span className="text-[10px] text-slate-500 font-mono block uppercase">{details.coreComponentsLabel}</span>
              <div className="grid grid-cols-1 gap-2.5">
                {details.components.map((comp, i) => (
                  <div key={i} className="bg-black/40 border border-white/5 rounded-lg p-2.5 flex gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white text-[11px] block">{comp.name}</strong>
                      <span className="text-zinc-400 text-[10px] leading-relaxed block">{comp.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Pipeline/Architecture Column */}
          <div className="md:col-span-5 flex flex-col gap-4 bg-black/35 border border-white/5 rounded-xl p-4">
            {/* Tech Stack Info */}
            <div className="border-b border-white/5 pb-2.5">
              <span className="text-[10px] text-slate-500 font-mono block uppercase mb-1">{details.techStackLabel}</span>
              <div className="flex items-center gap-1.5 font-mono text-[10px] text-cyan-400">
                <Server className="w-3.5 h-3.5 shrink-0" />
                <span>{details.techStack}</span>
              </div>
            </div>

            {/* Flowchart Schematic */}
            <div className="flex-1 flex flex-col justify-between">
              <span className="text-[10px] text-slate-500 font-mono block uppercase mb-2">{details.pipelineLabel}</span>
              <div className="flex flex-col gap-2">
                {details.pipeline.map((step, idx) => (
                  <React.Fragment key={idx}>
                    <div className="bg-[#0e0f14] border border-white/10 rounded-lg py-1.5 px-3 flex items-center justify-between text-[11px] font-mono">
                      <div className="flex items-center gap-2">
                        <span className="bg-red-500/15 text-red-400 font-bold w-4 h-4 rounded-full flex items-center justify-center text-[9px] border border-red-500/25">
                          {idx + 1}
                        </span>
                        <span className="text-slate-200">{step}</span>
                      </div>
                      <Zap className="w-3.5 h-3.5 text-yellow-500 animate-pulse" />
                    </div>
                    {idx < details.pipeline.length - 1 && (
                      <div className="flex justify-center my-0.2">
                        <Workflow className="w-3.5 h-3.5 text-zinc-600 animate-pulse" />
                      </div>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Diagnostic Verification Status */}
            <div className="bg-emerald-950/10 border border-emerald-500/20 rounded-lg p-2.5 flex items-center gap-2 text-[10px] font-mono text-emerald-400 mt-2">
              <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{details.diagnosticLabel}</span>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
