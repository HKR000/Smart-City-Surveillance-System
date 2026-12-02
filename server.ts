import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import hpp from "hpp";
import dotenv from "dotenv";
import authRoutes from "./backend/routes/authRoutes";
import caseRoutes from "./backend/routes/caseRoutes";
import intelligenceRoutes from "./backend/routes/intelligenceRoutes";
import commandCenterRoutes from "./backend/routes/commandCenterRoutes";
import emergencyRoutes from "./backend/routes/emergencyRoutes";
import routingRoutes from "./backend/routes/routingRoutes";
import slaRoutes from "./backend/routes/slaRoutes";
import notificationRoutes from "./backend/routes/notificationRoutes";
import { CivicCaseService } from "./backend/services/CivicCaseService";
import { requireAuth, requireRole } from "./backend/middlewares/authMiddleware";
import { ComputerVisionService } from "./backend/services/ComputerVisionService";

import {
  CityState,
  Incident,
  RoadSegment,
  Drone,
  IoTSensor,
  SignalIntersection,
  EmergencyStation,
  ForecastData,
  Location,
  IncidentType,
  IncidentSeverity,
  IncidentStatus,
  ReportingSource,
  CCTVCamera,
} from "./src/types";

dotenv.config();

// Helper to calculate distance in meters (PostGIS-like Haversine formula)
function getDistanceMeters(loc1: Location, loc2: Location): number {
  const R = 6371e3; // metres
  const phi1 = (loc1.lat * Math.PI) / 180;
  const phi2 = (loc2.lat * Math.PI) / 180;
  const deltaPhi = ((loc2.lat - loc1.lat) * Math.PI) / 180;
  const deltaLambda = ((loc2.lng - loc1.lng) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) *
    Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // in meters
}

// Lazy load Gemini API
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      console.warn("GEMINI_API_KEY is not defined. Using simulated AI engine.");
      return null;
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Core City Database (Noida Sector 62 & NH-24 theme)
const CENTER_LAT = 28.6273;
const CENTER_LNG = 77.3725;

const initialStations: EmergencyStation[] = [
  {
    id: "HOSP-1",
    name: "Fortis Hospital Noida (Sec-62)",
    type: "Hospital",
    location: { lat: 28.6242, lng: 77.3792 },
    availableVehicles: 8,
    totalVehicles: 10,
    status: "Operational",
  },
  {
    id: "HOSP-2",
    name: "Kailash Hospital (Govt Empaneled, Sec-27)",
    type: "Hospital",
    location: { lat: 28.6215, lng: 77.3695 },
    availableVehicles: 3,
    totalVehicles: 4,
    status: "Operational",
  },
  {
    id: "FIRE-1",
    name: "Sector 62 Fire Station HQ",
    type: "Fire Station",
    location: { lat: 28.6315, lng: 77.3621 },
    availableVehicles: 5,
    totalVehicles: 6,
    status: "Operational",
  },
  {
    id: "POLICE-1",
    name: "Noida Sector 62 Police Station",
    type: "Police Station",
    location: { lat: 28.6205, lng: 77.3685 },
    availableVehicles: 12,
    totalVehicles: 15,
    status: "Operational",
  },
  {
    id: "POLICE-2",
    name: "Electronic City Police Post",
    type: "Police Station",
    location: { lat: 28.6272, lng: 77.3815 },
    availableVehicles: 4,
    totalVehicles: 5,
    status: "Operational",
  },
];

const initialRoads: RoadSegment[] = [
  {
    id: "ROAD-1",
    name: "NH-24 (National Highway 9) Link",
    coordinates: [
      { lat: 28.6355, lng: 77.3480 },
      { lat: 28.6325, lng: 77.3615 },
      { lat: 28.6295, lng: 77.3745 },
      { lat: 28.6268, lng: 77.3875 },
    ],
    speedLimit: 80,
    currentSpeed: 74,
    congestion: 18,
  },
  {
    id: "ROAD-2",
    name: "Sector 62 Spine Road",
    coordinates: [
      { lat: 28.6325, lng: 77.3615 },
      { lat: 28.6245, lng: 77.3660 },
      { lat: 28.6212, lng: 77.3621 },
    ],
    speedLimit: 50,
    currentSpeed: 45,
    congestion: 22,
  },
  {
    id: "ROAD-3",
    name: "Fortis Hospital Avenue",
    coordinates: [
      { lat: 28.6245, lng: 77.3660 },
      { lat: 28.6242, lng: 77.3792 },
    ],
    speedLimit: 40,
    currentSpeed: 35,
    congestion: 15,
  },
  {
    id: "ROAD-4",
    name: "Sector 62 Metro Boulevard",
    coordinates: [
      { lat: 28.6212, lng: 77.3621 },
      { lat: 28.6242, lng: 77.3792 },
      { lat: 28.6274, lng: 77.3813 },
    ],
    speedLimit: 50,
    currentSpeed: 32,
    congestion: 48,
  },
  {
    id: "ROAD-5",
    name: "C-Block Industrial Loop",
    coordinates: [
      { lat: 28.6200, lng: 77.3750 },
      { lat: 28.6235, lng: 77.3820 },
      { lat: 28.6274, lng: 77.3813 },
    ],
    speedLimit: 45,
    currentSpeed: 40,
    congestion: 20,
  },
];

const initialSensors: IoTSensor[] = [
  {
    id: "SENS-1",
    name: "NH-24 Underpass Hydrometer (Noida Authority)",
    type: "WaterLevel",
    location: { lat: 28.6335, lng: 77.3600 },
    value: 0.12,
    unit: "meters",
    status: "Normal",
    timestamp: new Date().toISOString(),
  },
  {
    id: "SENS-2",
    name: "UPPCB Air Quality Station (Sector-62)",
    type: "AirQuality",
    location: { lat: 28.6212, lng: 77.3621 },
    value: 158,
    unit: "AQI US",
    status: "Normal",
    timestamp: new Date().toISOString(),
  },
  {
    id: "SENS-3",
    name: "NH-24 Model Town Speed Gun",
    type: "TrafficFlow",
    location: { lat: 28.6325, lng: 77.3615 },
    value: 145,
    unit: "cars/min",
    status: "Normal",
    timestamp: new Date().toISOString(),
  },
  {
    id: "SENS-4",
    name: "JIIT Campus Acoustic Sensor",
    type: "Acoustic",
    location: { lat: 28.6304, lng: 77.3721 },
    value: 58,
    unit: "dB",
    status: "Normal",
    timestamp: new Date().toISOString(),
  },
  {
    id: "SENS-5",
    name: "Sector 62 D-Park Humidity Sensor",
    type: "AirQuality",
    location: { lat: 28.6265, lng: 77.3660 },
    value: 65,
    unit: "% RH",
    status: "Normal",
    timestamp: new Date().toISOString(),
  },
];

const initialIntersections: SignalIntersection[] = [
  {
    id: "INT-1",
    name: "Model Town Crossing (NH-24 & Spine)",
    location: { lat: 28.6325, lng: 77.3615 },
    state: "GREEN",
    laneQueues: { north: 8, south: 12, east: 35, west: 40 },
    rlOptimized: true,
    rewardScore: 0.85,
  },
  {
    id: "INT-2",
    name: "Fortis Hospital Crossing (UP Police Traffic)",
    location: { lat: 28.6245, lng: 77.3780 },
    state: "RED",
    laneQueues: { north: 4, south: 6, east: 5, west: 3 },
    rlOptimized: false,
    rewardScore: 0.95,
  },
  {
    id: "INT-3",
    name: "Sector 62 Metro Crossing",
    location: { lat: 28.6212, lng: 77.3621 },
    state: "YELLOW",
    laneQueues: { north: 22, south: 18, east: 15, west: 20 },
    rlOptimized: true,
    rewardScore: 0.78,
  },
  {
    id: "INT-4",
    name: "Electronic City Station Crossing",
    location: { lat: 28.6274, lng: 77.3813 },
    state: "RED",
    laneQueues: { north: 14, south: 10, east: 12, west: 11 },
    rlOptimized: true,
    rewardScore: 0.88,
  },
  {
    id: "INT-5",
    name: "Stellar IT Park Junction",
    location: { lat: 28.6235, lng: 77.3820 },
    state: "GREEN",
    laneQueues: { north: 5, south: 3, east: 7, west: 4 },
    rlOptimized: false,
    rewardScore: 0.92,
  },
];

const initialDrones: Drone[] = [
  {
    id: "DRONE-1",
    name: "Noida Police Drone Squad Alpha",
    location: { lat: 28.6315, lng: 77.3621 }, // Fire station HQ
    battery: 98,
    status: "Standby",
    mode: "Automatic",
    connectionStatus: "Connected",
    cameraPresetId: "preset-industrial",
  },
  {
    id: "DRONE-2",
    name: "UP Traffic Police Drone Beta",
    location: { lat: 28.6274, lng: 77.3813 }, // Metro station base
    battery: 100,
    status: "Standby",
    mode: "Automatic",
    connectionStatus: "Connected",
    cameraPresetId: "preset-metro",
  },
];

