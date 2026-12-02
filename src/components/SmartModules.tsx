import React, { useState } from "react";
import { motion } from "motion/react";
import { 
  Car, 
  HeartPulse, 
  Zap, 
  Droplet, 
  Wind, 
  ShieldAlert, 
  Tv, 
  Cpu, 
  Activity, 
  Sliders, 
  Workflow, 
  CheckCircle,
  Radio
} from "lucide-react";
import { CityState, Incident } from "../types";

// Import existing highly functional sub-components
import CCTVPanel from "./CCTVPanel";
import DroneCommand from "./DroneCommand";
import SignalController from "./SignalController";
import ReportDrawer from "./ReportDrawer";

interface SmartModulesProps {
  cityState: CityState;
  activeSubModule: string;
  setActiveSubModule: (sub: string) => void;
  fetchCityState: () => void;
  addAuditLog: (type: "INFO" | "WARNING" | "CRITICAL" | "ACTION", message: string) => void;
  onResolveIncident: (id: string) => void;
  spatialQueryCenter: any;
  setSpatialQueryCenter: (center: any) => void;
  onSelectIncident: (id: string | null) => void;
  selectedIncidentId: string | null;
  language: "en" | "hi";
}

export default function SmartModules({
  cityState,
  activeSubModule,
  setActiveSubModule,
  fetchCityState,
  addAuditLog,
  onResolveIncident,
  spatialQueryCenter,
  setSpatialQueryCenter,
  onSelectIncident,
  selectedIncidentId,
  language
}: SmartModulesProps) {
  const isHindi = language === "hi";

  const subModules = [
    { id: "transport", titleEn: "Transport & Transit", titleHi: "यातायात और परिवहन", icon: <Car className="w-4 h-4" /> },
    { id: "healthcare", titleEn: "Healthcare & Beds", titleHi: "स्वास्थ्य और चिकित्सा", icon: <HeartPulse className="w-4 h-4" /> },
    { id: "energy", titleEn: "Smart Energy Grid", titleHi: "ऊर्जा ग्रिड", icon: <Zap className="w-4 h-4" /> },
    { id: "water", titleEn: "Water Treatment", titleHi: "जल प्रबंधन", icon: <Droplet className="w-4 h-4" /> },
    { id: "environment", titleEn: "Environment & AQI", titleHi: "पर्यावरण और वायु", icon: <Wind className="w-4 h-4" /> },
    { id: "emergency", titleEn: "Emergency Matrix", titleHi: "आपातकालीन मैट्रिक्स", icon: <ShieldAlert className="w-4 h-4" /> }
  ];

  // Energy & Water stats variables
  const solarGen = 840; // kW
  const solarEfficiency = "94.2%";
  const waterPurity = "98.4%";
  const activeReservoir = "Sector 62 Storage Tank B";

  return (
    <div className="space-y-6" id="smart-modules-panel">
      {/* Dynamic Submodule Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-white/5 pb-4 gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold font-display text-white">
            {isHindi ? "विशिष्ट नगर निगम मॉड्यूल" : "Municipal Sector Modules"}
          </h2>
          <p className="text-zinc-400 text-xs md:text-sm font-sans mt-0.5">
            {isHindi 
              ? "परिवहन नियंत्रण, स्वास्थ्य प्रणाली, बिजली ग्रिड, और सुरक्षा SOP मैट्रिक्स का अनुकूलन करें।" 
              : "Optimize individual urban sectors. Monitor active signal intersections, hospital wards, leakages, and drone orbits."}
          </p>
        </div>

        {/* Horizontal tabs */}
        <div className="flex flex-wrap bg-slate-950/60 p-1 rounded-xl border border-white/10 gap-1 font-mono text-xs">
          {subModules.map((sub) => (
            <button
              key={sub.id}
              onClick={() => setActiveSubModule(sub.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all cursor-pointer ${
                activeSubModule === sub.id ? "bg-blue-600 text-white font-bold" : "text-zinc-400 hover:text-white"
              }`}
            >
              {sub.icon}
              <span>{isHindi ? sub.titleHi : sub.titleEn}</span>
            </button>
          ))}
        </div>
      </div>

      {/* RENDER ACTIVE MODULE CONTENT */}

      {/* 1. TRANSPORT */}
      {activeSubModule === "transport" && (
        <div className="space-y-6" id="transport-module-view">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Noida intersections traffic signals */}
            <div className="lg:col-span-5 flex flex-col">
              <SignalController intersections={cityState.intersections} onRefresh={fetchCityState} />
            </div>
            {/* Speed limits and road speed gauges */}
            <div className="lg:col-span-7 bg-[#080808] border border-white/10 p-5 rounded-2xl flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <span className="text-xs font-mono font-bold text-white uppercase flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-blue-400" /> NOIDA SECTOR-62 SPEED MONITORING
                </span>
                <span className="text-[10px] text-zinc-500 font-mono">Real-time Telemetry</span>
              </div>
              <div className="space-y-3">
                {cityState.roads.map((road) => (
                  <div key={road.id} className="bg-black/30 p-4 border border-white/5 rounded-xl space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-white font-bold">{road.name}</span>
                      <span className="text-zinc-500 font-mono text-[10px]">{road.id}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-mono py-1">
                      <div className="bg-slate-950 p-2 rounded-lg">
                        <div className="text-zinc-500 text-[9px] uppercase">Speed Limit</div>
                        <div className="text-white font-bold">{road.speedLimit} km/h</div>
                      </div>
                      <div className="bg-slate-950 p-2 rounded-lg">
                        <div className="text-zinc-500 text-[9px] uppercase">Current Speed</div>
                        <div className="text-white font-bold">{road.currentSpeed} km/h</div>
                      </div>
                      <div className="bg-slate-950 p-2 rounded-lg">
                        <div className="text-zinc-500 text-[9px] uppercase">Congestion</div>
                        <div className={`font-bold ${road.congestion > 50 ? "text-red-400" : "text-emerald-400"}`}>
                          {road.congestion}%
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. HEALTHCARE */}
      {activeSubModule === "healthcare" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" id="healthcare-module-view">
          {cityState.stations.filter(s => s.type === "Hospital").map((hosp) => (
            <div key={hosp.id} className="bg-slate-900/40 backdrop-blur-sm border border-white/10 rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-pink-500/10 text-pink-400 border border-pink-500/25 rounded-xl">
                    <HeartPulse className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold font-display text-white">{hosp.name}</h3>
                    <p className="text-[10px] font-mono text-zinc-500">Node ID: {hosp.id}</p>
                  </div>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase ${
                  hosp.status === "Operational" ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"
                }`}>
                  {hosp.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 py-1 font-mono text-[11px] text-center">
                <div className="bg-black/30 p-2 rounded-xl">
                  <span className="text-zinc-500 text-[9px] uppercase block mb-1">Ambulances available</span>
                  <span className="text-white font-bold text-lg">{hosp.availableVehicles} / {hosp.totalVehicles}</span>
                </div>
                <div className="bg-black/30 p-2 rounded-xl">
                  <span className="text-zinc-500 text-[9px] uppercase block mb-1">Trauma beds free</span>
                  <span className="text-emerald-400 font-bold text-lg">34 beds</span>
                </div>
              </div>

              <button
                onClick={() => {
                  addAuditLog("ACTION", `Dispatched healthcare telemetry refresh to ${hosp.name}`);
                  alert("Hospital notified. Standby vehicle check successfully scheduled.");
                }}
                className="w-full bg-pink-600/10 hover:bg-pink-600 text-pink-400 hover:text-white border border-pink-500/20 hover:border-pink-500 py-2 rounded-xl text-xs font-mono font-bold uppercase cursor-pointer transition-all"
              >
                Sync Hospital Resources
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 3. ENERGY */}
      {activeSubModule === "energy" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="energy-module-view">
          <div className="lg:col-span-6 bg-slate-900/40 border border-white/10 rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-yellow-400" /> Pradhan Mantri Solar Integration Grid
            </h3>
            <p className="text-zinc-400 text-xs leading-relaxed">
              Reshaping Sector-62 power networks. 45% of commuter and commercial blocks are fully integrated into real-time photovoltaic arrays.
            </p>
            <div className="grid grid-cols-2 gap-4 font-mono text-xs pt-2">
              <div className="bg-black/40 p-3 rounded-xl border border-white/5">
                <span className="text-zinc-500 block mb-1">Peak Solar Generation:</span>
                <span className="text-white font-bold text-lg">{solarGen} kW</span>
              </div>
              <div className="bg-black/40 p-3 rounded-xl border border-white/5">
                <span className="text-zinc-500 block mb-1">Conversion Efficiency:</span>
                <span className="text-emerald-400 font-bold text-lg">{solarEfficiency}</span>
              </div>
            </div>
            <button
              onClick={() => {
                addAuditLog("ACTION", "Noida Solar Solar array optimization routine completed successfully.");
                alert("Solar Arrays Optimized! Grid power storage capacity adjusted.");
              }}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2 rounded-xl text-xs font-mono font-bold uppercase transition-colors cursor-pointer"
            >
              Optimize Photovoltaic Yield
            </button>
          </div>

          <div className="lg:col-span-6 bg-slate-900/40 border border-white/10 rounded-2xl p-6 flex flex-col justify-between">
            <h3 className="text-sm font-bold font-display text-white">Smart Battery Reservoirs</h3>
            <div className="space-y-3 my-4">
              <div className="w-full bg-black/40 p-3 rounded-xl border border-white/5 space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-zinc-400">Sector 62 Battery Array A</span>
                  <span className="text-emerald-400 font-bold">92% Charged</span>
                </div>
                <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                  <div className="bg-emerald-500 h-full w-[92%]" />
                </div>
              </div>
              <div className="w-full bg-black/40 p-3 rounded-xl border border-white/5 space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-zinc-400">Metro Hub Array B</span>
                  <span className="text-emerald-400 font-bold">85% Charged</span>
                </div>
                <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                  <div className="bg-emerald-500 h-full w-[85%]" />
                </div>
              </div>
            </div>
            <p className="text-[10px] text-zinc-500 font-mono">
              ⚡ Connected to automated municipal load-shedding safeguards. Active backup power SLA of 32 hours verified.
            </p>
          </div>
        </div>
      )}

      {/* 4. WATER */}
      {activeSubModule === "water" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="water-module-view">
          <div className="lg:col-span-5 bg-slate-900/40 border border-white/10 rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
              <Droplet className="w-5 h-5 text-cyan-400" /> Municipal Water Quality Node
            </h3>
            <p className="text-zinc-400 text-xs leading-relaxed">
              Monitoring Noida Sector-62 central supply reservoirs for chemical balances, heavy metals, and pipe pressures.
            </p>
            <div className="bg-black/30 p-4 border border-white/5 rounded-xl space-y-2 text-xs font-mono">
              <div className="flex justify-between">
                <span>Active Reservoir:</span>
                <span className="text-white font-bold">{activeReservoir}</span>
              </div>
              <div className="flex justify-between">
                <span>Chemical Purity:</span>
                <span className="text-emerald-400 font-bold">{waterPurity}</span>
              </div>
              <div className="flex justify-between">
                <span>Flow Volume:</span>
                <span className="text-white">12,450 Liters/min</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-slate-900/40 border border-white/10 rounded-2xl p-6 flex flex-col justify-between">
            <h3 className="text-sm font-bold font-display text-white">Water Grid Pressure Alarms</h3>
            <div className="space-y-3 py-4">
              <div className="flex items-center justify-between p-3 bg-black/40 border border-white/5 rounded-xl text-xs font-mono">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-white">Valve Block 4 - spine Road</span>
                </div>
                <span className="text-zinc-400">Normal (3.2 Bar)</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-black/40 border border-white/5 rounded-xl text-xs font-mono">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-white">Underpass Flow Valve B</span>
                </div>
                <span className="text-zinc-400">Normal (2.8 Bar)</span>
              </div>
            </div>
            <button
              onClick={() => {
                addAuditLog("ACTION", "Municipal pressure safety check successfully triggered.");
                alert("Valve pressures synchronized! Standard levels maintained.");
              }}
              className="w-full bg-cyan-600 hover:bg-cyan-500 text-white py-2 rounded-xl text-xs font-mono font-bold uppercase transition-colors cursor-pointer"
            >
              Perform Water Pressure Test
            </button>
          </div>
        </div>
      )}

      {/* 5. ENVIRONMENT */}
      {activeSubModule === "environment" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="environment-module-view">
          {/* Reuse standard sensors list in a nice format */}
          <div className="lg:col-span-7 bg-[#080808] border border-white/10 p-5 rounded-2xl flex flex-col gap-4">
            <span className="text-xs font-mono font-bold text-white flex items-center gap-1.5 uppercase border-b border-white/5 pb-2">
              <Wind className="w-4 h-4 text-emerald-400" /> Noida Smart Environmental Grid Nodes
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {cityState.sensors.map((sens) => (
                <div key={sens.id} className="bg-black/30 p-3.5 border border-white/5 rounded-xl space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-white font-bold">{sens.name}</span>
                    <span className="text-[10px] text-zinc-500 font-mono">{sens.id}</span>
                  </div>
                  <div className="text-xl font-bold font-mono text-white">
                    {sens.value} <span className="text-xs text-zinc-500 font-normal">{sens.unit}</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px] font-mono border-t border-white/5 pt-1.5">
                    <span className="text-zinc-500">Node Type: {sens.type}</span>
                    <span className={`px-1 rounded text-[8px] font-bold ${
                      sens.status === "Critical" ? "bg-red-500/15 text-red-400" : "bg-emerald-500/15 text-emerald-400"
                    }`}>
                      {sens.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-900/40 border border-white/10 rounded-2xl p-6 flex flex-col justify-between">
            <h3 className="text-sm font-bold font-display text-white">Automated Misting & Fogging</h3>
            <p className="text-zinc-400 text-xs leading-relaxed my-3">
              When Noida AQI exceeds 120 points, the central command matrix automatically deploys municipal water misting trucks and drones to settle dust.
            </p>
            <button
              onClick={() => {
                addAuditLog("ACTION", "Misting drones manually dispatched to Sector-62 underpass.");
                alert("Misting Drones Dispatched! AQI misting triggers set.");
              }}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 rounded-xl text-xs font-mono font-bold uppercase transition-colors cursor-pointer"
            >
              Deploy Misting Drones
            </button>
          </div>
        </div>
      )}

      {/* 6. EMERGENCY MATRIX */}
      {activeSubModule === "emergency" && (
        <div className="space-y-6" id="emergency-module-view">
          {/* Horizontal Split: Drone Command Panel & CCTV Wall Panel */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Drone Command Panel */}
            <div className="xl:col-span-6 bg-slate-900/40 border border-white/10 rounded-2xl p-1 overflow-hidden flex flex-col min-h-[460px]">
              <DroneCommand 
                cityState={cityState} 
                onRefresh={fetchCityState} 
                addAuditLog={addAuditLog} 
              />
            </div>

            {/* YOLO CCTV Panel */}
            <div className="xl:col-span-6 bg-slate-900/40 border border-white/10 rounded-2xl p-5 flex flex-col min-h-[460px]">
              <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-4">
                <span className="text-xs font-mono font-bold text-white uppercase flex items-center gap-1.5">
                  <Tv className="w-4 h-4 text-emerald-400 animate-pulse" /> Citizen On-Spot Video Evidence Wall
                </span>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 px-2 py-0.5 rounded font-mono font-bold">
                  REAL GROUND TRUTH
                </span>
              </div>
              <div className="flex-1 overflow-y-auto">
                <CCTVPanel 
                  cityState={cityState} 
                  onRefresh={fetchCityState} 
                  onSelectCoordinates={(loc) => {
                    setSpatialQueryCenter(loc);
                    alert(`Coordinates geolocated: ${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`);
                  }} 
                />
              </div>
            </div>
          </div>

          {/* SOP Dispatch Controls */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Report SOS Drawer */}
            <div className="xl:col-span-4 bg-slate-900/40 border border-white/10 rounded-2xl p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2.5 border-b border-white/5 pb-3">
                <div className="bg-red-500/10 p-2 rounded-lg text-red-500 border border-red-500/20">
                  <Radio className="w-4 h-4 animate-pulse" />
                </div>
                <div>
                  <span className="text-xs font-bold text-white uppercase tracking-wider font-display">SOS Portal</span>
                  <p className="text-[9px] text-zinc-500 font-mono">Trigger and log municipal alerts</p>
                </div>
              </div>
              <ReportDrawer 
                onSuccess={() => {
                  fetchCityState();
                  addAuditLog("WARNING", "New SOS threat reported via Emergency SOP Center.");
                }} 
                spatialQueryCenter={spatialQueryCenter} 
              />
            </div>

            {/* SOP Steps Grid */}
            <div className="xl:col-span-8 bg-slate-900/40 border border-white/10 rounded-2xl p-5 flex flex-col gap-4">
              <span className="text-xs font-mono font-bold text-zinc-400 uppercase flex items-center gap-1.5 border-b border-white/5 pb-2">
                <Workflow className="w-4 h-4 text-blue-400" /> Active Emergency SOP Dispatch Triage
              </span>
              <div className="space-y-3 overflow-y-auto max-h-[300px]">
                {cityState.incidents.map((inc) => (
                  <div key={inc.id} className={`p-4 rounded-xl border flex flex-col gap-2 bg-black/20 ${
                    inc.status === "Resolved" ? "border-emerald-500/20 opacity-70" : "border-white/5"
                  }`}>
                    <div className="flex justify-between items-center border-b border-white/5 pb-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className={`w-2 h-2 rounded-full ${inc.status === "Resolved" ? "bg-emerald-500" : "bg-red-500 animate-pulse"}`} />
                        <span className="font-bold text-white uppercase">{inc.type}</span>
                        <span className="text-[10px] font-mono text-zinc-500">ID: {inc.id}</span>
                      </div>
                      <span className="text-[10px] font-mono text-zinc-500">{inc.timestamp.substring(11, 19)}</span>
                    </div>
                    <p className="text-zinc-400 text-xs">{inc.description}</p>
                    {inc.sopStep && (
                      <div className="bg-red-950/10 border border-red-500/20 rounded p-2 text-[10px] font-mono text-red-400">
                        <strong>Active SOP Step:</strong> {inc.sopStep}
                      </div>
                    )}
                    {inc.status !== "Resolved" && (
                      <button
                        onClick={() => onResolveIncident(inc.id)}
                        className="self-end bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] px-3 py-1 rounded font-mono uppercase cursor-pointer"
                      >
                        Resolve Incident
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
