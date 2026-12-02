const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Add userRole state
code = code.replace(
  `  const [viewMode, setViewMode] = useState<"2D" | "3D">("2D");`,
  `  const [viewMode, setViewMode] = useState<"2D" | "3D">("2D");\n  const [userRole, setUserRole] = useState<"admin" | "citizen">("citizen");`
);

// 2. Modify navTabs definition to include roles
const oldNavTabs = `  const navTabs = [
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
  ];`;

const newNavTabs = `  const navTabs = [
    {
      id: "home",
      icon: <Home className="w-4 h-4" />,
      labelEn: "Home",
      labelHi: "मुख्य पृष्ठ",
      roles: ["admin", "citizen"]
    },
    {
      id: "dashboard",
      icon: <LayoutDashboard className="w-4 h-4" />,
      labelEn: "Dashboard",
      labelHi: "डैशबोर्ड",
      roles: ["admin"]
    },
    {
      id: "map",
      icon: <Map className="w-4 h-4" />,
      labelEn: "City Map",
      labelHi: "शहर का नक्शा",
      roles: ["admin"]
    },
    {
      id: "services",
      icon: <Layers className="w-4 h-4" />,
      labelEn: "Services",
      labelHi: "सेवाएं",
      roles: ["admin"]
    },
    {
      id: "analytics",
      icon: <Activity className="w-4 h-4" />,
      labelEn: "Analytics",
      labelHi: "विश्लेषण",
      roles: ["admin"]
    },
    {
      id: "citizen-portal",
      icon: <Users className="w-4 h-4" />,
      labelEn: "Citizen Portal",
      labelHi: "नागरिक पोर्टल",
      roles: ["admin", "citizen"]
    },
    {
      id: "ai-assistant",
      icon: <Bot className="w-4 h-4" />,
      labelEn: "AI Assistant",
      labelHi: "एआई सहायक",
      roles: ["admin", "citizen"]
    },
    {
      id: "phone-camera",
      icon: <Smartphone className="w-4 h-4" />,
      labelEn: "Mobile AI Cam",
      labelHi: "एआई मोबाइल कैमरा",
      roles: ["admin"]
    },
  ].filter(tab => tab.roles.includes(userRole));`;

code = code.replace(oldNavTabs, newNavTabs);

fs.writeFileSync('src/App.tsx', code);
