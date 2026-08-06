export interface Location {
  lat: number;
  lng: number;
}

export type IncidentSeverity = "Critical" | "High" | "Medium" | "Low";
export type IncidentStatus = "Active" | "DroneDispatched" | "Responding" | "Resolved";
export type IncidentType = "Fire" | "Traffic Accident" | "Crowd Surge" | "Security Threat" | "Medical Emergency" | "Weather Hazard";
export type ReportingSource = "CCTV" | "IoT Sensor" | "Citizen SOS" | "Drone Patrol" | "Social Signal";

export interface Incident {
  id: string;
  type: IncidentType;
  severity: IncidentSeverity;
  location: Location;
  status: IncidentStatus;
  description: string;
  timestamp: string;
  reportingSource: ReportingSource;
  confidence: number;
  yoloBoundingBoxes?: string; // Mocked or returned from Gemini Visual triage
  imageUrl?: string;
  sopStep?: string;
}

export interface RoadSegment {
  id: string;
  name: string;
  coordinates: Location[];
  speedLimit: number;
  currentSpeed: number;
  congestion: number; // 0 to 100
  incidentId?: string;
}

export interface Drone {
  id: string;
  name: string;
  location: Location;
  battery: number;
  status: "Standby" | "Dispatched" | "Surveying" | "Returning";
  targetIncidentId?: string;
  liveFeedUrl?: string;
  mode?: "Automatic" | "Manual";
  connectionStatus?: "Connected" | "Disconnected" | "Connecting";
  cameraPresetId?: string;
  lastScanResult?: {
    breachDetected: boolean;
    type?: string;
    severity?: string;
    description?: string;
    yoloBoundingBoxes?: string;
    timestamp?: string;
  };
}

export type SensorType = "AirQuality" | "WaterLevel" | "Seismic" | "Acoustic" | "TrafficFlow";

export interface IoTSensor {
  id: string;
  name: string;
  type: SensorType;
  location: Location;
  value: number;
  unit: string;
  status: "Normal" | "Warning" | "Critical";
  timestamp: string;
}

export interface SignalIntersection {
  id: string;
  name: string;
  location: Location;
  state: "RED" | "GREEN" | "YELLOW";
  laneQueues: { north: number; south: number; east: number; west: number };
  rlOptimized: boolean;
  rewardScore?: number;
}

export interface EmergencyStation {
  id: string;
  name: string;
  type: "Hospital" | "Fire Station" | "Police Station";
  location: Location;
  availableVehicles: number;
  totalVehicles: number;
  status: "Operational" | "Busy";
}

export interface CCTVCamera {
  id: string;
  name: string;
  location: Location;
  imageUrl: string;
  status: "Online" | "Offline" | "Degraded";
  vehiclesCount: number;
  pedestriansCount: number;
  flowRate: number; // vehicles/min
  congestionLevel: "Low" | "Medium" | "High" | "Severe";
  associatedSignalId?: string;
  yoloActive: boolean;
}

export interface ForecastData {
  time: string;
  trafficCongestion: number;
  floodRisk: number;
  energyDemand: number;
}

export interface CityState {
  roads: RoadSegment[];
  incidents: Incident[];
  drones: Drone[];
  sensors: IoTSensor[];
  intersections: SignalIntersection[];
  stations: EmergencyStation[];
  cctvCameras?: CCTVCamera[];
  weather: {
    temp: number;
    humidity: number;
    windSpeed: number;
    windDirection: string;
    condition: string;
  };
}
