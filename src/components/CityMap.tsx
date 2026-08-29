import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { APIProvider, Map, AdvancedMarker, useMap, InfoWindow } from "@vis.gl/react-google-maps";
import { CityState, Location, Incident, IoTSensor, EmergencyStation, Drone } from "../types";


// Google Maps Custom Components
function TrafficLayer() {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    const trafficLayer = new google.maps.TrafficLayer();
    trafficLayer.setMap(map);
    return () => {
      trafficLayer.setMap(null);
    };
  }, [map]);
  return null;
}

function QueryCircle({ center, radius }: { center: { lat: number; lng: number }; radius: number }) {
  const map = useMap();
  const circleRef = useRef<google.maps.Circle | null>(null);

  useEffect(() => {
    if (!map || !center) return;

    if (circleRef.current) {
      circleRef.current.setMap(null);
    }

    circleRef.current = new google.maps.Circle({
      map,
      center,
      radius,
      strokeColor: "#10b981",
      strokeOpacity: 0.8,
      strokeWeight: 1.5,
      fillColor: "#10b981",
      fillOpacity: 0.1,
    });

    map.panTo(center);

    return () => {
      if (circleRef.current) {
        circleRef.current.setMap(null);
      }
    };
  }, [map, center, radius]);

  return null;
}

function RoadPolylines({ roads }: { roads: any[] }) {
  const map = useMap();
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    if (!map) return;

    // Clear previous
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    roads.forEach((road) => {
      let color = "#10b981"; // green
      if (road.congestion > 55) color = "#ef4444"; // red
      else if (road.congestion > 25) color = "#f59e0b"; // amber

      const poly = new google.maps.Polyline({
        path: road.coordinates,
        strokeColor: color,
        strokeOpacity: 0.8,
        strokeWeight: 5,
        map,
      });

      poly.addListener("click", (e: any) => {
        const infoWindow = new google.maps.InfoWindow({
          content: `
            <div style="color: #18181b; font-family: sans-serif; padding: 4px; font-size: 11px; line-height: 1.4;">
              <div style="font-weight: bold; border-bottom: 1px solid #e4e4e7; padding-bottom: 4px; margin-bottom: 4px;">${road.name}</div>
              <div>Speed Limit: <strong>${road.speedLimit} km/h</strong></div>
              <div>Current Speed: <strong>${road.currentSpeed} km/h</strong></div>
              <div style="margin-top: 4px; display: flex; justify-content: space-between; align-items: center; gap: 8px;">
                <span>Congestion:</span>
                <span style="font-weight: bold; color: ${road.congestion > 55 ? '#ef4444' : '#10b981'}">${road.congestion}%</span>
              </div>
            </div>
          `,
          position: e.latLng,
        });
        infoWindow.open(map);
      });

      polylinesRef.current.push(poly);
    });

    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
    };
  }, [map, roads]);

  return null;
}

