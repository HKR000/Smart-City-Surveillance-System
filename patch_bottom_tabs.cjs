const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const oldBottomTabs = `  const bottomTabs = [
    {
      id: "about",
      icon: <Info className="w-4 h-4" />,
      labelEn: "About",
      labelHi: "के बारे में",
    },
    {
      id: "contact",
      icon: <Phone className="w-4 h-4" />,
      labelEn: "Contact",
      labelHi: "संपर्क",
    },
    {
      id: "profile",
      icon: <Settings className="w-4 h-4" />,
      labelEn: "Profile",
      labelHi: "प्रोफ़ाइल",
    },
  ];`;

const newBottomTabs = `  const bottomTabs = [
    {
      id: "about",
      icon: <Info className="w-4 h-4" />,
      labelEn: "About",
      labelHi: "के बारे में",
      roles: ["admin", "citizen"]
    },
    {
      id: "contact",
      icon: <Phone className="w-4 h-4" />,
      labelEn: "Contact",
      labelHi: "संपर्क",
      roles: ["admin", "citizen"]
    },
    {
      id: "profile",
      icon: <Settings className="w-4 h-4" />,
      labelEn: "Profile",
      labelHi: "प्रोफ़ाइल",
      roles: ["admin"]
    },
  ].filter(tab => tab.roles.includes(userRole));`;

code = code.replace(oldBottomTabs, newBottomTabs);

// Let's also add an effect to redirect if the current activeTab is not allowed.
const oldHandleTabChange = `  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
  };`;

const newHandleTabChange = `  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
  };

  useEffect(() => {
    const allAllowedTabs = [...navTabs, ...bottomTabs].map(t => t.id);
    if (!allAllowedTabs.includes(activeTab)) {
      setActiveTab("home");
    }
  }, [userRole, activeTab, navTabs, bottomTabs]);`;

code = code.replace(oldHandleTabChange, newHandleTabChange);

fs.writeFileSync('src/App.tsx', code);
