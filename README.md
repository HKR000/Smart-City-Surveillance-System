# Metropolis Twin: AI Smart City Digital Twin

A cutting-edge, AI-powered digital twin platform designed for real-time municipal monitoring, predictive analytics, and automated incident response, tailored for smart city command centers (e.g., Noida Sector-62).

## 🌟 Key Features

* **Role-Based Access Control (RBAC):** Distinct interfaces for City Administrators (full command center, analytics, drone controls) and Citizens (public reporting portal, AI assistant).
* **Real-time Spatial Visualizations (2D & 3D):** Seamlessly toggle between a 2D Leaflet map and a 3D Three.js environment to monitor city infrastructure, traffic flow, and incidents.
* **CityGPT AI Command Center:** Integrated with Google Gemini for natural language queries, enabling operators to analyze traffic patterns, generate insights, and automate Standard Operating Procedures (SOPs).
* **Predictive Analytics Panel:** Deep-learning-inspired forecasting for traffic congestion, flood risks, and energy demand.
* **IoT & CCTV Integrations:** Monitor simulated sensor nodes (Air Quality, Seismic, Water Level) and CCTV feeds with mock YOLOv11 Computer Vision bounding boxes.
* **Live Environmental Data:** Fetches real-time weather, AQI, and routing data via public APIs (Open-Meteo, OSRM).
* **Drone Command & Dispatch:** Interface for dispatching automated surveying drones to active incident zones.
* **Citizen Portal:** A public-facing module for residents to report emergencies directly to the command center.
* **Multilingual Support:** Accessible in both English and Hindi for diverse operator needs.

## 🛠️ Tech Stack

* **Frontend:** React 19, TypeScript, Vite
* **Styling:** Tailwind CSS, Framer Motion (Animations), Lucide React (Icons)
* **Mapping & 3D:** Leaflet, Three.js (`@vis.gl/react-google-maps`)
* **Charts:** Recharts
* **AI Integration:** `@google/genai` (Gemini API)
* **Backend:** Express & Node.js (for full-stack dev/prod serving, API proxying)

## 🚀 Getting Started

### Prerequisites
Make sure you have Node.js (v20+) installed.

### Installation

1. Install dependencies:
```bash
npm install
```

2. Environment Variables:
Copy the `.env.example` (if present) to `.env` and add your required keys, particularly the Gemini API Key.
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

3. Run the Development Server:
```bash
npm run dev
```
The server will start locally on port 3000.

### Building for Production
To bundle the frontend and backend for production:
```bash
npm run build
```
Then start the compiled application:
```bash
npm run start
```

## 📁 Project Structure

* `/src/components/` - Core widgets including `CityMap`, `ThreeTwin`, `CityGPT`, `DroneCommand`, etc.
* `/src/App.tsx` - Main application shell, role state management, and routing.
* `/src/types.ts` - Centralized TypeScript interfaces for CityState, Incidents, Drones, and Sensors.
* `/server.ts` - Express backend for production serving, RAG simulation, and external API polling.

## 🔒 Security & Access

The platform includes a built-in role toggle in the header for previewing the application from different perspectives:
* **Admin:** Full access to telemetry, metric ledgers, mapping, and drone controls.
* **Citizen:** Restricted access focusing on the Home portal, reporting, and AI assistance.

In a production environment, this mock authentication should be replaced with Firebase Auth, Google Workspace OAuth, or an internal IAM system.