const darkMapStyles = [
  { elementType: "geometry", stylers: [{ color: "#212121" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#757575" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#212121" }] },
  {
    featureType: "administrative",
    elementType: "geometry",
    stylers: [{ color: "#757575" }, { visibility: "off" }],
  },
  {
    featureType: "road",
    elementType: "geometry.fill",
    stylers: [{ color: "#2c2c2c" }],
  },
  {
    featureType: "road",
    elementType: "labels.text.fill",
    stylers: [{ color: "#8a8a8a" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#3c3c3c" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#000000" }],
  },
];

// Setup Leaflet div icon styles
const getIncidentIcon = (type: string, severity: string) => {
  const pulseColor = severity === "Critical" ? "bg-red-500" : "bg-amber-500";
  const glowColor = severity === "Critical" ? "bg-red-500/40" : "bg-amber-500/40";
  return L.divIcon({
    className: "custom-div-icon",
    html: `
      <div class="relative flex items-center justify-center w-8 h-8">
        <div class="absolute w-8 h-8 rounded-full ${glowColor} animate-ping"></div>
        <div class="w-4.5 h-4.5 rounded-full ${pulseColor} border-2 border-zinc-950 shadow-lg flex items-center justify-center">
          <span class="text-[8px] font-bold text-white">${type[0]}</span>
        </div>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
};

const getStationIcon = (type: string) => {
  let color = "bg-blue-500";
  let letter = "H";
  if (type === "Fire Station") {
    color = "bg-red-600";
    letter = "F";
  } else if (type === "Police Station") {
    color = "bg-yellow-600";
    letter = "P";
  }

  return L.divIcon({
    className: "custom-div-icon",
    html: `
      <div class="w-6 h-6 rounded-md ${color} border border-white/60 shadow-md flex items-center justify-center text-white font-display font-bold text-[10px]">
        ${letter}
      </div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
};

const getDroneIcon = (status: string) => {
  const color = status === "Dispatched" ? "bg-purple-500" : "bg-emerald-500";
  const ripple = status === "Dispatched" ? "animate-pulse" : "";
  return L.divIcon({
    className: "custom-div-icon",
    html: `
      <div class="relative flex items-center justify-center w-6 h-6 ${ripple}">
        <div class="w-5 h-5 rounded-full ${color} border border-zinc-950 flex items-center justify-center shadow-lg">
          <span class="text-[8px] font-mono text-zinc-950 font-bold">▲</span>
        </div>
      </div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
};

const getSensorIcon = (status: string) => {
  let color = "bg-teal-400";
  if (status === "Warning") color = "bg-amber-400";
  if (status === "Critical") color = "bg-rose-500 animate-ping";
  return L.divIcon({
    className: "custom-div-icon",
    html: `
      <div class="w-3 h-3 rounded-full ${color} border border-zinc-900 shadow-md"></div>
    `,
    iconSize: [12, 12],
    iconAnchor: [6, 6],
  });
};

const getCamIcon = (status: string) => {
  const color = status === "Online" ? "bg-cyan-500 animate-pulse" : "bg-zinc-600";
  return L.divIcon({
    className: "custom-div-icon",
    html: `
      <div class="relative flex items-center justify-center w-6 h-6">
        <div class="w-5 h-5 rounded-full ${color} border border-zinc-950 flex items-center justify-center shadow-lg">
          <span class="text-[9px] font-mono text-zinc-950 font-bold">📷</span>
        </div>
      </div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
};

interface CityMapProps {
  cityState: CityState;
  selectedIncidentId?: string | null;
  onSelectIncident: (id: string) => void;
  spatialQueryCenter: Location | null;
  setSpatialQueryCenter: (loc: Location | null) => void;
  spatialQueryResult: any;
  setSpatialQueryResult: (res: any) => void;
}

export default function CityMap({
  cityState,
  selectedIncidentId,
  onSelectIncident,
  spatialQueryCenter,
  setSpatialQueryCenter,
  spatialQueryResult,
  setSpatialQueryResult,
}: CityMapProps) {
  const [apiKey, setApiKey] = useState("");
  const [hasValidKey, setHasValidKey] = useState(false);
  const [isConfigLoaded, setIsConfigLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/config")
      .then(r => r.json())
      .then(data => {
        const key = data.googleMapsApiKey || "";
        setApiKey(key);
        const isValid = Boolean(key) && key !== "YOUR_API_KEY" && key.trim() !== "";
        setHasValidKey(isValid);
        setMapMode(isValid ? "google" : "leaflet");
        setIsConfigLoaded(true);
      })
      .catch(e => {
        console.error("Failed to load config", e);
        setIsConfigLoaded(true);
      });
  }, []);

  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapInstance = useRef<L.Map | null>(null);
  const queryCircleLayer = useRef<L.Circle | null>(null);

  const [radiusMeters, setRadiusMeters] = useState(1000);
  const [spatialQueryType, setSpatialQueryType] = useState<"NEAREST_STATION" | "INCIDENTS_WITHIN_RADIUS">("INCIDENTS_WITHIN_RADIUS");
  
  // Map Provider View Selection
  const [mapMode, setMapMode] = useState<"google" | "leaflet">("leaflet");
  const [showApiKeySetup, setShowApiKeySetup] = useState(false);
  const [activePopup, setActivePopup] = useState<{ type: string; id: string } | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Force Refresh Traffic & Weather via Free APIs
  const handleForceRefresh = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch("/api/city/refresh-traffic", { method: "POST" });
      if (res.ok) {
        console.log("Real-time traffic and weather successfully updated via free APIs!");
      }
    } catch (error) {
      console.error("Failed to force refresh traffic:", error);
    } finally {
      setIsRefreshing(false);
    }
  };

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

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapRef.current || leafletMapInstance.current) return;

    // Center of Sector 62 Noida
    const map = L.map(mapRef.current, {
      zoomControl: false,
      attributionControl: false,
    }).setView([28.6273, 77.3725], 14);

    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      maxZoom: 20,
    }).addTo(map);

    L.control.zoom({ position: "bottomright" }).addTo(map);

    // Click handler for PostGIS spatial queries
    map.on("click", (e) => {
      const clickedLoc = { lat: e.latlng.lat, lng: e.latlng.lng };
      setSpatialQueryCenter(clickedLoc);
    });

    leafletMapInstance.current = map;

    return () => {
      if (leafletMapInstance.current) {
        leafletMapInstance.current.remove();
        leafletMapInstance.current = null;
      }
    };
  }, []);

  // Sync Leaflet markers and routes
  useEffect(() => {
    const map = leafletMapInstance.current;
    if (!map) return;

    // Clear existing transient markers / layers (except tile layer)
    map.eachLayer((layer) => {
      if (!(layer instanceof L.TileLayer) && layer !== queryCircleLayer.current) {
        map.removeLayer(layer);
      }
    });

    // 1. Draw Road Segments (Polylines with Congestion color)
    cityState.roads.forEach((road) => {
      const latlngs = road.coordinates.map((c) => [c.lat, c.lng] as L.LatLngTuple);
      let color = "#10b981"; // green
      if (road.congestion > 55) color = "#ef4444"; // red
      else if (road.congestion > 25) color = "#f59e0b"; // amber

      const polyline = L.polyline(latlngs, {
        color,
        weight: 5,
        opacity: 0.8,
        lineCap: "round",
      }).addTo(map);

      polyline.bindPopup(`
        <div class="p-1 font-sans">
          <div class="font-bold text-zinc-100">${road.name}</div>
          <div class="text-xs text-zinc-400 mt-1">Speed Limit: ${road.speedLimit} km/h</div>
          <div class="text-xs text-zinc-400">Current Speed: ${road.currentSpeed} km/h</div>
          <div class="mt-2 flex items-center justify-between">
            <span class="text-xs font-semibold text-zinc-300">Congestion:</span>
            <span class="text-xs font-bold font-mono px-1.5 py-0.5 rounded ${
              road.congestion > 55 ? "bg-red-500/20 text-red-400" : "bg-emerald-500/20 text-emerald-400"
            }">${road.congestion}%</span>
          </div>
        </div>
      `);
    });

    // 2. Add Stations
    cityState.stations.forEach((station) => {
      L.marker([station.location.lat, station.location.lng], {
        icon: getStationIcon(station.type),
      })
        .addTo(map)
        .bindPopup(`
          <div class="p-1 font-sans">
            <div class="font-bold text-zinc-100">${station.name}</div>
            <div class="text-xs text-zinc-400 mt-0.5">${station.type}</div>
            <div class="text-[11px] text-zinc-500 mt-2">Active Fleet: ${station.availableVehicles}/${station.totalVehicles} units</div>
          </div>
        `);
    });

    // 3. Add IoT Sensors
    cityState.sensors.forEach((sensor) => {
      L.marker([sensor.location.lat, sensor.location.lng], {
        icon: getSensorIcon(sensor.status),
      })
        .addTo(map)
        .bindPopup(`
          <div class="p-1 font-mono text-xs">
            <div class="font-bold text-zinc-100">${sensor.name}</div>
            <div class="text-zinc-400 mt-1">Readout: <span class="text-emerald-400 font-bold">${sensor.value} ${sensor.unit}</span></div>
            <div class="text-zinc-500">Status: ${sensor.status}</div>
          </div>
        `);
    });

    // 4. Add Drones
    cityState.drones.forEach((drone) => {
      L.marker([drone.location.lat, drone.location.lng], {
        icon: getDroneIcon(drone.status),
      })
        .addTo(map)
        .bindPopup(`
          <div class="p-1 font-sans">
            <div class="font-bold text-zinc-100">${drone.name}</div>
            <div class="text-xs text-zinc-400 mt-0.5">Status: <span class="text-purple-400 font-semibold">${drone.status}</span></div>
            <div class="text-xs text-zinc-400 font-mono mt-1">Battery: ${drone.battery}%</div>
          </div>
        `);
    });

    // 5. Add Incidents
    cityState.incidents.forEach((inc) => {
      if (inc.status === "Resolved") return;

      const marker = L.marker([inc.location.lat, inc.location.lng], {
        icon: getIncidentIcon(inc.type, inc.severity),
      }).addTo(map);

      marker.on("click", () => {
        onSelectIncident(inc.id);
      });

      marker.bindPopup(`
        <div class="p-1 font-sans w-56">
          <div class="flex items-center justify-between">
            <span class="font-bold text-zinc-100 text-xs">${inc.type}</span>
            <span class="text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded ${
              inc.severity === "Critical" ? "bg-red-500/20 text-red-400" : "bg-amber-500/20 text-amber-400"
            }">${inc.severity}</span>
          </div>
          <p class="text-xs text-zinc-400 mt-1.5 line-clamp-2">${inc.description}</p>
          <div class="text-[10px] text-zinc-500 font-mono mt-2 flex justify-between">
            <span>Confidence: ${inc.confidence}%</span>
            <span>ID: ${inc.id}</span>
          </div>
        </div>
      `);
    });

    // 6. Add CCTV Cameras
    if (cityState.cctvCameras) {
      cityState.cctvCameras.forEach((cam) => {
        L.marker([cam.location.lat, cam.location.lng], {
          icon: getCamIcon(cam.status),
        })
          .addTo(map)
          .bindPopup(`
            <div class="p-1 font-sans w-52">
              <div class="font-bold text-zinc-100 flex items-center gap-1.5">
                <span class="text-xs">📷 ${cam.name}</span>
                <span class="text-[8px] px-1 py-0.2 rounded bg-cyan-500/15 text-cyan-400 font-mono font-bold uppercase">${cam.id}</span>
              </div>
              <div class="text-[11px] text-zinc-400 mt-2 space-y-1">
                <div>Vehicles: <strong class="text-zinc-200">${cam.vehiclesCount}</strong> | Pedestrians: <strong class="text-zinc-200">${cam.pedestriansCount}</strong></div>
                <div>Flow Speed: <strong class="text-cyan-400">${cam.flowRate} cars/min</strong></div>
                <div>Congestion: <strong class="text-amber-400">${cam.congestionLevel}</strong></div>
              </div>
              <p class="text-[9px] text-slate-500 font-mono mt-2">Click "AI CCTV Feeds" tab to view live YOLO bounding box streams.</p>
            </div>
          `);
      });
    }
  }, [cityState]);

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

      // Pan to center
      map.panTo([spatialQueryCenter.lat, spatialQueryCenter.lng]);

      // Trigger server-side lookup
      executeSpatialQuery(spatialQueryCenter, spatialQueryType, radiusMeters);
    }
  }, [spatialQueryCenter, radiusMeters, spatialQueryType]);

  if (!isConfigLoaded) {
    return (
      <div className="w-full h-full min-h-[380px] bg-slate-900 rounded-xl border border-white/5 overflow-hidden flex flex-col justify-center items-center">
        <div className="text-zinc-400 font-mono text-xs flex flex-col items-center">
          <span className="w-6 h-6 rounded-full border-2 border-blue-500 border-t-transparent animate-spin mb-4"></span>
          <span>INITIALIZING GIS SUBSYSTEM...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[380px] rounded-xl overflow-hidden border border-zinc-800/80 bg-zinc-950 flex flex-col md:flex-row">
      
      {/* Map Window Container */}
      <div className="flex-1 min-h-[380px] relative flex flex-col">
        
        {/* Dynamic Header overlay for API key details or live mode toggle */}
        <div className="absolute top-3 left-3 right-3 z-[999] flex flex-wrap gap-2 items-center justify-between pointer-events-auto">
          {hasValidKey ? (
            <div className="flex items-center gap-1.5 bg-zinc-950/90 backdrop-blur border border-zinc-800 px-2.5 py-1.5 rounded-lg shadow-lg">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[11px] font-medium text-zinc-300 font-sans mr-2">Google Maps Traffic Active</span>
              <div className="flex bg-zinc-900 rounded p-0.5 border border-zinc-800/60">
                <button
                  onClick={() => setMapMode("google")}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium transition cursor-pointer ${
                    mapMode === "google"
                      ? "bg-cyan-600 text-white shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Google Map
                </button>
                <button
                  onClick={() => setMapMode("leaflet")}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium transition cursor-pointer ${
                    mapMode === "leaflet"
                      ? "bg-cyan-600 text-white shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Leaflet 2D
                </button>
              </div>
            </div>
          ) : (
            <div className="w-full bg-emerald-500/10 border border-emerald-500/25 backdrop-blur-md rounded-lg p-2.5 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start gap-2">
                <span className="text-emerald-400 text-sm mt-0.5">🌿</span>
                <div className="flex flex-col">
                  <span className="text-[11px] font-semibold text-emerald-300 font-sans">Free Live Traffic & Weather Active</span>
                  <span className="text-[10px] text-zinc-400">
                    Real-time transit times calculated via <strong className="text-zinc-300">OSRM API</strong> and forecasts via <strong className="text-zinc-300">Open-Meteo</strong>. Fully free & keyless!
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleForceRefresh}
                  disabled={isRefreshing}
                  className="text-[10px] font-bold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 px-2.5 py-1 rounded cursor-pointer transition-all flex items-center gap-1 disabled:opacity-50"
                >
                  {isRefreshing ? (
                    <>
                      <svg className="animate-spin h-3 w-3 text-emerald-300" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Updating...
                    </>
                  ) : (
                    "Force Refresh"
                  )}
                </button>
                <button
                  onClick={() => setShowApiKeySetup(!showApiKeySetup)}
                  className="text-[10px] font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 px-2.5 py-1 rounded cursor-pointer transition-colors"
                >
                  {showApiKeySetup ? "Close Info" : "Google Cloud Key?"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* API Key Setup Instructions Modal Overlay */}
        {showApiKeySetup && !hasValidKey && (
          <div className="absolute inset-0 z-[1000] bg-zinc-950/95 backdrop-blur flex items-center justify-center p-6 text-zinc-200 text-xs overflow-y-auto">
            <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 rounded-xl p-5 shadow-2xl flex flex-col gap-3 font-sans relative">
              <button
                onClick={() => setShowApiKeySetup(false)}
                className="absolute top-4 right-4 text-zinc-500 hover:text-zinc-300 cursor-pointer text-sm"
              >
                ✕
              </button>
              <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2 border-b border-zinc-800 pb-2">
                🗺️ Connect Live Google Maps Platform
              </h3>
              <p className="text-zinc-400 leading-relaxed text-[11px]">
                Enrich your smart city hub with live Google Maps tiles, custom overlays, and direct traffic congestion API streaming.
              </p>
              <div className="space-y-2.5 mt-1 text-[11px] bg-zinc-950 p-3 rounded-lg border border-zinc-800/80">
                <div>
                  <strong className="text-zinc-100">Step 1:</strong>{" "}
                  <a
                    href="https://console.cloud.google.com/google/maps-apis/start?utm_campaign=gmp-code-assist-ais"
                    target="_blank"
                    rel="noopener"
                    className="text-cyan-400 underline hover:text-cyan-300 inline-flex items-center gap-0.5"
                  >
                    Get an API Key from Google Cloud
                  </a>
                </div>
                <div>
                  <strong className="text-zinc-100">Step 2:</strong> Paste your key into the AI Studio Secrets popup or manually:
                </div>
                <ul className="list-disc list-inside space-y-1 pl-2 text-zinc-400">
                  <li>Click <strong className="text-zinc-300">Settings</strong> (⚙️ gear icon, top-right)</li>
                  <li>Go to <strong className="text-zinc-300">Secrets</strong> tab</li>
                  <li>Type name <code className="text-amber-400 font-mono bg-zinc-900 px-1 py-0.5 rounded">GOOGLE_MAPS_PLATFORM_KEY</code></li>
                  <li>Paste your key as value and save</li>
                </ul>
              </div>
              <p className="text-[10px] text-zinc-500 italic mt-1">
                The workspace will automatically rebuild and establish real-time traffic connections.
              </p>
            </div>
          </div>
        )}

        {/* Leaflet map frame (displayed in offline/fallback mode) */}
        <div
          ref={mapRef}
          className={`flex-1 min-h-[380px] w-full h-full ${mapMode === "leaflet" ? "block" : "hidden"}`}
        />

        {/* Google Maps Container */}
        {mapMode === "google" && hasValidKey && (
          <div className="flex-1 min-h-[380px] w-full h-full">
            <APIProvider apiKey={apiKey} version="weekly">
              <Map
                defaultCenter={{ lat: 28.6273, lng: 77.3725 }}
                defaultZoom={14}
                mapId="DEMO_MAP_ID"
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                style={{ width: '100%', height: '100%' }}
                onClick={(e) => {
                  if (e.detail?.latLng) {
                    setSpatialQueryCenter({ lat: e.detail.latLng.lat, lng: e.detail.latLng.lng });
                  }
                }}
                options={{
                  styles: darkMapStyles,
                  disableDefaultUI: false,
                  gestureHandling: 'greedy'
                }}
              >
                {/* Traffic Layer */}
                <TrafficLayer />

                {/* PostGIS Circular Query Buffer Ring */}
                {spatialQueryCenter && (
                  <QueryCircle center={spatialQueryCenter} radius={radiusMeters} />
                )}

                {/* Road Networks Overlay */}
                <RoadPolylines roads={cityState.roads} />

                {/* 1. Incidents */}
                {cityState.incidents.map((inc) => {
                  if (inc.status === "Resolved") return null;
                  const pulseColor = inc.severity === "Critical" ? "bg-red-500" : "bg-amber-500";
                  const glowColor = inc.severity === "Critical" ? "bg-red-500/40" : "bg-amber-500/40";
                  return (
                    <React.Fragment key={inc.id}>
                      <AdvancedMarker
                        position={{ lat: inc.location.lat, lng: inc.location.lng }}
                        onClick={() => {
                          onSelectIncident(inc.id);
                          setActivePopup({ type: "incident", id: inc.id });
                        }}
                      >
                        <div className="relative flex items-center justify-center w-8 h-8 cursor-pointer hover:scale-110 transition-transform">
                          <div className={`absolute w-8 h-8 rounded-full ${glowColor} animate-ping`} />
                          <div className={`w-4.5 h-4.5 rounded-full ${pulseColor} border-2 border-zinc-950 shadow-lg flex items-center justify-center`}>
                            <span className="text-[8px] font-bold text-white">I</span>
                          </div>
                        </div>
                      </AdvancedMarker>
                      {activePopup?.type === "incident" && activePopup?.id === inc.id && (
                        <InfoWindow
                          position={{ lat: inc.location.lat, lng: inc.location.lng }}
                          onCloseClick={() => setActivePopup(null)}
                        >
                          <div className="p-1 font-sans text-zinc-950 w-56 leading-normal">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-zinc-900 text-xs">{inc.type}</span>
                              <span className={`text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded ${
                                inc.severity === "Critical" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
                              }`}>{inc.severity}</span>
                            </div>
                            <p className="text-xs text-zinc-600 mt-1.5">{inc.description}</p>
                            <div className="text-[10px] text-zinc-500 font-mono mt-2 flex justify-between border-t border-zinc-100 pt-1.5">
                              <span>Confidence: {inc.confidence}%</span>
                              <span>ID: {inc.id}</span>
                            </div>
                          </div>
                        </InfoWindow>
                      )}
                    </React.Fragment>
                  );
                })}

                {/* 2. Stations */}
                {cityState.stations.map((station) => {
                  const color = station.type === 'Fire Station' ? 'bg-red-600' : station.type === 'Police Station' ? 'bg-yellow-600' : 'bg-blue-500';
                  const letter = station.type === 'Fire Station' ? 'F' : station.type === 'Police Station' ? 'P' : 'H';
                  return (
                    <React.Fragment key={station.id}>
                      <AdvancedMarker
                        position={{ lat: station.location.lat, lng: station.location.lng }}
                        onClick={() => setActivePopup({ type: "station", id: station.id })}
                      >
                        <div className={`w-6 h-6 rounded-md ${color} border border-white/60 shadow-md flex items-center justify-center text-white font-display font-bold text-[10px] cursor-pointer hover:scale-110 transition-transform`}>
                          {letter}
                        </div>
                      </AdvancedMarker>
                      {activePopup?.type === "station" && activePopup?.id === station.id && (
                        <InfoWindow
                          position={{ lat: station.location.lat, lng: station.location.lng }}
                          onCloseClick={() => setActivePopup(null)}
                        >
                          <div className="p-1 font-sans text-zinc-950 w-48 leading-normal">
                            <div className="font-bold text-zinc-900 text-xs">{station.name}</div>
                            <div className="text-[10px] text-zinc-500 mt-0.5">{station.type}</div>
                            <div className="text-[11px] text-zinc-600 mt-2 bg-zinc-50 p-1.5 rounded border border-zinc-100">
                              Active Fleet: <strong className="text-zinc-900">{station.availableVehicles} / {station.totalVehicles}</strong> units
                            </div>
                          </div>
                        </InfoWindow>
                      )}
                    </React.Fragment>
                  );
                })}

                {/* 3. Sensors */}
                {cityState.sensors.map((sensor) => {
                  let color = "bg-teal-400";
                  if (sensor.status === "Warning") color = "bg-amber-400";
                  if (sensor.status === "Critical") color = "bg-rose-500 animate-pulse";
                  return (
                    <React.Fragment key={sensor.id}>
                      <AdvancedMarker
                        position={{ lat: sensor.location.lat, lng: sensor.location.lng }}
                        onClick={() => setActivePopup({ type: "sensor", id: sensor.id })}
                      >
                        <div className={`w-3.5 h-3.5 rounded-full ${color} border border-zinc-900 shadow-md cursor-pointer hover:scale-110 transition-transform`} />
                      </AdvancedMarker>
                      {activePopup?.type === "sensor" && activePopup?.id === sensor.id && (
                        <InfoWindow
                          position={{ lat: sensor.location.lat, lng: sensor.location.lng }}
                          onCloseClick={() => setActivePopup(null)}
                        >
                          <div className="p-1 font-mono text-xs text-zinc-950 leading-normal">
                            <div className="font-bold text-zinc-900">{sensor.name}</div>
                            <div className="text-zinc-600 mt-1">Readout: <span className="text-emerald-600 font-bold">{sensor.value} {sensor.unit}</span></div>
                            <div className="text-zinc-500">Status: {sensor.status}</div>
                          </div>
                        </InfoWindow>
                      )}
                    </React.Fragment>
                  );
                })}

                {/* 4. Drones */}
                {cityState.drones.map((drone) => {
                  const color = drone.status === "Dispatched" ? "bg-purple-500" : "bg-emerald-500";
                  const ripple = drone.status === "Dispatched" ? "animate-pulse" : "";
                  return (
                    <React.Fragment key={drone.id}>
                      <AdvancedMarker
                        position={{ lat: drone.location.lat, lng: drone.location.lng }}
                        onClick={() => setActivePopup({ type: "drone", id: drone.id })}
                      >
                        <div className={`relative flex items-center justify-center w-6 h-6 ${ripple} cursor-pointer hover:scale-110 transition-transform`}>
                          <div className={`w-5 h-5 rounded-full ${color} border border-zinc-950 flex items-center justify-center shadow-lg`}>
                            <span className="text-[8px] font-mono text-zinc-950 font-bold">▲</span>
                          </div>
                        </div>
                      </AdvancedMarker>
                      {activePopup?.type === "drone" && activePopup?.id === drone.id && (
                        <InfoWindow
                          position={{ lat: drone.location.lat, lng: drone.location.lng }}
                          onCloseClick={() => setActivePopup(null)}
                        >
                          <div className="p-1 font-sans text-zinc-950 leading-normal">
                            <div className="font-bold text-zinc-900 text-xs">{drone.name}</div>
                            <div className="text-[10px] text-zinc-500 mt-0.5">Status: <span className="text-purple-600 font-semibold">{drone.status}</span></div>
                            <div className="text-[10px] text-zinc-500 font-mono mt-1">Battery: {drone.battery}%</div>
                          </div>
                        </InfoWindow>
                      )}
                    </React.Fragment>
                  );
                })}

                {/* 5. Cameras */}
                {cityState.cctvCameras?.map((cam) => {
                  const color = cam.status === "Online" ? "bg-cyan-500 animate-pulse" : "bg-zinc-600";
                  return (
                    <React.Fragment key={cam.id}>
                      <AdvancedMarker
                        position={{ lat: cam.location.lat, lng: cam.location.lng }}
                        onClick={() => setActivePopup({ type: "camera", id: cam.id })}
                      >
                        <div className="relative flex items-center justify-center w-6 h-6 cursor-pointer hover:scale-110 transition-transform">
                          <div className={`w-5 h-5 rounded-full ${color} border border-zinc-950 flex items-center justify-center shadow-lg`}>
                            <span className="text-[9px] font-mono text-zinc-950 font-bold">📷</span>
                          </div>
                        </div>
                      </AdvancedMarker>
                      {activePopup?.type === "camera" && activePopup?.id === cam.id && (
                        <InfoWindow
                          position={{ lat: cam.location.lat, lng: cam.location.lng }}
                          onCloseClick={() => setActivePopup(null)}
                        >
                          <div className="p-1 font-sans text-zinc-950 w-52 leading-normal">
                            <div className="font-bold text-zinc-900 text-xs flex items-center gap-1.5">
                              <span>📷 {cam.name}</span>
                              <span className="text-[8px] px-1 py-0.2 rounded bg-cyan-100 text-cyan-700 font-mono font-bold uppercase">{cam.id}</span>
                            </div>
                            <div className="text-[11px] text-zinc-600 mt-2 space-y-1">
                              <div>Vehicles: <strong className="text-zinc-900">{cam.vehiclesCount}</strong> | Pedestrians: <strong className="text-zinc-900">{cam.pedestriansCount}</strong></div>
                              <div>Flow Speed: <strong className="text-cyan-600">{cam.flowRate} cars/min</strong></div>
                              <div>Congestion: <strong className="text-amber-600">{cam.congestionLevel}</strong></div>
                            </div>
                            <p className="text-[9px] text-zinc-400 font-mono mt-2 border-t border-zinc-100 pt-1.5">Click "AI CCTV Feeds" tab to view YOLO live streams.</p>
                          </div>
                        </InfoWindow>
                      )}
                    </React.Fragment>
                  );
                })}
              </Map>
            </APIProvider>
          </div>
        )}
      </div>

      {/* Geospatial Query Control Rail */}
      <div className="w-full md:w-80 bg-zinc-900 border-t md:border-t-0 md:border-l border-zinc-800 p-4 flex flex-col text-xs font-sans gap-3">
        <div className="flex items-center gap-1.5 border-b border-zinc-800 pb-2 mb-1">
          <span className="text-emerald-500 font-bold font-mono">POSTGIS //</span>
          <span className="font-display font-medium text-zinc-200">Geospatial Query Console</span>
        </div>

        <p className="text-zinc-400 leading-relaxed text-[11px]">
          Click any spot on the map to define the coordinates and run simulated PostGIS spatial indexing.
        </p>

        {/* Query selection */}
        <div className="flex flex-col gap-1 mt-2">
          <label className="text-zinc-400 font-medium font-mono text-[10px]">SELECT QUERY INDEX</label>
          <select
            value={spatialQueryType}
            onChange={(e) => setSpatialQueryType(e.target.value as any)}
            className="bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-zinc-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500"
          >
            <option value="INCIDENTS_WITHIN_RADIUS">INCIDENTS_WITHIN_RADIUS</option>
            <option value="NEAREST_STATION">NEAREST_STATION (Hospitals/Police)</option>
          </select>
        </div>

        {/* Radius control */}
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-[10px] font-mono">
            <span className="text-zinc-400">SEARCH BUFFER RADIUS</span>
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

        {/* Output console for Geospatial Queries */}
        <div className="flex-1 flex flex-col min-h-[140px] bg-zinc-950 rounded border border-zinc-800 p-3 mt-1 overflow-y-auto">
          {spatialQueryCenter ? (
            <div className="flex flex-col gap-2.5 font-mono">
              <div className="text-[10px] border-b border-zinc-800 pb-1.5">
                <span className="text-zinc-500">LAT/LNG ORIGIN:</span>
                <span className="text-zinc-200 ml-1.5">
                  {spatialQueryCenter.lat.toFixed(5)}, {spatialQueryCenter.lng.toFixed(5)}
                </span>
              </div>

              {/* SQL Panel */}
              {spatialQueryResult && (
                <div className="flex flex-col gap-1 bg-zinc-900/50 p-2 rounded border border-zinc-800/40">
                  <div className="text-[9px] text-zinc-500 flex justify-between font-bold">
                    <span>GENERATED SQL (POSTGIS EXECUTABLE)</span>
                    <span className="text-emerald-500">EXPLAIN ANALYZE</span>
                  </div>
                  <pre className="text-[10px] text-zinc-400 leading-normal overflow-x-auto whitespace-pre-wrap select-all font-mono break-all mt-1">
                    {spatialQueryResult.sqlQueryMock}
                  </pre>
                </div>
              )}

              {/* Spatial result display */}
              {spatialQueryResult && (
                <div className="text-[11px] leading-relaxed">
                  <div className="text-zinc-400 font-bold border-b border-zinc-800 pb-1.5 flex justify-between">
                    <span>QUERY INDEX MATCHES</span>
                    <span className="text-emerald-400">SUCCESS</span>
                  </div>
                  <div className="mt-1.5 space-y-1.5 max-h-[120px] overflow-y-auto">
                    {spatialQueryType === "INCIDENTS_WITHIN_RADIUS" ? (
                      spatialQueryResult.matches?.length > 0 ? (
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
                        <div className="text-zinc-500 text-[10px] text-center py-2">No incidents in radius.</div>
                      )
                    ) : spatialQueryResult.nearest ? (
                      <div className="p-1.5 rounded bg-zinc-900 border border-zinc-800/80">
                        <div className="font-bold text-zinc-200">{spatialQueryResult.nearest.name}</div>
                        <div className="text-[10px] text-zinc-400">{spatialQueryResult.nearest.type}</div>
                        <div className="text-[10px] text-emerald-400 font-bold mt-1">
                          Proximity: {spatialQueryResult.distanceMeters}m away
                        </div>
                      </div>
                    ) : (
                      <div className="text-zinc-500 text-[10px] text-center py-2">No stations found.</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-zinc-500 gap-2 font-mono">
              <span><span>●</span> STANDBY STATE</span>
              <span className="text-[10px] leading-relaxed max-w-[160px]">
                Click coordinates on the map to trigger the PostGIS spatial routing resolver.
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