const initialIncidents: Incident[] = [];

const initialCameras: CCTVCamera[] = [
  {
    id: "CIT-VID-01",
    name: "Citizen Spot Video: NH-24 Model Town Crossing",
    location: { lat: 28.6325, lng: 77.3615 },
    imageUrl: "https://images.unsplash.com/photo-1542362567-b07eac790947?auto=format&fit=crop&w=800&q=80",
    status: "Online",
    vehiclesCount: 42,
    pedestriansCount: 2,
    flowRate: 78,
    congestionLevel: "High",
    associatedSignalId: "INT-1",
    yoloActive: true,
  },
  {
    id: "CIT-VID-02",
    name: "Citizen Mobile Stream: Noida Sec-62 Metro Gate 1",
    location: { lat: 28.6212, lng: 77.3621 },
    imageUrl: "https://images.unsplash.com/photo-1555652736-e92021d28a10?auto=format&fit=crop&w=800&q=80",
    status: "Online",
    vehiclesCount: 16,
    pedestriansCount: 52,
    flowRate: 35,
    congestionLevel: "High",
    associatedSignalId: "INT-3",
    yoloActive: true,
  },
  {
    id: "CIT-VID-03",
    name: "Citizen On-Spot Clip: Fortis Hospital Access Road",
    location: { lat: 28.6242, lng: 77.3792 },
    imageUrl: "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80",
    status: "Online",
    vehiclesCount: 9,
    pedestriansCount: 14,
    flowRate: 20,
    congestionLevel: "Low",
    associatedSignalId: "INT-2",
    yoloActive: true,
  },
  {
    id: "CIT-VID-04",
    name: "Citizen Field Evidence: NH-24 Underpass Waterlogging",
    location: { lat: 28.6335, lng: 77.3600 },
    imageUrl: "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=800&q=80",
    status: "Online",
    vehiclesCount: 28,
    pedestriansCount: 0,
    flowRate: 52,
    congestionLevel: "Medium",
    yoloActive: true,
  },
  {
    id: "CIT-VID-05",
    name: "Citizen Phone Report: Electronic City Junction",
    location: { lat: 28.6274, lng: 77.3813 },
    imageUrl: "https://images.unsplash.com/photo-1561361513-2d000a50f0db?auto=format&fit=crop&w=800&q=80",
    status: "Online",
    vehiclesCount: 31,
    pedestriansCount: 8,
    flowRate: 60,
    congestionLevel: "High",
    associatedSignalId: "INT-4",
    yoloActive: true,
  },
  {
    id: "CIT-VID-06",
    name: "Citizen On-Spot Capture: Jaypee Institute Front",
    location: { lat: 28.6304, lng: 77.3721 },
    imageUrl: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=800&q=80",
    status: "Online",
    vehiclesCount: 5,
    pedestriansCount: 22,
    flowRate: 12,
    congestionLevel: "Low",
    associatedSignalId: "INT-5",
    yoloActive: true,
  },
];

// Memory Database
let cityState: CityState = {
  roads: initialRoads,
  incidents: initialIncidents,
  drones: initialDrones,
  sensors: initialSensors,
  intersections: initialIntersections,
  stations: initialStations,
  cctvCameras: initialCameras,
  weather: {
    temp: 34,
    humidity: 62,
    windSpeed: 14,
    windDirection: "NW",
    condition: "Sunny / Dusty",
  },
};

// Queue of live events for streaming (Kafka simulation)
let liveEvents: Array<{ id: string; type: string; data: any; timestamp: string }> = [];

function pushEvent(type: string, data: any) {
  const event = {
    id: "EVT-" + Math.floor(Math.random() * 1000000),
    type,
    data,
    timestamp: new Date().toISOString(),
  };
  liveEvents.push(event);
  if (liveEvents.length > 50) liveEvents.shift();
}

// Background simulation ticker (Runs every 12 seconds to emulate Kafka, IoT, YOLO events)
setInterval(() => {
  // 1. Update sensor values slightly
  cityState.sensors = cityState.sensors.map((s) => {
    let newValue = s.value;
    let newStatus = s.status;

    if (s.type === "WaterLevel") {
      // Simulate minor rain or pooling
      newValue = Math.max(0.1, +(s.value + (Math.random() * 0.1 - 0.04)).toFixed(2));
      if (newValue > 1.5) newStatus = "Critical";
      else if (newValue > 0.8) newStatus = "Warning";
      else newStatus = "Normal";
    } else if (s.type === "AirQuality") {
      newValue = Math.floor(s.value + (Math.random() * 10 - 5));
      if (newValue > 300) newStatus = "Critical";
      else if (newValue > 150) newStatus = "Warning";
      else newStatus = "Normal";
    } else if (s.type === "TrafficFlow") {
      newValue = Math.floor(Math.max(10, s.value + (Math.random() * 20 - 10)));
    } else if (s.type === "Acoustic") {
      newValue = Math.floor(Math.max(45, s.value + (Math.random() * 12 - 6)));
      if (newValue > 85) {
        newStatus = "Warning";
        pushEvent("ACOUSTIC_ANOMALY", { sensorId: s.id, decibels: newValue, description: "Unusual noise spike detected" });
      } else {
        newStatus = "Normal";
      }
    }

    return { ...s, value: newValue, status: newStatus, timestamp: new Date().toISOString() };
  });

  // 2. Simulate Drone Flight if Dispatched or Patrolling
  cityState.drones = cityState.drones.map((drone) => {
    // If the drone is disconnected, it is inactive
    if (drone.connectionStatus === "Disconnected") {
      return drone;
    }

    // Low battery safety protocol
    if (drone.battery < 20 && drone.status !== "Returning" && drone.status !== "Standby") {
      pushEvent("DRONE_BATTERY_LOW", { droneId: drone.id, battery: drone.battery });
      return {
        ...drone,
        status: "Returning",
        targetIncidentId: undefined,
        liveFeedUrl: undefined,
      };
    }

    if (drone.status === "Dispatched" && drone.targetIncidentId) {
      const incident = cityState.incidents.find((i) => i.id === drone.targetIncidentId);
      if (incident) {
        const dist = getDistanceMeters(drone.location, incident.location);
        if (dist > 30) {
          // Fly towards incident
          const step = 0.0004; // step size in lat/lng approx 40 meters
          const dLat = incident.location.lat - drone.location.lat;
          const dLng = incident.location.lng - drone.location.lng;
          const angle = Math.atan2(dLat, dLng);
          
          return {
            ...drone,
            location: {
              lat: drone.location.lat + Math.sin(angle) * step,
              lng: drone.location.lng + Math.cos(angle) * step,
            },
            battery: Math.max(10, drone.battery - 1),
          };
        } else {
          // Reached! Start surveying
          pushEvent("DRONE_SURVEY_START", { droneId: drone.id, incidentId: incident.id });
          return {
            ...drone,
            status: "Surveying",
            liveFeedUrl: "https://images.unsplash.com/photo-1527977966376-1c8408f9f108?auto=format&fit=crop&w=400&q=80",
            battery: Math.max(10, drone.battery - 1),
          };
        }
      }
    } else if (drone.status === "Surveying" && drone.targetIncidentId) {
      // Surveying... slowly drain battery
      const incident = cityState.incidents.find((i) => i.id === drone.targetIncidentId);
      if (!incident || incident.status === "Resolved") {
        return { ...drone, status: "Returning", targetIncidentId: undefined };
      }
      return { ...drone, battery: Math.max(10, drone.battery - 1.5) };
    } else if (drone.status === "Returning") {
      // Fly back to Fire HQ (28.6315, 77.3621)
      const baseLoc = { lat: 28.6315, lng: 77.3621 };
      const dist = getDistanceMeters(drone.location, baseLoc);
      if (dist > 30) {
        const step = 0.0004;
        const dLat = baseLoc.lat - drone.location.lat;
        const dLng = baseLoc.lng - drone.location.lng;
        const angle = Math.atan2(dLat, dLng);
        return {
          ...drone,
          location: {
            lat: drone.location.lat + Math.sin(angle) * step,
            lng: drone.location.lng + Math.cos(angle) * step,
          },
          battery: Math.max(10, drone.battery - 0.5),
        };
      } else {
        return { ...drone, status: "Standby", location: baseLoc, battery: 100 };
      }
    } else if (drone.status === "Standby" && (drone.mode || "Automatic") === "Automatic") {
      // Orbiting patrol simulator for standby drones in Automatic mode
      const time = Date.now() / 24000; // slow circular patrol pattern
      const center = drone.id === "DRONE-1" ? { lat: 28.6315, lng: 77.3621 } : { lat: 28.6274, lng: 77.3813 };
      const radius = drone.id === "DRONE-1" ? 0.003 : 0.0025;
      return {
        ...drone,
        location: {
          lat: center.lat + Math.sin(time) * radius,
          lng: center.lng + Math.cos(time) * radius,
        },
        battery: Math.max(20, drone.battery - 0.15), // slowly drains while patrolling
      };
    } else if (drone.status === "Standby" && drone.battery < 100) {
      // Recharging when standing by in manual mode or not patrolling
      return {
        ...drone,
        battery: Math.min(100, drone.battery + 2),
      };
    }
    return drone;
  });

  // 3. Simulate real-time CCTV AI stream updates
  if (cityState.cctvCameras) {
    cityState.cctvCameras = cityState.cctvCameras.map((cam) => {
      if (cam.status !== "Online") return cam;
      const vDelta = Math.floor(Math.random() * 5 - 2);
      const pDelta = Math.floor(Math.random() * 3 - 1);
      
      const vehiclesCount = Math.max(0, Math.min(60, cam.vehiclesCount + vDelta));
      const pedestriansCount = Math.max(0, Math.min(80, cam.pedestriansCount + pDelta));
      
      let congestionLevel: "Low" | "Medium" | "High" | "Severe" = "Low";
      const totalFlux = vehiclesCount + (pedestriansCount * 0.3);
      if (totalFlux > 35) congestionLevel = "Severe";
      else if (totalFlux > 22) congestionLevel = "High";
      else if (totalFlux > 10) congestionLevel = "Medium";
      
      const flowRate = Math.max(5, Math.min(120, Math.floor(vehiclesCount * 1.8 + Math.random() * 10)));
      
      return {
        ...cam,
        vehiclesCount,
        pedestriansCount,
        congestionLevel,
        flowRate,
      };
    });
  }

  // 4. Traffic update simulation only (NO random incidents generated; incidents are 100% user-reported)
  const rand = Math.random();
  if (rand < 0.15) {
    const road = cityState.roads[Math.floor(Math.random() * cityState.roads.length)];
    road.congestion = Math.min(100, Math.max(10, road.congestion + Math.floor(Math.random() * 20 - 5)));
    road.currentSpeed = Math.floor(road.speedLimit * (1 - road.congestion / 100));
    
    pushEvent("TRAFFIC_UPDATE", { roadId: road.id, name: road.name, congestion: road.congestion });
  }
}, 12000);

