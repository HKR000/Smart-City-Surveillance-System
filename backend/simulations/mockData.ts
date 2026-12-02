import {
  Incident, RoadSegment, Drone, IoTSensor, SignalIntersection, EmergencyStation, CCTVCamera
} from "../../src/types";

export const initialStations: EmergencyStation[] = [
  { id: "HOSP-1", name: "Fortis Hospital Noida (Sec-62)", type: "Hospital", location: { lat: 28.6242, lng: 77.3792 }, availableVehicles: 8, totalVehicles: 10, status: "Operational" },
  { id: "FIRE-1", name: "Sector 62 Fire Station HQ", type: "Fire Station", location: { lat: 28.6315, lng: 77.3621 }, availableVehicles: 5, totalVehicles: 6, status: "Operational" },
  { id: "POLICE-1", name: "Noida Sector 62 Police Station", type: "Police Station", location: { lat: 28.6205, lng: 77.3685 }, availableVehicles: 12, totalVehicles: 15, status: "Operational" },
];

export const initialRoads: RoadSegment[] = [
  { id: "ROAD-1", name: "NH-24 (National Highway 9) Link", coordinates: [{ lat: 28.6355, lng: 77.3480 }, { lat: 28.6325, lng: 77.3615 }, { lat: 28.6295, lng: 77.3745 }, { lat: 28.6268, lng: 77.3875 }], speedLimit: 80, currentSpeed: 74, congestion: 18 },
  { id: "ROAD-2", name: "Sector 62 Spine Road", coordinates: [{ lat: 28.6325, lng: 77.3615 }, { lat: 28.6245, lng: 77.3660 }, { lat: 28.6212, lng: 77.3621 }], speedLimit: 50, currentSpeed: 45, congestion: 22 },
];

export const initialSensors: IoTSensor[] = [
  { id: "SENS-1", name: "NH-24 Underpass Hydrometer (Noida Authority)", type: "WaterLevel", location: { lat: 28.6335, lng: 77.3600 }, value: 0.12, unit: "meters", status: "Normal", timestamp: new Date().toISOString() },
  { id: "SENS-2", name: "UPPCB Air Quality Station (Sector-62)", type: "AirQuality", location: { lat: 28.6212, lng: 77.3621 }, value: 158, unit: "AQI US", status: "Normal", timestamp: new Date().toISOString() },
];

export const initialIntersections: SignalIntersection[] = [
  { id: "INT-1", name: "Model Town Crossing", location: { lat: 28.6325, lng: 77.3615 }, state: "GREEN", laneQueues: { north: 8, south: 12, east: 35, west: 40 }, rlOptimized: true, rewardScore: 0.85 },
];

export const initialDrones: Drone[] = [
  { id: "DRONE-1", name: "Noida Police Drone Squad Alpha", location: { lat: 28.6315, lng: 77.3621 }, battery: 98, status: "Standby", mode: "Automatic", connectionStatus: "Connected", cameraPresetId: "preset-industrial" },
  { id: "DRONE-2", name: "UP Traffic Police Drone Beta", location: { lat: 28.6274, lng: 77.3813 }, battery: 100, status: "Standby", mode: "Automatic", connectionStatus: "Connected", cameraPresetId: "preset-metro" },
];

export const initialIncidents: Incident[] = [
  { id: "INC-1", type: "Traffic Accident", severity: "High", location: { lat: 28.6322, lng: 77.3680 }, status: "Active", description: "Multi-vehicle collision on NH-24.", timestamp: new Date(Date.now() - 5 * 60000).toISOString(), reportingSource: "CCTV", confidence: 96, imageUrl: "https://images.unsplash.com/photo-1516738901171-8eb4fc13bd20?auto=format&fit=crop&w=800&q=80", sopStep: "Standard Accident Response." },
];

export const initialCameras: CCTVCamera[] = [
  { id: "CAM-01", name: "NH-24 Model Town Gate Cam", location: { lat: 28.6325, lng: 77.3615 }, imageUrl: "https://images.unsplash.com/photo-1542362567-b07eac790947?auto=format&fit=crop&w=800&q=80", status: "Online", vehiclesCount: 42, pedestriansCount: 2, flowRate: 78, congestionLevel: "High", associatedSignalId: "INT-1", yoloActive: true },
];
