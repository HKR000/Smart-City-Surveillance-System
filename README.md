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

```
Smart-City-Surveillance-System-1/
├── src/                          # Frontend Application (React 19 + TypeScript + Tailwind)
│   ├── components/               # Core UI modules (CityMap, FieldOpsPortal, Login, etc.)
│   ├── store/                    # Zustand centralized application state (useCityStore)
│   ├── services/                 # Client-side API integration services
│   ├── lib/                      # Helper utilities & Leaflet/Three.js math
│   ├── App.tsx                   # Master shell with JWT role gating & portal routing
│   └── types.ts                  # Centralized TypeScript domain schemas
│
├── backend/                      # Backend Core Engine (Node.js + Express)
│   ├── controllers/              # REST API controllers (Auth, CivicCases, Routing)
│   ├── database/                 # SQLite relational persistence layer (db.ts)
│   ├── middlewares/              # JWT auth guard, rate limiters, security headers
│   ├── routes/                   # Modular Express route declarations
│   ├── services/                 # Business logic: SlaEngine, RoutingEngine, CivicCaseService
│   └── simulations/              # Sensor telemetry, traffic speed, and weather simulators
│
├── tests/                        # Formal Quality Verification & Test Suite
│   ├── run_image_test_cases.ts   # Automated runner for statutory test cases (TC1 - TC12)
│   ├── generate_test_cases_pdf.py# PDF report generator using Matplotlib / PDFPages
│   └── generate_doc.py           # Word document (.doc) generator matching submission format
│
├── reports/                      # Generated Verification Deliverables & Whitepapers
│   ├── Metropolis_Twin_Web_App_Test_Cases_Report.pdf
│   ├── Metropolis_Twin_Web_App_Test_Cases_Report.doc
│   └── Metropolis_Twin_System_Architecture_And_Research_Report.pdf
│
├── docs/                         # System Documentation & Specifications
│   ├── CIVIC_DATASETS_EVALUATION.md
│   ├── DATABASE_SCHEMA.md
│   └── screenshots/              # UI walkthrough capture archive
│
├── scripts/                      # Build & DevOps Utilities
│   └── patches/                  # Archived one-off migration and patch history
│
├── prisma/                       # Database ORM models and seeding definitions
├── public/                       # Static web assets & icons
├── server.ts                     # Full-stack Express server daemon
├── vite.config.ts                # Vite bundler configuration
└── package.json                  # Scripts: dev, build, start, test, report:pdf, report:doc
```

### 🧪 Running Tests & Generating Reports

```bash
# Execute the full 12-point automated test suite (TC1 - TC12)
npm test

# Generate high-resolution PDF test execution report
npm run report:pdf

# Generate Microsoft Word compatible (.doc) report
npm run report:doc
```

## 🔒 Security & Access

The platform includes a built-in role toggle in the header for previewing the application from different perspectives:
* **Admin:** Full access to telemetry, metric ledgers, mapping, and drone controls.
* **Citizen:** Restricted access focusing on the Home portal, reporting, and AI assistance.

In a production environment, this mock authentication should be replaced with Firebase Auth, Google Workspace OAuth, or an internal IAM system.
