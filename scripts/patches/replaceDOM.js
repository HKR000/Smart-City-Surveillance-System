import fs from 'fs';
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const domRegex = /return \([\s\S]*?\/\* VIEW 1: HOME PAGE \*\//;

const newDOM = `return (
    <div 
      className={\`min-h-screen text-slate-100 flex font-sans transition-all duration-300 \${
        highContrast ? "bg-black" : "bg-[#030712]"
      }\`}
      style={{ fontSize: \`\${textScale * 14}px\` }}
      id="main-sc-frame-canvas"
    >
      
      {/* 1. SIDEBAR NAVIGATION */}
      <aside className={\`\${mobileMenuOpen ? 'flex absolute inset-y-0 left-0 z-50 w-64' : 'hidden md:flex md:w-20 lg:w-64'} flex-col bg-slate-950 border-r border-white/10 transition-all duration-300 shadow-2xl\`}>
        <div className="flex items-center gap-3 p-4 border-b border-white/10 h-[72px]">
          <div className="bg-blue-600 p-2.5 rounded-xl text-white shadow-lg shadow-blue-500/20 shrink-0">
            <Shield className="w-5 h-5 animate-pulse" />
          </div>
          <div className={\`flex-col \${!mobileMenuOpen ? 'md:hidden lg:flex' : 'flex'}\`}>
            <h1 className="font-display font-extrabold text-sm tracking-wider text-white uppercase leading-none">
              {isHindi ? "नोएडा स्मार्ट" : "Noida Smart"}
            </h1>
            <span className="text-[9px] font-mono text-zinc-500 uppercase mt-1">
              Sector-62 AI Hub
            </span>
          </div>
          {mobileMenuOpen && (
            <button onClick={() => setMobileMenuOpen(false)} className="ml-auto p-2 text-zinc-400 hover:text-white md:hidden">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto py-4 flex flex-col gap-2 px-3 scrollbar-hide">
          <div className={\`text-[10px] font-mono text-zinc-500 uppercase font-bold px-3 mb-1 \${!mobileMenuOpen ? 'md:hidden lg:block' : 'block'}\`}>
            {isHindi ? "मुख्य मेनू" : "Main Menu"}
          </div>
          {navTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => { handleTabChange(tab.id); setMobileMenuOpen(false); }}
              className={\`flex items-center gap-3 px-3 py-3 rounded-xl transition-all cursor-pointer font-display uppercase tracking-wide \${
                activeTab === tab.id
                  ? "bg-blue-600 text-white font-bold shadow-md shadow-blue-600/10"
                  : "text-zinc-400 hover:bg-white/5 hover:text-white"
              }\`}
              title={isHindi ? tab.labelHi : tab.labelEn}
            >
              <div className="shrink-0">{tab.icon}</div>
              <span className={\`text-xs \${!mobileMenuOpen ? 'md:hidden lg:inline' : 'inline'}\`}>
                {isHindi ? tab.labelHi : tab.labelEn}
              </span>
            </button>
          ))}
          
          <div className={\`text-[10px] font-mono text-zinc-500 uppercase font-bold px-3 mt-6 mb-1 \${!mobileMenuOpen ? 'md:hidden lg:block' : 'block'}\`}>
            {isHindi ? "अन्य" : "Others"}
          </div>
          {bottomTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => { handleTabChange(tab.id); setMobileMenuOpen(false); }}
              className={\`flex items-center gap-3 px-3 py-3 rounded-xl transition-all cursor-pointer font-display uppercase tracking-wide \${
                activeTab === tab.id
                  ? "bg-slate-800 text-white font-bold"
                  : "text-zinc-400 hover:bg-white/5 hover:text-white"
              }\`}
              title={isHindi ? tab.labelHi : tab.labelEn}
            >
              <div className="shrink-0">{tab.icon}</div>
              <span className={\`text-xs \${!mobileMenuOpen ? 'md:hidden lg:inline' : 'inline'}\`}>
                {isHindi ? tab.labelHi : tab.labelEn}
              </span>
            </button>
          ))}
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* 2. TOP HEADER */}
        <header className="bg-slate-950/85 backdrop-blur-md border-b border-white/10 px-4 md:px-6 h-[72px] flex items-center justify-between shrink-0 z-40">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setMobileMenuOpen(true)} 
              className="md:hidden p-2 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden md:flex items-center gap-2.5">
              <span className="text-blue-500 font-extrabold uppercase text-[11px] font-mono">SYSTEM PATH //</span>
              <span className="text-white uppercase font-bold tracking-wider text-[11px] font-mono">{activeTab}</span>
              <span className="text-zinc-600 text-[11px] font-mono">/</span>
              <span className="text-zinc-400 uppercase font-semibold text-[11px] font-mono hidden sm:inline">sector_62_noida_mainframe</span>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            {/* Global Search Box */}
            <div className="relative hidden sm:block w-48 xl:w-56">
              <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-zinc-500" />
              <input
                type="text"
                placeholder={isHindi ? "खोजें..." : "Global Search..."}
                className="w-full bg-slate-900 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500/40 font-sans"
                value={globalSearch}
                onChange={(e) => handleGlobalSearch(e.target.value)}
              />
              {/* Dropdown search results */}
              {showSearchDropdown && searchResults.length > 0 && (
                <div className="absolute top-9 left-0 right-0 bg-slate-950 border border-white/15 rounded-xl p-1.5 shadow-2xl z-50 text-[11px] font-mono divide-y divide-white/5">
                  {searchResults.map((res, idx) => (
                    <div
                      key={idx}
                      onClick={() => handleSelectSearchResult(res)}
                      className="p-2 hover:bg-white/5 cursor-pointer text-zinc-300 hover:text-white"
                    >
                      {res}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Language Toggle buttons */}
            <div className="bg-[#0b0c10] border border-white/10 rounded-lg p-0.5 flex items-center shrink-0">
              <button
                onClick={() => changeLanguage("en")}
                className={\`px-2 py-1 rounded text-[9px] font-mono font-extrabold transition-all cursor-pointer \${
                  language === "en" ? "bg-blue-600 text-white" : "text-zinc-500"
                }\`}
              >
                EN
              </button>
              <button
                onClick={() => changeLanguage("hi")}
                className={\`px-2 py-1 rounded text-[9px] font-mono font-extrabold transition-all cursor-pointer \${
                  language === "hi" ? "bg-blue-600 text-white" : "text-zinc-500"
                }\`}
              >
                HI
              </button>
            </div>

            {/* Notifications Trigger */}
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 hover:bg-white/5 rounded-lg text-zinc-400 hover:text-white cursor-pointer relative shrink-0 border border-white/5"
              title="System Alert Broadcasts"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500 animate-ping" />
            </button>

            {/* High Contrast eye toggle */}
            <button
              onClick={() => setHighContrast(!highContrast)}
              className={\`p-2 rounded-lg cursor-pointer border shrink-0 \${
                highContrast ? "bg-blue-600/10 border-blue-500 text-blue-400" : "bg-transparent border-white/5 text-zinc-400 hover:text-white"
              }\`}
              title="High Contrast Toggle"
            >
              <Eye className="w-4 h-4" />
            </button>

            {/* Logout */}
            <button
              onClick={handleLogout}
              className="bg-red-950/20 hover:bg-red-900/60 border border-red-500/30 text-red-400 p-2 rounded-lg shrink-0 cursor-pointer transition-colors"
              title={isHindi ? "लॉग आउट" : "LOG OUT"}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* 3. SUB-BAR: METRIC LEDGERS */}
        <div className="bg-[#070a14] border-b border-white/5 py-2.5 px-4 md:px-6 flex items-center justify-end gap-4 font-mono text-[11px] text-zinc-400 shrink-0">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded-lg border border-white/5">
              <Clock className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
              <span className="text-white font-bold">{timeStr || "00:00:00"}</span>
            </div>

            <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded-lg border border-white/5">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span>ALERTS: <strong className="text-white">{activeIncidents.length}</strong></span>
            </div>

            <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded-lg border border-white/5">
              <CloudSun className="w-3.5 h-3.5 text-amber-400" />
              <span>{cityState.weather.temp}°C Sunny</span>
            </div>
          </div>
        </div>

        {/* 4. MAIN WORKSPACE */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-8 w-full flex flex-col relative bg-transparent scrollbar-hide">
          
          {/* VIEW 1: HOME PAGE */`;

content = content.replace(domRegex, newDOM);

fs.writeFileSync('src/App.tsx', content);
