import fs from 'fs';
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const anchor = `        {/* VIEW 1: HOME PAGE */`;

const replacement = `        {/* VIEW 1: HOME PAGE */}
        {activeTab === "home" && (
          <SmartHome onNavigate={handleTabChange} language={language} />
        )}

        {/* VIEW 2: DASHBOARD */}
        {activeTab === "dashboard" && (
          <SmartDashboard 
            cityState={cityState} 
            onNavigate={handleTabChange} 
            language={language}
            onTriggerQuickAction={handleTriggerQuickAction}
          />
        )}

        {/* VIEW 3: CITY MAP (Leaflet 2D / Three 3D) */}
        {activeTab === "map" && (
          <div className="flex-1 flex flex-col gap-5 bg-slate-900/40 backdrop-blur-sm border border-white/10 p-5 rounded-2xl">
            {/* Map Header Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-3">
              <div>
                <h2 className="text-base font-bold font-display text-white">
                  {isHindi ? "नोएडा जीआईएस डिजिटल ट्विन हब" : "GIS Digital Twin Commands"}
                </h2>
                <p className="text-[11px] text-zinc-500 font-mono mt-0.5">
                  Sector-62 interactive GIS map displaying real-time transport overlays and dispatch vectors.
                </p>
              </div>

              {/* View mode toggle */}
              <div className="flex bg-slate-950 p-1 rounded-xl border border-white/10 gap-1 text-[11px] font-mono">
                <button
                  onClick={() => setViewMode("2D")}
                  className={\`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 \${
                    viewMode === "2D" ? "bg-blue-600 text-white font-bold" : "text-zinc-400 hover:text-white"
                  }\`}
                >
                  <Map className="w-3.5 h-3.5" /> 2D GIS Map
                </button>
                <button
                  onClick={() => setViewMode("3D")}
                  className={\`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 \${
                    viewMode === "3D" ? "bg-blue-600 text-white font-bold" : "text-zinc-400 hover:text-white"
                  }\`}
                >
                  <Box className="w-3.5 h-3.5" /> 3D Digital Twin
                </button>
              </div>
            </div>

            {/* Simulated Live Broadcast notice overlay */}
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 text-[11px] font-mono text-blue-300 flex items-center gap-2">
              <Sparkles className="w-4 h-4 animate-spin text-blue-400" />
              <span><strong>Operational Note:</strong> Hover on schools, hospitals, or roads inside the live digital twin to view dynamic congestion indexes.</span>
            </div>

            {/* Map Window Container */}
            <div className="h-[480px] w-full rounded-2xl border border-white/10 overflow-hidden relative bg-black/45 shadow-inner">
              {viewMode === "2D" ? (
                <CityMap
                  cityState={cityState}
                  selectedIncidentId={selectedIncidentId}
                  onSelectIncident={handleSelectIncident}
                  spatialQueryCenter={spatialQueryCenter}
                  setSpatialQueryCenter={setSpatialQueryCenter}
                  spatialQueryResult={spatialQueryResult}
                  setSpatialQueryResult={setSpatialQueryResult}
                />
              ) : (
                <ThreeTwin
                  cityState={cityState}
                  selectedIncidentId={selectedIncidentId}
                  onSelectIncident={handleSelectIncident}
                />
              )}
            </div>

            {/* Mini Log feeds */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mt-2">
              <div className="md:col-span-8 bg-black/30 p-4 border border-white/5 rounded-xl space-y-2.5">
                <div className="text-[10px] font-mono text-zinc-500 uppercase font-bold border-b border-white/5 pb-1.5">
                  🛡️ Real-Time incident feeds & SOP controls
                </div>
                {activeIncidents.length === 0 ? (
                  <div className="text-center py-4 text-[11px] text-zinc-500 font-mono">
                    ✅ SECURE ENVIRONMENT: ZERO OUTSTANDING STREET INCIDENTS
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-[120px] overflow-y-auto font-mono text-[11px]">
                    {activeIncidents.map(inc => (
                      <div key={inc.id} className="p-2 bg-[#0d0f18] rounded border border-white/5 flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                          <span className="text-white font-bold">{inc.type}</span>
                          <span className="text-zinc-500 text-[9px]">ID: {inc.id}</span>
                        </div>
                        <button
                          onClick={() => handleResolveIncident(inc.id)}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2 py-0.5 rounded text-[10px] uppercase"
                        >
                          Resolve
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="md:col-span-4 bg-black/30 p-4 border border-white/5 rounded-xl flex flex-col h-[180px] overflow-hidden">
                <div className="text-[10px] font-mono text-zinc-500 uppercase font-bold border-b border-white/5 pb-1.5 mb-1">
                  📡 Telemetry Pipeline Logs
                </div>
                <div className="flex-1 overflow-hidden">
                  <EventStream />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 4: SERVICES / CITIZEN SERVICES SUBMODULES */}
        {activeTab === "services" && (
          <SmartModules
            cityState={cityState}
            activeSubModule={activeSubModule}
            setActiveSubModule={setActiveSubModule}
            fetchCityState={fetchCityState}
            addAuditLog={addAuditLog}
            onResolveIncident={handleResolveIncident}
            spatialQueryCenter={spatialQueryCenter}
            setSpatialQueryCenter={setSpatialQueryCenter}
            onSelectIncident={handleSelectIncident}
            selectedIncidentId={selectedIncidentId}
            language={language}
          />
        )}

        {/* VIEW 5: ANALYTICS */}
        {activeTab === "analytics" && (
          <SmartAnalytics language={language} />
        )}

        {/* VIEW 6: CITIZEN PORTAL */}
        {activeTab === "citizen-portal" && (
          <SmartCitizenPortal 
            language={language} 
            onAddIncident={handleCitizenAddIncident}
            addAuditLog={addAuditLog}
          />
        )}
`;

content = content.replace(anchor, replacement);
fs.writeFileSync('src/App.tsx', content);
