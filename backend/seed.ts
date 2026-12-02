import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Database...");

  // Seed Emergency Stations
  await prisma.emergencyStation.createMany({
    data: [
      {
        id: "HOSP-1",
        name: "Fortis Hospital Noida (Sec-62)",
        type: "Hospital",
        locationLat: 28.6242, locationLng: 77.3792,
        availableVehicles: 8, totalVehicles: 10, status: "Operational",
      },
      {
        id: "FIRE-1",
        name: "Sector 62 Fire Station HQ",
        type: "Fire Station",
        locationLat: 28.6315, locationLng: 77.3621,
        availableVehicles: 5, totalVehicles: 6, status: "Operational",
      },
      {
        id: "POLICE-1",
        name: "Noida Sector 62 Police Station",
        type: "Police Station",
        locationLat: 28.6205, locationLng: 77.3685,
        availableVehicles: 12, totalVehicles: 15, status: "Operational",
      }
    ],
    skipDuplicates: true,
  });

  // Seed IoT Sensors
  await prisma.ioTSensor.createMany({
    data: [
      {
        id: "SENS-1", name: "NH-24 Underpass Hydrometer", type: "WaterLevel",
        locationLat: 28.6335, locationLng: 77.3600, value: 0.12, unit: "meters", status: "Normal"
      },
      {
        id: "SENS-2", name: "UPPCB Air Quality Station (Sector-62)", type: "AirQuality",
        locationLat: 28.6212, locationLng: 77.3621, value: 158, unit: "AQI US", status: "Normal"
      }
    ],
    skipDuplicates: true,
  });

  // Seed Drones
  await prisma.drone.createMany({
    data: [
      {
        id: "DRONE-1", name: "Noida Police Drone Squad Alpha", locationLat: 28.6315, locationLng: 77.3621,
        battery: 98, status: "Standby", connectionStatus: "Connected", cameraPresetId: "preset-industrial", mode: "Automatic"
      },
      {
        id: "DRONE-2", name: "UP Traffic Police Drone Beta", locationLat: 28.6274, locationLng: 77.3813,
        battery: 100, status: "Standby", connectionStatus: "Connected", cameraPresetId: "preset-metro", mode: "Automatic"
      }
    ],
    skipDuplicates: true,
  });

  console.log("Database seeded successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
