import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { CityState, Location } from "../types";

interface CityMapProps {
  cityState: CityState;
  selectedIncidentId: string | null;
  onSelectIncident: (id: string | null) => void;
  spatialQueryCenter: Location | null;
  setSpatialQueryCenter: (loc: Location | null) => void;
  spatialQueryResult: any;
  setSpatialQueryResult: (res: any) => void;
}

/**
 * Create a clean, high-visibility dot icon for a civic case based on severity and status.
 */
const getCaseDotIcon = (severity: string, status?: string) => {
  const normStatus = String(status || "").toUpperCase();
  if (normStatus === "RESOLVED" || normStatus === "VERIFIED" || normStatus === "CLOSED") {
    return L.divIcon({
      className: "custom-div-icon",
      html: `
        <div class="relative flex items-center justify-center w-7 h-7 cursor-pointer">
          <div class="w-4 h-4 rounded-full bg-emerald-500 border-2 border-white shadow-lg flex items-center justify-center">
            <span class="text-[8px] font-bold text-white leading-none">✓</span>
          </div>
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });
  }

  const isCritical = severity === "Critical";
  const isHigh = severity === "High";
  const dotColor = isCritical
    ? "bg-red-500 shadow-red-500/60"
    : isHigh
    ? "bg-amber-500 shadow-amber-500/60"
    : "bg-cyan-400 shadow-cyan-400/60";
  const ringColor = isCritical
    ? "bg-red-500/40"
    : isHigh
    ? "bg-amber-500/35"
    : "bg-cyan-400/35";

  return L.divIcon({
    className: "custom-div-icon",
    html: `
      <div class="relative flex items-center justify-center w-7 h-7 cursor-pointer">
        ${isCritical || isHigh ? `<span class="absolute w-6 h-6 rounded-full ${ringColor} animate-ping"></span>` : ""}
        <span class="relative w-4 h-4 rounded-full ${dotColor} border-2 border-white shadow-lg"></span>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
};

export default function CityMap({
  cityState,
  selectedIncidentId,
  onSelectIncident,
  spatialQueryCenter,
  setSpatialQueryCenter,
  spatialQueryResult,
  setSpatialQueryResult,
}: CityMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapInstance = useRef<L.Map | null>(null);
  const queryCircleLayer = useRef<L.Circle | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());

  const [radiusMeters, setRadiusMeters] = useState(1000);
  const [spatialQueryType, setSpatialQueryType] = useState<"NEAREST_STATION" | "INCIDENTS_WITHIN_RADIUS">("INCIDENTS_WITHIN_RADIUS");
  const [activeMapTab, setActiveMapTab] = useState<"spots" | "postgis">("spots");
  const activeMapTabRef = useRef(activeMapTab);
  useEffect(() => {
    activeMapTabRef.current = activeMapTab;
  }, [activeMapTab]);

  // Run spatial query against server PostGIS simulation
  const executeSpatialQuery = async (loc: Location, type: string, radius: number) => {
    try {
      const response = await fetch("/api/city/spatial-query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          queryType: type,
          radiusMeters: radius,
          referenceLocation: loc,
        }),
      });
      const data = await response.json();
      setSpatialQueryResult(data);
    } catch (e) {
      console.error("Spatial query failed:", e);
    }
  };

  // Initialize Leaflet 2D Map
  useEffect(() => {
    if (!mapRef.current) return;

    if (leafletMapInstance.current) {
      leafletMapInstance.current.invalidateSize();
      return;
    }

    const map = L.map(mapRef.current, {
      zoomControl: false,
      attributionControl: true,
    }).setView([28.6273, 77.3725], 14);

    const osmStandard = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    const osmHot = L.tileLayer("https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png", {
      maxZoom: 19,
      subdomains: "abc",
      attribution: "&copy; OpenStreetMap contributors, Humanitarian OpenStreetMap Team",
    });

    const esriSatellite = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      {
        maxZoom: 18,
        attribution: "Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye",
      }
    );

    let switchedToFallback = false;
    osmStandard.on("tileerror", () => {
      if (!switchedToFallback) {
        switchedToFallback = true;
        map.removeLayer(osmStandard);
        osmHot.addTo(map);
      }
    });

    L.control.layers(
      {
        "OpenStreetMap": osmStandard,
        "OSM Humanitarian": osmHot,
        "Satellite": esriSatellite,
      },
      undefined,
      { position: "topright" }
    ).addTo(map);

    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.control.scale({ position: "bottomright", imperial: false }).addTo(map);

    map.on("click", (e) => {
      if (activeMapTabRef.current === "postgis") {
        setSpatialQueryCenter({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    });

    leafletMapInstance.current = map;

    const timer1 = setTimeout(() => leafletMapInstance.current?.invalidateSize(), 150);
    const timer2 = setTimeout(() => leafletMapInstance.current?.invalidateSize(), 500);

    const resizeObserver = new ResizeObserver(() => {
      leafletMapInstance.current?.invalidateSize();
    });
    resizeObserver.observe(mapRef.current);

    const handleResize = () => {
      leafletMapInstance.current?.invalidateSize();
    };
    window.addEventListener("resize", handleResize);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      resizeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
      map.remove();
      leafletMapInstance.current = null;
    };
  }, []);

  // Render ONLY important case dots (no connecting lines, no clutter)
  useEffect(() => {
    const map = leafletMapInstance.current;
    if (!map) return;

    // Remove existing case markers (keep tile layer & optional spatial circle)
    markersRef.current.forEach((marker) => map.removeLayer(marker));
    markersRef.current.clear();

    cityState.incidents.forEach((inc) => {
      const lat = Number(inc.location?.lat);
      const lng = Number(inc.location?.lng);
      if (isNaN(lat) || isNaN(lng) || !lat || !lng) return;

      const effectiveStatus = String((inc as any).caseStatus || inc.status || "REPORTED");
      const normStatus = effectiveStatus.toUpperCase();
      const statusBadgeClass =
        normStatus === "RESOLVED" || normStatus === "VERIFIED" || normStatus === "CLOSED"
          ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
          : normStatus === "DISPATCHED"
          ? "bg-purple-500/20 text-purple-400 border-purple-500/30"
          : normStatus === "IN_PROGRESS"
          ? "bg-amber-500/20 text-amber-400 border-amber-500/30"
          : "bg-red-500/20 text-red-400 border-red-500/30";

      const severityBadgeClass =
        inc.severity === "Critical"
          ? "bg-red-500/20 text-red-400"
          : inc.severity === "High"
          ? "bg-amber-500/20 text-amber-400"
          : "bg-cyan-500/20 text-cyan-300";

      const navUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
      const caseId = (inc as any).caseId || inc.id;
      const reportedAt = inc.timestamp ? new Date(inc.timestamp).toLocaleString() : "";

      const marker = L.marker([lat, lng], {
        icon: getCaseDotIcon(inc.severity, effectiveStatus),
      }).addTo(map);

      const popupHtml = `
        <div class="p-2.5 font-sans w-64 bg-zinc-950 text-white rounded-xl border border-zinc-800">
          <div class="flex items-start justify-between gap-2 border-b border-zinc-800 pb-2">
            <div class="min-w-0">
              <div class="text-[10px] font-mono text-cyan-400 font-bold">${caseId}</div>
              <div class="font-bold text-white text-xs truncate">${inc.type}</div>
            </div>
            <div class="flex flex-col items-end gap-1 shrink-0">
              <span class="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border uppercase ${statusBadgeClass}">${effectiveStatus.replace(/_/g, " ")}</span>
              <span class="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded uppercase ${severityBadgeClass}">${inc.severity}</span>
            </div>
          </div>

          <p class="text-[11px] text-zinc-300 mt-2 leading-relaxed line-clamp-3">${inc.description || "No description provided."}</p>

          <div class="text-[10px] text-zinc-400 font-mono mt-2 space-y-1 bg-zinc-900/90 p-2 rounded-lg border border-zinc-800/80">
            <div><strong class="text-zinc-200">Location:</strong> ${lat.toFixed(4)}, ${lng.toFixed(4)}</div>
            ${(inc as any).wardZone ? `<div><strong class="text-zinc-200">Ward:</strong> ${(inc as any).wardZone}</div>` : ""}
            ${(inc as any).department ? `<div><strong class="text-zinc-200">Dept:</strong> ${(inc as any).department}</div>` : ""}
            ${(inc as any).assignedTeam ? `<div><strong class="text-zinc-200">Squad:</strong> ${(inc as any).assignedTeam}</div>` : ""}
            ${reportedAt ? `<div><strong class="text-zinc-200">Reported:</strong> ${reportedAt}</div>` : ""}
          </div>

          <div class="flex gap-1.5 mt-2.5">
            <button
              type="button"
              data-open-case="${inc.id}"
              style="flex: 1; padding: 7px 10px; background: #0284c7; color: #ffffff; font-weight: bold; font-size: 11px; border-radius: 8px; border: none; cursor: pointer;"
            >
              Case Details
            </button>
            <a
              href="${navUrl}"
              target="_blank"
              rel="noopener noreferrer"
              style="padding: 7px 10px; background: #059669; color: #ffffff; font-weight: bold; font-size: 11px; border-radius: 8px; text-decoration: none; display: inline-flex; align-items: center; justify-content: center;"
            >
              Navigate
            </a>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml, { maxWidth: 280 });

      marker.on("popupopen", () => {
        const btn = document.querySelector(`[data-open-case="${inc.id}"]`);
        if (btn) {
          btn.addEventListener("click", () => onSelectIncident(inc.id));
        }
      });

      markersRef.current.set(inc.id, marker);
    });

    if (selectedIncidentId) {
      const targetMarker = markersRef.current.get(selectedIncidentId);
      const selected = cityState.incidents.find((i) => i.id === selectedIncidentId);
      if (selected?.location) {
        const sLat = Number(selected.location.lat);
        const sLng = Number(selected.location.lng);
        if (!isNaN(sLat) && !isNaN(sLng)) {
          map.setView([sLat, sLng], 15, { animate: true });
          targetMarker?.openPopup();
        }
      }
    }
  }, [cityState.incidents, selectedIncidentId]);

  // Sync PostGIS query buffer ring on map
  useEffect(() => {
    const map = leafletMapInstance.current;
    if (!map) return;

    if (queryCircleLayer.current) {
      map.removeLayer(queryCircleLayer.current);
      queryCircleLayer.current = null;
    }

    if (spatialQueryCenter) {
      queryCircleLayer.current = L.circle([spatialQueryCenter.lat, spatialQueryCenter.lng], {
        radius: radiusMeters,
        color: "#10b981",
        fillColor: "#10b981",
        fillOpacity: 0.1,
        weight: 1.5,
        dashArray: "4, 4",
      }).addTo(map);

      map.panTo([spatialQueryCenter.lat, spatialQueryCenter.lng]);
      executeSpatialQuery(spatialQueryCenter, spatialQueryType, radiusMeters);
    }
  }, [spatialQueryCenter, radiusMeters, spatialQueryType]);

  return (
    <div className="relative w-full h-full min-h-[380px] rounded-xl overflow-hidden border border-zinc-800/80 bg-zinc-950 flex flex-col md:flex-row">
      {/* Leaflet 2D Map Container */}
      <div className="flex-1 min-h-[380px] relative flex flex-col">
        {/* Top-left Leaflet Badge & Case Count */}
        <div className="absolute top-3 left-3 z-[999] bg-zinc-950/90 backdrop-blur border border-zinc-800 px-3 py-1.5 rounded-lg shadow-lg flex items-center gap-2 text-[11px] font-mono pointer-events-auto">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          <span className="text-zinc-200 font-semibold">Leaflet 2D Case Map</span>
          <span className="text-zinc-500">|</span>
          <span className="text-cyan-400 font-bold">{cityState.incidents.length} Cases</span>
        </div>

        {/* Bottom-left Legend */}
        <div className="hidden sm:flex absolute bottom-3 left-3 z-[999] bg-zinc-950/90 backdrop-blur border border-zinc-800 px-3 py-1.5 rounded-lg shadow-lg items-center gap-3 text-[10px] font-mono text-zinc-300 pointer-events-auto">
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500 border border-white" /> Critical</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500 border border-white" /> High</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-cyan-400 border border-white" /> Standard</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border border-white" /> Resolved</span>
        </div>

        <div
          ref={mapRef}
          style={{ width: "100%", height: "480px", minHeight: "480px" }}
          className="flex-1 w-full h-full"
        />
      </div>

      {/* Side Panel: Case Dots Directory & Spatial Query */}
      <div className="w-full md:w-80 bg-zinc-900 border-t md:border-t-0 md:border-l border-zinc-800/80 p-4 flex flex-col gap-3 text-xs overflow-y-auto">
        <div className="flex bg-zinc-950 p-1 rounded-xl border border-zinc-800 gap-1 font-mono text-[10px]">
          <button
            onClick={() => setActiveMapTab("spots")}
            className={`flex-1 py-1.5 rounded-lg font-bold transition cursor-pointer ${
              activeMapTab === "spots" ? "bg-blue-600 text-white shadow" : "text-zinc-500 hover:text-white"
            }`}
          >
            📍 Case Locations ({cityState.incidents.length})
          </button>
          <button
            onClick={() => setActiveMapTab("postgis")}
            className={`flex-1 py-1.5 rounded-lg font-bold transition cursor-pointer ${
              activeMapTab === "postgis" ? "bg-emerald-600 text-white shadow" : "text-zinc-500 hover:text-white"
            }`}
          >
            🔍 Radius Search
          </button>
        </div>

        {activeMapTab === "spots" && (
          <div className="flex-1 flex flex-col gap-2 min-h-[300px]">
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-[400px] scrollbar-thin">
              {cityState.incidents.length === 0 ? (
                <div className="text-center py-10 text-zinc-500 font-mono text-[11px]">
                  No cases with locations reported yet.
                </div>
              ) : (
                cityState.incidents.map((inc) => {
                  const effectiveStatus = String((inc as any).caseStatus || inc.status || "REPORTED");
                  const lat = Number(inc.location?.lat) || 28.6273;
                  const lng = Number(inc.location?.lng) || 77.3725;
                  const isSelected = selectedIncidentId === inc.id;

                  return (
                    <div
                      key={inc.id}
                      onClick={() => {
                        const marker = markersRef.current.get(inc.id);
                        if (leafletMapInstance.current) {
                          leafletMapInstance.current.setView([lat, lng], 15, { animate: true });
                          marker?.openPopup();
                        }
                      }}
                      className={`p-2.5 rounded-xl border transition-all space-y-1.5 cursor-pointer ${
                        isSelected
                          ? "bg-blue-950/40 border-blue-500/80 shadow-md shadow-blue-500/20"
                          : "bg-zinc-950/80 hover:bg-zinc-950 border-zinc-800/80 hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white text-[11px] truncate">{inc.type}</span>
                        <span
                          className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded uppercase shrink-0 ${
                            effectiveStatus === "RESOLVED" || effectiveStatus === "Resolved"
                              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                              : effectiveStatus === "DISPATCHED" || effectiveStatus === "Dispatched"
                              ? "bg-purple-500/20 text-purple-400 border border-purple-500/30"
                              : effectiveStatus === "IN_PROGRESS"
                              ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                              : "bg-red-500/20 text-red-400 border border-red-500/30"
                          }`}
                        >
                          {effectiveStatus.replace(/_/g, " ")}
                        </span>
                      </div>
                      <p className="text-[10px] text-zinc-400 line-clamp-2">{inc.description}</p>
                      <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500 pt-1">
                        <span>{lat.toFixed(4)}, {lng.toFixed(4)}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectIncident(inc.id);
                          }}
                          className="text-cyan-400 hover:text-cyan-300 font-bold cursor-pointer"
                        >
                          Details →
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {activeMapTab === "postgis" && (
          <div className="flex-1 flex flex-col gap-2.5 min-h-[300px]">
            <p className="text-zinc-400 leading-relaxed text-[11px]">
              Click any point on the Leaflet map to find cases within a radius.
            </p>
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-[10px] font-mono">
                <span className="text-zinc-400">SEARCH RADIUS</span>
                <span className="text-emerald-400 font-bold">{radiusMeters} meters</span>
              </div>
              <input
                type="range"
                min="300"
                max="3000"
                step="100"
                value={radiusMeters}
                onChange={(e) => setRadiusMeters(Number(e.target.value))}
                className="w-full accent-emerald-500 bg-zinc-950 h-1.5 rounded cursor-pointer mt-1"
              />
            </div>

            <div className="flex-1 flex flex-col min-h-[140px] bg-zinc-950 rounded border border-zinc-800 p-3 mt-1 overflow-y-auto">
              {spatialQueryCenter ? (
                <div className="flex flex-col gap-2 font-mono">
                  <div className="text-[10px] border-b border-zinc-800 pb-1.5">
                    <span className="text-zinc-500">ORIGIN:</span>
                    <span className="text-zinc-200 ml-1.5">
                      {spatialQueryCenter.lat.toFixed(5)}, {spatialQueryCenter.lng.toFixed(5)}
                    </span>
                  </div>
                  {spatialQueryResult?.matches?.length > 0 ? (
                    spatialQueryResult.matches.map((m: any) => (
                      <div
                        key={m.id}
                        className="p-1.5 rounded bg-zinc-900 border border-zinc-800/80 flex justify-between items-center cursor-pointer hover:border-zinc-700"
                        onClick={() => onSelectIncident(m.id)}
                      >
                        <span className="text-zinc-200 truncate pr-2">{m.type} ({m.id})</span>
                        <span className="text-emerald-400 shrink-0">{m.distanceMeters}m</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-zinc-500 text-[10px] text-center py-2">No cases in radius.</div>
                  )}
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center text-zinc-500 gap-2 font-mono">
                  <span>● STANDBY</span>
                  <span className="text-[10px] leading-relaxed max-w-[160px]">
                    Click on the map to search nearby cases.
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
