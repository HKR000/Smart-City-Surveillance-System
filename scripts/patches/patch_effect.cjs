const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const newHandleTabChange = `  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
  };

  useEffect(() => {
    const allAllowedTabs = [...navTabs, ...bottomTabs].map(t => t.id);
    if (!allAllowedTabs.includes(activeTab)) {
      setActiveTab("home");
    }
  }, [userRole, activeTab, navTabs, bottomTabs]);`;

const fixedHandleTabChange = `  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
  };

  // Redirect if role changes and active tab is no longer allowed
  useEffect(() => {
    const adminOnlyTabs = ["dashboard", "map", "services", "analytics", "phone-camera", "profile"];
    if (userRole === "citizen" && adminOnlyTabs.includes(activeTab)) {
      setActiveTab("home");
    }
  }, [userRole, activeTab]);`;

code = code.replace(newHandleTabChange, fixedHandleTabChange);
fs.writeFileSync('src/App.tsx', code);