// Free Keyless Real-Time API Updates using Open-Meteo & OSRM
async function updateRealTimeStats() {
  console.log("Fetching actual real-time environmental & traffic data for Noida Sector 62...");

  // 1. Fetch live weather for Noida Sector 62 (28.6273, 77.3725)
  try {
    const weatherUrl = "http://api.open-meteo.com/v1/forecast?latitude=28.6273&longitude=77.3725&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code";
    const weatherRes = await fetch(weatherUrl);
    if (weatherRes.ok) {
      const weatherData = await weatherRes.json();
      const current = weatherData.current;
      if (current) {
        let condition = "Clear";
        const code = current.weather_code;
        if (code === 0) condition = "Sunny / Clear";
        else if (code >= 1 && code <= 3) condition = "Mainly Clear / Cloudy";
        else if (code >= 45 && code <= 48) condition = "Foggy / Smoggy";
        else if (code >= 51 && code <= 67) condition = "Raining / Drizzle";
        else if (code >= 71 && code <= 86) condition = "Snowing / Flurries";
        else if (code >= 95 && code <= 99) condition = "Thunderstorm / Heavy Storm";

        // Map wind direction code to compass points
        const dirDeg = current.wind_direction_10m;
        let windDirection = "N";
        if (dirDeg > 22.5 && dirDeg <= 67.5) windDirection = "NE";
        else if (dirDeg > 67.5 && dirDeg <= 112.5) windDirection = "E";
        else if (dirDeg > 112.5 && dirDeg <= 157.5) windDirection = "SE";
        else if (dirDeg > 157.5 && dirDeg <= 202.5) windDirection = "S";
        else if (dirDeg > 202.5 && dirDeg <= 247.5) windDirection = "SW";
        else if (dirDeg > 247.5 && dirDeg <= 292.5) windDirection = "W";
        else if (dirDeg > 292.5 && dirDeg <= 337.5) windDirection = "NW";

        cityState.weather = {
          temp: Math.round(current.temperature_2m),
          humidity: Math.round(current.relative_humidity_2m),
          windSpeed: Math.round(current.wind_speed_10m),
          windDirection,
          condition,
        };
        console.log("Updated weather from Open-Meteo:", cityState.weather);
      }
    }
  } catch (err) {
    console.error("Failed to fetch real-time weather:", err);
  }

  // 2. Fetch live Air Quality for Noida Sector 62
  try {
    const aqiUrl = "http://air-quality-api.open-meteo.com/v1/air-quality?latitude=28.6273&longitude=77.3725&current=us_aqi,pm2_5,pm10";
    const aqiRes = await fetch(aqiUrl);
    if (aqiRes.ok) {
      const aqiData = await aqiRes.json();
      const current = aqiData.current;
      if (current && current.us_aqi !== undefined) {
        const usAqi = current.us_aqi;
        console.log(`Updated Air Quality (US AQI) from Open-Meteo Air Quality API: ${usAqi}`);
        
        // Find the Air Quality IoT sensor (SENS-2) and update its value
        cityState.sensors = cityState.sensors.map(s => {
          if (s.id === "SENS-2") {
            let status: "Critical" | "Normal" | "Warning" = "Normal";
            if (usAqi > 300) status = "Critical";
            else if (usAqi > 150) status = "Warning";
            return {
              ...s,
              value: usAqi,
              status,
              timestamp: new Date().toISOString()
            };
          }
          return s;
        });
      }
    }
  } catch (err) {
    console.error("Failed to fetch real-time air quality:", err);
  }

  // 3. Fetch real-time traffic conditions from OSRM for Noida Road segments!
  for (const road of cityState.roads) {
    try {
      const coordsString = road.coordinates.map(pt => `${pt.lng},${pt.lat}`).join(";");
      const osrmUrl = `http://router.project-osrm.org/route/v1/driving/${coordsString}?overview=false`;
      
      const osrmRes = await fetch(osrmUrl);
      if (osrmRes.ok) {
        const osrmData = await osrmRes.json();
        if (osrmData.routes && osrmData.routes.length > 0) {
          const route = osrmData.routes[0];
          const distanceMeters = route.distance; // in meters
          const durationSeconds = route.duration; // in seconds
          
          if (durationSeconds > 0) {
            // Speed in meters/second
            const speedMPS = distanceMeters / durationSeconds;
            // Convert to km/h
            const calculatedSpeedKMH = speedMPS * 3.6;
            
            // Limit speed to speedLimit
            const finalSpeed = Math.max(10, Math.min(road.speedLimit, Math.round(calculatedSpeedKMH)));
            
            // Calculate congestion based on how much slower it is than the speed limit
            const congestionRatio = 1 - (finalSpeed / road.speedLimit);
            // Congestion percentage between 5% and 95%
            const congestionPercent = Math.max(5, Math.min(95, Math.round(congestionRatio * 100)));
            
            road.currentSpeed = finalSpeed;
            road.congestion = congestionPercent;
            
            console.log(`Updated real-time OSRM traffic for road: ${road.name} -> Speed: ${finalSpeed} km/h, Congestion: ${congestionPercent}%`);
          }
        }
      }
      // Add a small delay between requests to be polite to the public OSRM server
      await new Promise(resolve => setTimeout(resolve, 300));
    } catch (err) {
      console.error(`Failed to fetch real-time OSRM traffic for ${road.name}:`, err);
    }
  }
}

// In-memory sessions storage for active remote phone cameras
interface PhoneCamSession {
  connected: boolean;
  latestFrame?: string;
  frameCount: number;
  aiResult?: any;
}
const phoneCamSessions: Record<string, PhoneCamSession> = {};

