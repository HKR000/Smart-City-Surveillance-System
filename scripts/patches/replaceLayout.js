import fs from 'fs';

let content = fs.readFileSync('src/App.tsx', 'utf-8');

const navTabsRegex = /const navTabs = \[\s*([\s\S]*?)\s*\];/;
const navTabsReplacement = `const navTabs = [
    { id: "home", icon: <Home className="w-4 h-4" />, labelEn: "Home", labelHi: "मुख्य पृष्ठ" },
    { id: "dashboard", icon: <LayoutDashboard className="w-4 h-4" />, labelEn: "Dashboard", labelHi: "डैशबोर्ड" },
    { id: "map", icon: <Map className="w-4 h-4" />, labelEn: "City Map", labelHi: "शहर का नक्शा" },
    { id: "services", icon: <Layers className="w-4 h-4" />, labelEn: "Services", labelHi: "सेवाएं" },
    { id: "analytics", icon: <Activity className="w-4 h-4" />, labelEn: "Analytics", labelHi: "विश्लेषण" },
    { id: "citizen-portal", icon: <Users className="w-4 h-4" />, labelEn: "Citizen Portal", labelHi: "नागरिक पोर्टल" },
    { id: "ai-assistant", icon: <Bot className="w-4 h-4" />, labelEn: "AI Assistant", labelHi: "एआई सहायक" },
    { id: "phone-camera", icon: <Smartphone className="w-4 h-4" />, labelEn: "Mobile AI Cam", labelHi: "एआई मोबाइल कैमरा" }
  ];

  const bottomTabs = [
    { id: "about", icon: <Info className="w-4 h-4" />, labelEn: "About", labelHi: "के बारे में" },
    { id: "contact", icon: <Phone className="w-4 h-4" />, labelEn: "Contact", labelHi: "संपर्क" },
    { id: "profile", icon: <Settings className="w-4 h-4" />, labelEn: "Profile", labelHi: "प्रोफ़ाइल" }
  ];`;

content = content.replace(navTabsRegex, navTabsReplacement);

fs.writeFileSync('src/App.tsx', content);
