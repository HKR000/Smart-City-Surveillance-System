import { CityState } from "../../src/types";
import { initialRoads, initialIncidents, initialDrones, initialSensors, initialIntersections, initialStations, initialCameras } from "../simulations/mockData";
import prisma from "../db";

// Singleton class to hold the CityState and later abstract the transition to Prisma
export class CityService {
  private static state: CityState = {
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

  static getState(): CityState {
    return this.state;
  }

  static async getStateFromDB(): Promise<any> {
    // Adapter pattern for when Prisma is fully hydrated
    // For now, we will just return the memory state to ensure the frontend doesn't break
    // when the user hasn't set up the PostgreSQL database yet.
    return this.state;
  }
}