async function startServer() {
  const app = express();
  app.set("trust proxy", 1);
  const PORT = 3000;
  // SECURITY HARDENING MIDDLEWARES
  app.use(helmet({
    contentSecurityPolicy: false, // Disabled for Vite/iframe preview dev environment
    crossOriginEmbedderPolicy: false
  }));
  app.use(cors());
  
  // Rate limiting for API to prevent brute force / DDoS (generous limit for live dashboard polling)
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5000, // Allow high-frequency live telemetry & dashboard polling without blocking users
    message: { error: "Too many requests from this IP, please try again after 15 minutes." },
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use("/api/", apiLimiter);

  app.use(express.json({ limit: "10mb" })); // Limit payload size to 10mb for image uploads
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));
  app.use(hpp()); // Prevent HTTP Parameter Pollution


  // Run the free real-time API sync on boot-up and every 60 seconds
  updateRealTimeStats().catch(err => console.error("Initial real-time fetch failed:", err));
  setInterval(() => {
    updateRealTimeStats().catch(err => console.error("Periodic real-time fetch failed:", err));
  }, 60000);

  // JSON Middleware for maps/RAG configurations
  

  // API: Public Config for Client Secrets
  app.get("/api/config", (req, res) => {
    res.json({
      googleMapsApiKey: process.env.GOOGLE_MAPS_PLATFORM_KEY || ""
    });
  });

  // Mount Generalized Civic Case Engine with Real-Time SSE Push to Admin
  app.use("/api/cases", (req, res, next) => {
    if (req.method === "POST" && (req.path === "/" || req.path === "")) {
      const origSend = res.send.bind(res);
      res.send = function (body: any) {
        try {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            const data = typeof body === "string" ? JSON.parse(body) : body;
            if (data && data.id) {
              const incidentPayload: Incident = {
                id: data.id,
                type: (data.subcategory || data.category || data.type || "Civic Incident") as IncidentType,
                severity: data.severity || "Medium",
                location: { lat: data.location?.lat || 28.625, lng: data.location?.lng || 77.375 },
                status: "Active",
                caseStatus: data.status || "REPORTED",
                department: data.department,
                assignedTeam: data.assignedTeam,
                assignedAuthority: data.assignedAuthority,
                description: data.description,
                timestamp: data.createdAt || new Date().toISOString(),
                reportingSource: (data.reportingSource as any) || "Citizen SOS",
                confidence: data.confidenceScore ? Math.round(data.confidenceScore) : 90,
                imageUrl: data.imageUrl,
                sopStep: data.sopStep,
                wardZone: data.wardZone,
                caseId: data.id,
              };

              // Prepend to server in-memory incidents so map and dashboard immediately reflect it
              if (!cityState.incidents.some((i) => i.id === data.id)) {
                cityState.incidents.unshift(incidentPayload);
              }

              // Register citizen footage camera node if image is provided
              if (data.imageUrl) {
                if (!cityState.cctvCameras) cityState.cctvCameras = [];
                cityState.cctvCameras.unshift({
                  id: `CIT-VID-${data.id}`,
                  name: `Citizen On-Spot Footage: ${incidentPayload.type}`,
                  location: incidentPayload.location,
                  imageUrl: data.imageUrl,
                  status: "Online",
                  vehiclesCount: Math.floor(Math.random() * 10) + 5,
                  pedestriansCount: Math.floor(Math.random() * 15) + 5,
                  congestionLevel: "Medium",
                  flowRate: 40,
                });
              }

              pushEvent("CASE_CREATED", data);
              pushEvent("INCIDENT_TRIGGERED", incidentPayload);
              console.log(`📡 REAL-TIME: Citizen Case ${data.id} pushed to Admin Command Center`);
            }
          }
        } catch (e) {
          console.error("Error in case creation pushEvent middleware:", e);
        }
        return origSend(body);
      };
    }
    next();
  }, caseRoutes);
  // Mount Civic Intelligence System
  app.use("/api/intelligence", intelligenceRoutes);
  // Mount Operational Command Center
  app.use("/api/command-center", commandCenterRoutes);
  // Mount Dedicated Emergency Response Workflow Engine
  app.use("/api/emergency", emergencyRoutes);
  // Mount Responsibility and Routing Engine
  app.use("/api/routing", routingRoutes);
  // Mount SLA Management and Escalation Engine
  app.use("/api/sla", slaRoutes);
  // Mount Notifications & Real-Time Alerts
  app.use("/api/notifications", notificationRoutes);

  // API: Get Full Current City Twin State (Synchronized with CivicCaseService)
  app.get("/api/city/state", async (req, res) => {
    try {
      const cases = await CivicCaseService.getAllCases();
      // Map cases to Incident schema for full backward compatibility across all visual layers
      cityState.incidents = cases.map((c) => ({
        id: c.id,
        type: (c.subcategory || c.category || c.type) as IncidentType,
        severity: c.severity,
        location: { lat: c.location.lat, lng: c.location.lng },
        status: (c.status === "RESOLVED" || c.status === "VERIFIED" || c.status === "CLOSED" ? "Resolved" : "Active") as any,
        caseStatus: c.status,
        department: c.department,
        assignedTeam: c.assignedTeam,
        assignedAuthority: c.assignedAuthority,
        description: c.description,
        timestamp: c.createdAt,
        reportingSource: (c.reportingSource as any) || "Citizen SOS",
        confidence: c.confidence || 90,
        imageUrl: c.evidence?.[0]?.url || c.imageUrl,
        sopStep: c.aiRecommendations?.sopReference || c.sopStep,
        assignedDepartment: c.department,
        assignedOfficer: c.assignedAuthority,
        provenance: c.provenance,
        wardZone: c.wardZone,
        caseId: c.id,
        logs: c.auditHistory?.map((a) => ({
          id: a.id,
          timestamp: a.timestamp,
          actor: a.actor?.name || "System",
          action: a.action,
          details: a.justification,
        })),
      }));
    } catch (err) {
      console.error("Failed to sync incidents from CivicCaseService:", err);
    }
    res.json(cityState);
  });

  // --- MOBILE PHONE CAMERA LINK ENDPOINTS ---
  app.post("/api/phone-camera/connect/:id", (req, res) => {
    const { id } = req.params;
    phoneCamSessions[id] = {
      connected: true,
      frameCount: 0,
    };
    console.log(`Mobile camera registered connection session: ${id}`);
    res.json({ success: true });
  });

  app.post("/api/phone-camera/disconnect/:id", (req, res) => {
    const { id } = req.params;
    if (phoneCamSessions[id]) {
      phoneCamSessions[id].connected = false;
    }
    console.log(`Mobile camera disconnected connection session: ${id}`);
    res.json({ success: true });
  });

  app.get("/api/phone-camera/status/:id", (req, res) => {
    const { id } = req.params;
    const session = phoneCamSessions[id] || { connected: false, frameCount: 0 };
    res.json(session);
  });

  app.post("/api/phone-camera/upload/:id", async (req, res) => {
    const { id } = req.params;
    const { base64Image } = req.body;

    if (!phoneCamSessions[id]) {
      phoneCamSessions[id] = { connected: true, frameCount: 0 };
    }

    const session = phoneCamSessions[id];
    session.connected = true;
    session.latestFrame = base64Image;
    session.frameCount += 1;

    const gemini = getGeminiClient();
    let scanResult = {
      breachDetected: false,
      type: "Security Threat",
      severity: "Low",
      description: "Direct mobile surveillance node active. Background conditions clear.",
      yoloBoundingBoxes: "",
      sopStep: "SOP-SECURITY: Continuous surveillance loop."
    };

    if (gemini && base64Image) {
      try {
        console.log(`Running central AI triage scan on Mobile Patrol Camera: ${id}`);
        let promptText = `
          You are the AI Patrol Security Core for Metropolis Shield.
          Analyze this real-time smartphone patrol camera frame.
          Identify if any smart city security issue, safety hazard, traffic accident, fire, water pooling, or intrusion is present.
          
          Respond in strict JSON with the following schema:
          {
            "breachDetected": boolean,
            "type": "Fire" | "Traffic Accident" | "Crowd Surge" | "Security Threat" | "Medical Emergency" | "Weather Hazard",
            "severity": "Critical" | "High" | "Medium" | "Low",
            "description": "A 2-sentence precise description of what you see.",
            "yoloBoundingBoxes": "A compact representation like '[Threat: 0.95 (x: 20, y: 30, w: 25, h: 40)]' or empty if none",
            "sopStep": "SOP instruction starting with SOP-..."
          }
        `;

        let contents: any[] = [{
          inlineData: {
            mimeType: "image/jpeg",
            data: base64Image.replace(/^data:image\/\w+;base64,/, ""),
          },
        }, { text: promptText }];

        const result = await gemini.models.generateContent({
          model: "gemini-3.6-flash",
          contents,
          config: {
            responseMimeType: "application/json",
          },
        });

        const parsed = JSON.parse(result.text || "{}");
        if (parsed.description) {
          scanResult = {
            breachDetected: Boolean(parsed.breachDetected),
            type: parsed.type || "Security Threat",
            severity: parsed.severity || "Medium",
            description: parsed.description,
            yoloBoundingBoxes: parsed.yoloBoundingBoxes || "",
            sopStep: parsed.sopStep || "SOP-SECURITY: Continuous surveillance loop."
          };
        }
      } catch (e) {
        console.error("Gemini Mobile Scanner failed, using robust fallback presets:", e);
      }
    } else {
      // Robust offline / simulated AI scanner fallback to make the camera footage scanning interactive
      // Triggers a simulated incident every 4 frames so users can test dispatches and GIS integrations
      if (session.frameCount % 4 === 3) {
        const simulatedThreats = [
          {
            breachDetected: true,
            type: "Security Threat",
            severity: "High",
            description: "Suspicious individual spotted climbing a restricted perimeter fence near Sector-62 power grid substation.",
            yoloBoundingBoxes: "[Intruder Fence: 0.91 (x: 35, y: 40, w: 12, h: 28)]",
            sopStep: "SOP-SECURITY: Dispatch nearest patrol officers immediately and broadcast voice deterrents."
          },
          {
            breachDetected: true,
            type: "Fire",
            severity: "Critical",
            description: "Thermal flare detected. Minor localized dumpster fire starting near Sector-62 bus shelter.",
            yoloBoundingBoxes: "[Dumpster Fire: 0.96 (x: 20, y: 55, w: 22, h: 18)]",
            sopStep: "SOP-FIRE: Direct automated sprinkler system deployment and alert local fire engine brigade."
          },
          {
            breachDetected: true,
            type: "Crowd Surge",
            severity: "Medium",
            description: "Sudden dense pedestrian build-up detected near the Noida Sector-62 Metro entrance stairwells.",
            yoloBoundingBoxes: "[Crowd Accumulation: 0.85 (x: 25, y: 30, w: 45, h: 35)]",
            sopStep: "SOP-TRAFFIC: Direct on-ground marshals to ease pedestrian flow and open redundant exits."
          },
          {
            breachDetected: true,
            type: "Weather Hazard",
            severity: "Medium",
            description: "Significant localized water pooling and storm drain blockage detected near the underpass entry.",
            yoloBoundingBoxes: "[Water Logging: 0.88 (x: 10, y: 70, w: 80, h: 15)]",
            sopStep: "SOP-WEATHER: Notify smart sanitation crew to clear storm grates and deploy auxiliary pumps."
          }
        ];
        // Select deterministic or random threat based on frame count
        scanResult = simulatedThreats[Math.floor(session.frameCount / 4) % simulatedThreats.length];
      }
    }

    session.aiResult = scanResult;

    // Handle Threat Triggering in the Digital Twin environment
    if (scanResult.breachDetected) {
      const newId = "INC-" + Math.floor(400 + Math.random() * 400);
      const newIncident: Incident = {
        id: newId,
        type: scanResult.type as IncidentType,
        severity: scanResult.severity as IncidentSeverity,
        location: { lat: 28.6273, lng: 77.3725 }, // Centered in Noida Sector-62
        status: "Active",
        description: `[Mobile Patrol Link - ${id}] ${scanResult.description}`,
        timestamp: new Date().toISOString(),
        reportingSource: "CCTV",
        confidence: 94,
        yoloBoundingBoxes: scanResult.yoloBoundingBoxes,
        sopStep: scanResult.sopStep,
        imageUrl: base64Image,
      };

      cityState.incidents.unshift(newIncident);
      pushEvent("INCIDENT_TRIGGERED", newIncident);
      console.log(`🚨 THREAT TRIGGERED FROM PHONE CAMERA LINK ${id}: ${scanResult.type}`);
    }

    res.json({ success: true, aiResult: scanResult });
  });


  // --- REAL COMPUTER VISION & MULTIMODAL ML COMPLAINT EXTRACTION ENDPOINT ---
  app.post("/api/cases/extract", async (req, res) => {
    try {
      const { text, imageUrl, videoFrameBase64, location, visualDetections } = req.body;
      console.log(`[API /api/cases/extract] Executing Computer Vision & Multimodal ML extraction...`);
      const extraction = await ComputerVisionService.analyze({
        text,
        imageUrl,
        videoFrameBase64,
        location,
        visualDetections
      });
      res.json({ success: true, extraction });
    } catch (err: any) {
      console.error("Error in /api/cases/extract:", err);
      res.status(500).json({ error: err.message || "Computer vision extraction failed" });
    }
  });

  // --- CITIZEN ON-SPOT VIDEO & MEDIA EXTRACTION ENDPOINT ---
  app.post("/api/citizen/analyze-video", async (req, res) => {
    try {
      const { videoFrameBase64, videoName, notes, location, visualDetections } = req.body;
      console.log(`[API /api/citizen/analyze-video] Analyzing citizen video with Computer Vision Service...`);
      const extraction = await ComputerVisionService.analyze({
        text: notes,
        videoFrameBase64,
        location,
        videoName,
        visualDetections
      });

      res.json({
        success: true,
        extractedData: extraction
      });
    } catch (err: any) {
      console.error("Video analysis error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // API: Force Refresh Traffic using Free APIs (OSRM & Open-Meteo)
  app.post("/api/city/refresh-traffic", async (req, res) => {
    try {
      await updateRealTimeStats();
      res.json({ success: true, cityState });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // API: Spatial Query (PostGIS emulation in Node)
  app.post("/api/city/spatial-query", (req, res) => {
    const { queryType, radiusMeters, referenceLocation, incidentId } = req.body;

    if (!referenceLocation) {
      return res.status(400).json({ error: "Reference location is required" });
    }

    try {
      if (queryType === "NEAREST_STATION") {
        // Find nearest emergency vehicle/hospital
        let nearest: EmergencyStation | null = null;
        let minDist = Infinity;
        
        cityState.stations.forEach((station) => {
          const dist = getDistanceMeters(referenceLocation, station.location);
          if (dist < minDist) {
            minDist = dist;
            nearest = station;
          }
        });

        return res.json({
          queryType,
          nearest,
          distanceMeters: Math.round(minDist),
          sqlQueryMock: `SELECT id, name, type, ST_Distance(geom, ST_SetSRID(ST_MakePoint(${referenceLocation.lng}, ${referenceLocation.lat}), 4326)) as dist_meters FROM emergency_stations ORDER BY geom <-> ST_SetSRID(ST_MakePoint(${referenceLocation.lng}, ${referenceLocation.lat}), 4326) LIMIT 1;`,
        });
      }

      if (queryType === "INCIDENTS_WITHIN_RADIUS") {
        const radius = radiusMeters || 1000;
        const matches = cityState.incidents.filter((inc) => {
          const dist = getDistanceMeters(referenceLocation, inc.location);
          return dist <= radius;
        }).map((inc) => ({
          ...inc,
          distanceMeters: Math.round(getDistanceMeters(referenceLocation, inc.location)),
        }));

        return res.json({
          queryType,
          matches,
          radiusMeters: radius,
          sqlQueryMock: `SELECT id, type, ST_AsText(geom) FROM incidents WHERE ST_DWithin(geom::geography, ST_MakePoint(${referenceLocation.lng}, ${referenceLocation.lat})::geography, ${radius});`,
        });
      }

      return res.status(400).json({ error: "Unsupported spatial query type" });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // API: Citizen SOS Portal (Multimodal AI classification)
  app.post("/api/city/report", async (req, res) => {
    const { type, severity, description, location, base64Image, reportingSource } = req.body;

    if (!description || !location) {
      return res.status(400).json({ error: "Description and Location coordinates are required." });
    }

    const newId = "INC-" + Math.floor(200 + Math.random() * 800);
    const resolvedType = type || "Weather Hazard";
    const resolvedSeverity = severity || "Medium";

    let confidence = 80;
    let yoloBoundingBoxes = "";
    let systemAnalysis = "Default standard dispatch.";

    // If there is an image, we can call Gemini for real Multimodal validation & YOLO bounding box estimation!
    const gemini = getGeminiClient();
    if (gemini) {
      try {
        console.log(`Analyzing report #${newId} with Gemini Multimodal AI...`);
        let promptText = `
          You are the AI triage system for a Smart City Digital Twin.
          Analyze this emergency citizen report image and text description: "${description}".
          
          Respond in strict JSON with the following schema:
          {
            "confidence": (number between 0 and 100 indicating confidence of validity),
            "severity": ("Critical" | "High" | "Medium" | "Low"),
            "category": ("Fire" | "Traffic Accident" | "Crowd Surge" | "Security Threat" | "Medical Emergency" | "Weather Hazard"),
            "yoloBoundingBoxes": "A compact string description of detected regions like '[Fire: 0.85 (x: 45, y: 12, w: 20, h: 30)]'",
            "incidentAnalysis": "A 2-sentence summary of findings, including wind, fire, or pedestrian impacts."
          }
        `;

        let contents: any[] = [];
        if (base64Image) {
          contents.push({
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image.replace(/^data:image\/\w+;base64,/, ""),
            },
          });
        }
        contents.push({ text: promptText });

        const result = await gemini.models.generateContent({
          model: "gemini-3.6-flash",
          contents,
          config: {
            responseMimeType: "application/json",
          },
        });

        const jsonResp = JSON.parse(result.text || "{}");
        confidence = jsonResp.confidence || 85;
        yoloBoundingBoxes = jsonResp.yoloBoundingBoxes || "";
        systemAnalysis = jsonResp.incidentAnalysis || description;
      } catch (geminiErr) {
        console.error("Gemini reporting triage failed, falling back to simulated analysis:", geminiErr);
        systemAnalysis = "Fallback simulated response. " + description;
        yoloBoundingBoxes = "[Simulated Detection: Event matched with high priority]";
      }
    } else {
      systemAnalysis = "Local processing completed. " + description;
      yoloBoundingBoxes = "[Simulated Detection: Confidence Level 88%]";
    }

    // Determine SOP step (RAG Manual lookup simulation)
    let sopStep = "Activate standard first-responder response. Notify Sector 62 units.";
    if (resolvedType.includes("Fire")) {
      sopStep = "Automatic SOP Activated: High Wind Alert + Fire overlap. Dispatched 3 fire trucks from Station HQ. Deployed Hawk-Eye Alpha Drone.";
    } else if (resolvedType.includes("Traffic")) {
      sopStep = "Automatic SOP Activated: Congestion detected. Extends metro signals green time. Alert highway patrol.";
    }

    // Persist as a real CivicCase through the Case Engine
    let createdCase: any = null;
    try {
      createdCase = await CivicCaseService.createCase({
        title: `${resolvedSeverity} ${resolvedType} - Noida Sector 62`,
        type: resolvedType.includes("Fire") ? "PublicSafety" : resolvedType.includes("Traffic") ? "Traffic" : "Infrastructure",
        subcategory: resolvedType,
        description: systemAnalysis,
        location,
        severity: resolvedSeverity as IncidentSeverity,
        imageUrl: base64Image ? base64Image : undefined,
        sopStep,
        reportingSource: reportingSource || "Citizen SOS",
        reporter: {
          name: "Citizen Reporter",
          role: "Citizen",
        },
      });
    } catch (createErr) {
      console.error("Failed to create CivicCase record:", createErr);
    }

    const newIncidentId = createdCase?.id || newId;

    const newIncident: Incident = {
      id: newIncidentId,
      type: resolvedType as IncidentType,
      severity: resolvedSeverity as IncidentSeverity,
      location,
      status: "Active",
      description: systemAnalysis,
      timestamp: new Date().toISOString(),
      reportingSource: reportingSource || "Citizen SOS",
      confidence,
      yoloBoundingBoxes,
      imageUrl: base64Image ? base64Image : undefined,
      sopStep,
      caseId: newIncidentId,
    };

    cityState.incidents.unshift(newIncident);
    pushEvent("INCIDENT_TRIGGERED", newIncident);

    // If it is a critical fire/accident, launch the standby drone automatically!
    const standbyDrone = cityState.drones.find((d) => d.status === "Standby");
    if (standbyDrone && (resolvedSeverity === "Critical" || resolvedSeverity === "High")) {
      standbyDrone.status = "Dispatched";
      standbyDrone.targetIncidentId = newId;
      pushEvent("DRONE_DISPATCHED", { droneId: standbyDrone.id, targetIncidentId: newId });
    }

    res.json(newIncident);
  });

  // API: Dispatch Drone Manually
  app.post("/api/city/dispatch-drone", (req, res) => {
    const { droneId, incidentId } = req.body;
    const drone = cityState.drones.find((d) => d.id === droneId);
    const incident = cityState.incidents.find((i) => i.id === incidentId);

    if (!drone || !incident) {
      return res.status(404).json({ error: "Drone or Incident not found" });
    }

    drone.status = "Dispatched";
    drone.targetIncidentId = incidentId;
    incident.status = "DroneDispatched";

    pushEvent("DRONE_DISPATCHED", { droneId, targetIncidentId: incidentId });
    res.json({ message: `Drone ${drone.name} dispatched to Incident ${incidentId}.`, drone });
  });

  // Camera Presets for Drone Live Feeds
  const DRONE_CAMERA_PRESETS = [
    {
      id: "preset-industrial",
      name: "Sector 62 Industrial Perimeter",
      description: "Perimeter fence monitoring near Noida Sector 62 C-Block Industrial Loop.",
      imageUrl: "https://images.unsplash.com/photo-1590674899484-d5640e854abe?auto=format&fit=crop&w=800&q=80",
      defaultThreat: {
        breachDetected: true,
        type: "Security Threat",
        severity: "High",
        description: "Anomalous heat signature detected scaling the outer security fence of C-Block transformer station.",
        yoloBoundingBoxes: "[Intruder: 0.94 (x: 42, y: 35, w: 10, h: 25)]",
        sopStep: "SOP-SECURITY: Dispatch sector patrols. Maintained thermal target tracking lock."
      }
    },
    {
      id: "preset-highway",
      name: "NH-24 Overpass Corridor",
      description: "Traffic speed and lane safety observation at Model Town overpass.",
      imageUrl: "https://images.unsplash.com/photo-1513828583848-6bab6a73eb23?auto=format&fit=crop&w=800&q=80",
      defaultThreat: {
        breachDetected: true,
        type: "Traffic Accident",
        severity: "Critical",
        description: "Multi-vehicle collision blocking active lanes on NH-24 near Model Town exit.",
        yoloBoundingBoxes: "[Wreckage: 0.98 (x: 15, y: 50, w: 45, h: 30)]",
        sopStep: "SOP-TRAFFIC: Route Fortis EMS unit. Transition signal intersection INT-1 green cycle to drain queues."
      }
    },
    {
      id: "preset-mall",
      name: "Sector 62 Mall Plaza",
      description: "Pedestrian crowding & safety checks near commercial plaza corridor.",
      imageUrl: "https://images.unsplash.com/photo-1555652736-e92021d28a10?auto=format&fit=crop&w=800&q=80",
      defaultThreat: {
        breachDetected: false,
        type: "Crowd Surge",
        severity: "Low",
        description: "Pedestrian density is within normal range. Security index is safe, no anomalies reported.",
        yoloBoundingBoxes: "[Pedestrians: 0.88 (x: 60, y: 70, w: 30, h: 20)]",
        sopStep: "SOP-NORMAL: Continuous passive orbit. No dispatch actions required."
      }
    },
    {
      id: "preset-substation",
      name: "Central Power Grid Sector 62",
      description: "High voltage substation infrastructure monitoring near Sector 62 Fire Station.",
      imageUrl: "https://images.unsplash.com/photo-1621905252507-b354bc25edac?auto=format&fit=crop&w=800&q=80",
      defaultThreat: {
        breachDetected: true,
        type: "Fire",
        severity: "Critical",
        description: "Localized transformer sparks producing brush fire smoke in secondary utility yard.",
        yoloBoundingBoxes: "[Smoke: 0.92 (x: 75, y: 20, w: 15, h: 35)]",
        sopStep: "SOP-FIRE: Dispatched high-volume tenders from Noida Sec-62 HQ. Autonomous water mist system triggered."
      }
    },
    {
      id: "preset-metro",
      name: "Electronic City Metro Exit B",
      description: "Transit gateway pedestrian flows and park-and-ride facilities.",
      imageUrl: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80",
      defaultThreat: {
        breachDetected: false,
        type: "Security Threat",
        severity: "Low",
        description: "Metro entrance area is fully secure. Flow rates are steady and bicycle ranks are organized.",
        yoloBoundingBoxes: "[Clean Area: 1.00]",
        sopStep: "SOP-NORMAL: Nominal status. Central transit guard loop holds."
      }
    }
  ];

  // API: Get Drone presets
  app.get("/api/drone/presets", (req, res) => {
    res.json(DRONE_CAMERA_PRESETS);
  });

  // API: Connect New Drone
  app.post("/api/city/connect-drone", (req, res) => {
    const { name, id, location } = req.body;
    if (!name || !id || !location) {
      return res.status(400).json({ error: "Drone name, ID, and location are required." });
    }

    // Check if ID already exists
    const exists = cityState.drones.find((d) => d.id === id);
    if (exists) {
      return res.status(400).json({ error: `Drone with ID ${id} is already connected.` });
    }

    const newDrone: Drone = {
      id,
      name,
      location,
      battery: 100,
      status: "Standby",
      mode: "Manual",
      connectionStatus: "Connected",
      cameraPresetId: "preset-industrial",
    };

    cityState.drones.push(newDrone);
    pushEvent("DRONE_CONNECTED", { droneId: id, name });
    res.json({ message: `Drone ${name} successfully connected to tactical web command portal.`, drone: newDrone });
  });

  // API: Update Drone parameters
  app.post("/api/city/update-drone", (req, res) => {
    const { droneId, mode, connectionStatus, cameraPresetId } = req.body;
    const drone = cityState.drones.find((d) => d.id === droneId);

    if (!drone) {
      return res.status(404).json({ error: "Drone not found" });
    }

    if (mode) drone.mode = mode;
    if (connectionStatus) {
      drone.connectionStatus = connectionStatus;
      pushEvent("DRONE_LINK_UPDATE", { droneId, connectionStatus });
    }
    if (cameraPresetId) drone.cameraPresetId = cameraPresetId;

    res.json({ message: `Drone ${drone.name} telemetry parameters synced.`, drone });
  });

  // API: Manual Steering Control
  app.post("/api/city/manual-steer-drone", (req, res) => {
    const { droneId, direction } = req.body;
    const drone = cityState.drones.find((d) => d.id === droneId);

    if (!drone) {
      return res.status(404).json({ error: "Drone not found." });
    }

    if (drone.connectionStatus === "Disconnected") {
      return res.status(400).json({ error: "Cannot control a disconnected drone." });
    }

    const step = 0.0008; // steering distance delta (~80 meters)
    let newLat = drone.location.lat;
    let newLng = drone.location.lng;

    if (direction === "N") newLat += step;
    else if (direction === "S") newLat -= step;
    else if (direction === "E") newLng += step;
    else if (direction === "W") newLng -= step;

    drone.location = { lat: newLat, lng: newLng };
    drone.battery = Math.max(10, drone.battery - 0.5); // Minor battery cost to steer

    pushEvent("DRONE_MANUAL_STEER", { droneId, direction, newLocation: drone.location });
    res.json({ success: true, drone });
  });

  // API: Drone AI Footage Scan (Gemini 3.5 multimodal detection)
  app.post("/api/drone/scan-footage", async (req, res) => {
    const { droneId, cameraPresetId, customImageBase64 } = req.body;
    const drone = cityState.drones.find((d) => d.id === droneId);

    if (!drone) {
      return res.status(404).json({ error: "Drone not found." });
    }

    const preset = DRONE_CAMERA_PRESETS.find((p) => p.id === cameraPresetId) || DRONE_CAMERA_PRESETS[0];
    const gemini = getGeminiClient();

    let scanResult = { ...preset.defaultThreat };

    if (gemini) {
      try {
        console.log(`Running central AI triage scan on Drone ${drone.name} video feed...`);
        let promptText = `
          You are the Drone Tactical AI Core for Metropolis Shield.
          Analyze this drone aerial footage and scan report request.
          Area of operation: "${preset.name}". Context description: "${preset.description}".
          
          Identify if any smart city security breach, threat, hazard, or safety incident is present.
          Incident types: "Fire", "Traffic Accident", "Crowd Surge", "Security Threat", "Medical Emergency", "Weather Hazard".
          
          If analyzing a customized image, analyze it for physical threats, fire, accidents, fence climbing, or suspicious activities.
          
          Respond in strict JSON with:
          {
            "breachDetected": boolean,
            "type": "Fire" | "Traffic Accident" | "Crowd Surge" | "Security Threat" | "Medical Emergency" | "Weather Hazard",
            "severity": "Critical" | "High" | "Medium" | "Low",
            "description": "A 2-sentence precise description of detected regions, landmarks (Sector 62 Noida/NH-24), or safe status.",
            "yoloBoundingBoxes": "Compact string tag representation like '[Threat: 0.92 (x: 22, y: 40, w: 15, h: 25)]'",
            "sopStep": "SOP instruction starting with SOP-..."
          }
        `;

        let contents: any[] = [];
        if (customImageBase64) {
          contents.push({
            inlineData: {
              mimeType: "image/jpeg",
              data: customImageBase64.replace(/^data:image\/\w+;base64,/, ""),
            },
          });
        }
        contents.push({ text: promptText });

        const result = await gemini.models.generateContent({
          model: "gemini-3.6-flash",
          contents,
          config: {
            responseMimeType: "application/json",
          },
        });

        const parsed = JSON.parse(result.text || "{}");
        if (parsed.description) {
          scanResult = {
            breachDetected: Boolean(parsed.breachDetected),
            type: parsed.type || "Security Threat",
            severity: parsed.severity || "Medium",
            description: parsed.description,
            yoloBoundingBoxes: parsed.yoloBoundingBoxes || "",
            sopStep: parsed.sopStep || "SOP-SECURITY: Continuous surveillance loop."
          };
        }
      } catch (geminiErr) {
        console.error("Gemini Drone Scanner failed, using robust fallback presets:", geminiErr);
        // Fall back to preset default scenario
      }
    }

    // Handle Threat Triggering in the Digital Twin environment
    if (scanResult.breachDetected) {
      const newId = "INC-" + Math.floor(400 + Math.random() * 400);
      const newIncident: Incident = {
        id: newId,
        type: scanResult.type as IncidentType,
        severity: scanResult.severity as IncidentSeverity,
        location: { ...drone.location }, // Aligns threat exactly to the drone's coordinates!
        status: "Active",
        description: `[Drone AI Patrol - ${drone.name}] ${scanResult.description}`,
        timestamp: new Date().toISOString(),
        reportingSource: "Drone Patrol",
        confidence: 94,
        yoloBoundingBoxes: scanResult.yoloBoundingBoxes,
        sopStep: scanResult.sopStep,
        imageUrl: customImageBase64 ? customImageBase64 : preset.imageUrl,
      };

      cityState.incidents.unshift(newIncident);
      pushEvent("INCIDENT_TRIGGERED", newIncident);

      // Lock drone into active survey orbit at this incident
      drone.status = "Surveying";
      drone.targetIncidentId = newId;
      drone.lastScanResult = scanResult;

      pushEvent("DRONE_SURVEY_START", { droneId: drone.id, incidentId: newId });
      res.json({ message: "WARNING: SECURITY BREACH DETECTED. Incident cataloged and drone locked in survey orbit.", scanResult, incident: newIncident });
    } else {
      drone.lastScanResult = scanResult;
      res.json({ message: "Scan complete: Area secure.", scanResult });
    }
  });

  // API: Resolve Incident
  app.post("/api/city/resolve-incident", requireAuth, requireRole("Admin"), async (req, res) => {
    const { incidentId } = req.body;
    
    // Simulate updating DB
    const incident = cityState.incidents.find((i) => i.id === incidentId);
    if (!incident) {
      return res.status(404).json({ error: "Incident not found" });
    }
    
    incident.status = "Resolved";

    // Log the action for audit and update persistent CivicCase
    const adminUser = (req as any).user;
    console.log(`Admin ${adminUser.username} resolved incident ${incidentId}`);
    try {
      await CivicCaseService.transitionStatus(
        incidentId,
        "RESOLVED",
        { id: adminUser.id || "admin-1", name: adminUser.username, role: adminUser.role || "Admin" },
        "Administrator marked incident resolved via Control Room console."
      );
    } catch (caseErr) {
      console.warn("Could not transition case record in resolve-incident:", caseErr);
    }
    
    // Free any drone monitoring this
    cityState.drones.forEach((d) => {
      if (d.targetIncidentId === incidentId) {
        d.status = "Returning";
        d.targetIncidentId = undefined;
        d.liveFeedUrl = undefined;
      }
    });

    pushEvent("INCIDENT_RESOLVED", { incidentId });
    res.json({ message: `Incident ${incidentId} marked as resolved.`, incident });
  });

  // API: Update Incident (Phase 3 Workflow)
  app.post("/api/city/update-incident", requireAuth, requireRole("Admin"), (req, res) => {
    const { incidentId, status, assignedDepartment, assignedOfficer, logAction } = req.body;
    
    const incident = cityState.incidents.find((i) => i.id === incidentId);
    if (!incident) {
      return res.status(404).json({ error: "Incident not found" });
    }
    
    if (status) incident.status = status;
    if (assignedDepartment) incident.assignedDepartment = assignedDepartment;
    if (assignedOfficer) incident.assignedOfficer = assignedOfficer;
    
    const adminUser = (req as any).user;
    
    if (logAction) {
      if (!incident.logs) incident.logs = [];
      incident.logs.push({
        id: "log-" + Date.now(),
        timestamp: new Date().toISOString(),
        actor: adminUser.username,
        action: logAction
      });
    }

    pushEvent("INCIDENT_UPDATED", { incident });
    res.json({ message: `Incident ${incidentId} updated.`, incident });
  });

  // Mount Authentication Routes (Phase 2)
  app.use("/api/auth", authRoutes);

  // API: Control Traffic Light (RL optimization simulation)
  app.post("/api/city/optimize-signals", (req, res) => {
    const { intersectionId, action } = req.body;
    const intersection = cityState.intersections.find((i) => i.id === intersectionId);

    if (!intersection) {
      return res.status(404).json({ error: "Intersection not found" });
    }

    intersection.state = action || (intersection.state === "RED" ? "GREEN" : "RED");
    intersection.rlOptimized = true;
    
    // Simulate queues draining after signal optimization
    if (intersection.state === "GREEN") {
      intersection.laneQueues.east = Math.max(2, intersection.laneQueues.east - 15);
      intersection.laneQueues.west = Math.max(2, intersection.laneQueues.west - 15);
    } else {
      intersection.laneQueues.north = Math.max(2, intersection.laneQueues.north - 10);
      intersection.laneQueues.south = Math.max(2, intersection.laneQueues.south - 10);
    }
    
    intersection.rewardScore = +(0.8 + Math.random() * 0.18).toFixed(2);

    pushEvent("RL_SIGNAL_OPTIMIZED", {
      intersectionId,
      state: intersection.state,
      rewardScore: intersection.rewardScore,
    });

    res.json(intersection);
  });

  // API: Time-Series Forecasting Node (Mathematical Chronos model)
  app.get("/api/city/forecast", (req, res) => {
    const forecasts: ForecastData[] = [];
    const now = new Date();

    for (let i = 1; i <= 6; i++) {
      const forecastTime = new Date(now.getTime() + i * 30 * 60000);
      const hours = forecastTime.getHours();
      
      // Predict dynamic values based on hour (peak traffic hours vs night hours)
      let trafficMultiplier = 1.0;
      if ((hours >= 8 && hours <= 10) || (hours >= 17 && hours <= 19)) {
        trafficMultiplier = 2.2; // Office commute peaks
      } else if (hours >= 23 || hours <= 5) {
        trafficMultiplier = 0.2; // Midnight lulls
      } else {
        trafficMultiplier = 1.1;
      }

      // Calculate simulated predictions
      const trafficCongestion = Math.round(Math.min(100, (40 + Math.sin(i) * 15) * trafficMultiplier));
      const floodRisk = Math.round(Math.min(100, Math.max(5, 10 + Math.sin(i / 2) * 8 + (cityState.sensors[0].value > 0.5 ? 45 : 0))));
      const energyDemand = Math.round(50 + Math.sin(i + 1) * 12 + (hours > 12 && hours < 16 ? 25 : 0)); // dynamic HVAC load

      forecasts.push({
        time: forecastTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        trafficCongestion,
        floodRisk,
        energyDemand,
      });
    }

    res.json(forecasts);
  });

  // API: CityGPT Copilot (Gemini RAG + Explainable Routing)
  app.post("/api/gemini/copilot", async (req, res) => {
    const { message } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    try {
      const { RoutingRepository } = await import("./backend/services/RoutingRepository");
      const { RoutingEngine } = await import("./backend/services/RoutingEngine");
      const allCases = await CivicCaseService.getAllCases();
      const departments = RoutingRepository.getDepartments();
      const teams = RoutingRepository.getTeams();

      const activeStatuses = new Set(["REPORTED", "RECEIVED", "VALIDATING", "VALIDATED", "TRIAGED", "ASSIGNED", "DISPATCHED", "ACKNOWLEDGED", "IN_PROGRESS", "ESCALATED"]);
      const liveLoad: Record<string, number> = {};
      for (const c of allCases) {
        if (activeStatuses.has(c.status) && c.assignedTeam) {
          const key = c.assignedTeam.toLowerCase();
          liveLoad[key] = (liveLoad[key] || 0) + 1;
        }
      }

      const deptLines = departments.map((d) => {
        const deptTeams = teams.filter((t) => t.departmentId === d.id);
        const teamSummary = deptTeams
          .map((t) => {
            const load = liveLoad[t.name.toLowerCase()] || 0;
            return `${t.name} (${load === 0 ? "FREE" : `${load} active`})`;
          })
          .join(", ");
        return `- **${d.name}**: ${teamSummary || "No teams registered"}`;
      }).join("\n");

      const pendingCases = allCases.filter((c) => !c.assignedTeam || ["REPORTED", "RECEIVED", "VALIDATED", "TRIAGED"].includes(c.status));
      const routingLines = pendingCases.slice(0, 6).map((c) => {
        const rec = RoutingEngine.resolveRouting({
          caseId: c.id,
          title: c.title,
          category: c.category || c.subcategory || "Infrastructure",
          subcategory: c.subcategory,
          description: c.description,
          wardZone: c.wardZone,
          severity: c.severity,
        });
        const dept = rec.hierarchy.department;
        const freeTeam = teams
          .filter((t) => t.departmentId === dept.id)
          .sort((a, b) => (liveLoad[a.name.toLowerCase()] || 0) - (liveLoad[b.name.toLowerCase()] || 0))[0];
        const load = freeTeam ? (liveLoad[freeTeam.name.toLowerCase()] || 0) : 0;
        return `- **${c.id}** ("${c.title}", ${c.severity}): Route to **${dept.name}** → **${freeTeam?.name || "Squad"}** (${load === 0 ? "FREE" : `${load} active`})`;
      }).join("\n");

      const gemini = getGeminiClient();
      const systemInstruction = `
        You are the **Metropolis AI Auto-Routing Copilot** for the Command Admin.
        We do NOT operate on simulated live sensor feeds anymore — your job is to help the Admin route real citizen-reported cases to the exact right department and the freest available field team.

        === REAL DATABASE CASES (${allCases.length} total, ${pendingCases.length} pending routing) ===
        ${routingLines || "No pending citizen cases awaiting routing."}

        === DEPARTMENTS & LIVE TEAM AVAILABILITY ===
        ${deptLines}

        Answer the Admin's question concisely with bullet points, citing exact case IDs, department names, and which teams are FREE.
      `;

      if (gemini) {
        try {
          const result = await gemini.models.generateContent({
            model: "gemini-3.6-flash",
            contents: message,
            config: { systemInstruction },
          });
          return res.json({ text: result.text });
        } catch (e) {
          console.warn("Gemini copilot fallback to deterministic routing engine:", e);
        }
      }

      const freeTeamsCount = teams.filter((t) => (liveLoad[t.name.toLowerCase()] || 0) === 0).length;
      return res.json({
        text: `### Auto-Routing & Team Availability Summary\n\n` +
          `* **Pending Citizen Cases (${pendingCases.length}):**\n${routingLines || "  - All citizen cases are currently routed (0 pending)."}\n\n` +
          `* **Department & Free Team Availability (${freeTeamsCount}/${teams.length} teams FREE):**\n${deptLines}\n\n` +
          `Use the **Approve & Dispatch** button above any pending case to route it immediately.`
      });
    } catch (err: any) {
      console.error("Copilot routing error:", err);
      return res.status(500).json({ error: "Failed to compute routing advisory." });
    }
  });

  // API: Citizen Incident Report Upload
  app.post("/api/city/citizen-report", async (req, res) => {
    const { type, severity, description, lat, lng, imageBase64, isVideo, reporterName } = req.body;
    
    let createdCase: any = null;
    try {
      createdCase = await CivicCaseService.createCase({
        title: `${severity || "Medium"} ${type || "Civic Hazard"} Reported by Citizen`,
        subcategory: type || "General Hazard",
        description: description || "Reported by citizen via portal.",
        location: { lat: lat || 28.625, lng: lng || 77.375 },
        severity: (severity as IncidentSeverity) || "Medium",
        imageUrl: imageBase64,
        reportingSource: "Citizen SOS",
        reporter: {
          name: reporterName || "Citizen Mobile App",
          role: "Citizen",
        },
      });
    } catch (err) {
      console.error("Failed to persist case from citizen-report:", err);
    }

    const newInc: Incident = {
      id: createdCase?.id || "INC-" + Math.floor(Math.random() * 1000),
      type: type || "Traffic Accident",
      severity: severity || "Medium",
      location: { lat: lat || 28.625, lng: lng || 77.375 },
      status: "Active",
      description: description || "Reported by citizen via portal.",
      timestamp: new Date().toISOString(),
      reportingSource: "Citizen SOS",
      confidence: 85,
      imageUrl: imageBase64,
      caseId: createdCase?.id,
    };
    
    cityState.incidents.push(newInc);
    if (imageBase64) {
      if (!cityState.cctvCameras) cityState.cctvCameras = [];
      cityState.cctvCameras.unshift({
        id: `CIT-VID-${newInc.id}`,
        name: `Citizen On-Spot Footage: ${newInc.type}`,
        location: newInc.location,
        imageUrl: imageBase64,
        status: "Online",
        vehiclesCount: Math.floor(Math.random() * 15) + 5,
        pedestriansCount: Math.floor(Math.random() * 25) + 8,
        flowRate: 35,
        congestionLevel: newInc.severity === "Critical" || newInc.severity === "High" ? "High" : "Medium",
        yoloActive: true
      });
    }
    pushEvent("INCIDENT_REPORTED", { incidentId: newInc.id, isVideo: !!isVideo });
    
    res.json({ message: "Report uploaded successfully. Emergency services notified.", incident: newInc, case: createdCase });
  });

  // Serve Live Real-Time Push Events via standard JSON poll or simple events queue
  app.get("/api/city/live-events", (req, res) => {
    res.json(liveEvents);
  });

  // Clear events endpoint for cleanup

  // Admin Reset: Mark all cases resolved and zero out active incidents for fresh reporting (Admin Only)
  app.post("/api/admin/reset-cases", async (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.split(" ")[1] : null;
    const { AuthService } = await import("./backend/services/AuthService");
    const decoded = token ? AuthService.verifyToken(token) : null;
    if (!decoded || !(decoded.role || "").toLowerCase().includes("admin")) {
      return res.status(403).json({ error: "Forbidden: Only Command Admin can reset cases." });
    }
    try {
      cityState.incidents = [];
      liveEvents = [];
      try {
        const { getDatabase } = require("./backend/database/db");
        const db = getDatabase();
        if (db) {
          if (req.body?.wipe || req.query?.wipe) {
            db.exec(`
              DELETE FROM case_comments;
              DELETE FROM case_evidence;
              DELETE FROM case_assignments;
              DELETE FROM case_status_history;
              DELETE FROM case_locations;
              DELETE FROM notifications;
              DELETE FROM audit_events WHERE entityType = 'CASE';
              DELETE FROM cases;
            `);
          } else {
            db.prepare(`
              UPDATE cases 
              SET status = 'RESOLVED',
                  resolvedAt = datetime('now'),
                  isBreached = 0
            `).run();
          }
        }
      } catch (dbErr) {
        console.warn("DB reset error:", dbErr);
      }
      res.json({ success: true, message: "All cases marked resolved. Active cases reset to 0." });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/city/clear-events", (req, res) => {
    liveEvents = [];
    res.json({ success: true });
  });

  // Mount Vite middleware in development, or serve production static assets
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Smart City Digital Twin Server listening on port ${PORT}`);
  });
}

startServer();
