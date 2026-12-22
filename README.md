# Metropolis Twin: AI Smart City Digital Twin & Civic Operations Platform

An AI-powered Smart City Digital Twin and multi-agency civic case operating platform for real-time municipal monitoring, independent visual incident detection, automated Team Head routing, live field-stream verification, and public transparency (configured for Noida Sector-62).

## 🌟 Key Features

### 1. Three-Portal Role-Based Governance & Secrecy
* **Citizen Portal (`CITIZEN PORTAL`):**
  * Report civic incidents using on-spot video recording, live camera snapshot, gallery upload, GPS lock, or natural language.
  * **Public Transparency Ledger:** Citizens can view all logged municipal cases, strictly scoped to **Case Name** and **Resolution Status (`Resolved` / `Not Resolved`)** with all PII, operational logs, and team details masked.
  * **Reporter Sign-Off:** Original reporters can track case progress and approve or dispute completed repairs.
* **Command Admin Portal (`COMMAND ADMIN`):**
  * Full visibility across the 2D Leaflet GIS Map Twin, 13-stage Civic Case Manager, SLA Governance, Emergency EOC, Drone Command, and AI Auto-Routing Copilot (`CityGPT`).
  * Routes cases strictly to designated **Department Team Heads** (Admin cannot self-assign field tasks) and attaches **Live Stream QR codes** to routed cases.
* **Field Operations Team Head Console (`FIELD OPS`):**
  * Strictly isolated per Team Head ID (`assignedAuthority`); each Team Head only sees tasks routed to their team, with citizen phone/email PII masked.
  * Displays the **Admin-shared Live Stream QR** and **Go Live (Stream to Admin)** link so the Team Head can stream on-site video directly to Command Admin, upload repair proof photos, and mark cases resolved.

### 2. Independent Computer Vision & ML Incident Gate
* **Browser Vision Pipeline (`src/utils/visualIncidentDetector.ts` & `src/utils/municipalVisionDataset.ts`):**
  * Runs **TensorFlow.js** (`@tensorflow-models/coco-ssd` + `@tensorflow-models/mobilenet`) alongside a **12×12 Spatial Pixel CV** analyzer and a **34-prototype 14-dimensional visual dataset** directly in the browser—completely independent of text input.
  * Extracts 4 keyframes across uploaded/recorded videos with temporal motion analysis and excludes black letterbox bars.
  * Classifies 6 municipal hazard domains (**Water Logging/Drainage**, **Potholes/Road Defects**, **Garbage/Solid Waste**, **Fire & Smoke**, **Traffic Obstructions**, **Streetlight Outages**) against a dedicated `non_municipal` class (indoor selfies, rooms, blank walls, covered lens).
  * **Submission Gate:** Automatically locks **Review & Understand Problem** if `isMunicipalIncident === false`, preventing non-civic media from entering the municipal queue.
* **Backend Multimodal Fusion (`backend/services/ComputerVisionService.ts`):**
  * Integrates **Gemini 2.5 Flash** (`@google/genai`) when `GEMINI_API_KEY` is configured, and propagates client TensorFlow.js + Spatial Pixel CV telemetry when running locally.

### 3. Admin-to-Team-Head Live Stream QR Workflow
* **Automatic QR Attachment:** Routing a case via **AI Auto-Routing** (`CityGPT.tsx`) or **Manual Dispatch** (`CivicCaseDetailModal.tsx`) automatically attaches `[LIVE_STREAM_QR:<CASE_ID>]` to the case.
* **Live Camera Bridge (`PhoneCameraLink.tsx` & `FieldOperationsPortal.tsx`):** The assigned Team Head launches `?phone-camera-mode=client&linkId=<CASE_ID>` from the QR card to stream live frames to `/api/phone-camera/frame/:linkId`, which Admin monitors in **Live Field Cam (QR)**.

### 4. Real-Time Digital Twin Telemetry
* **Live Environmental & Traffic Feeds (`server.ts`):** Periodically syncs live weather and US AQI from **Open-Meteo APIs** and road speeds/congestion from **OSRM**, combined with Haversine geodesic distance matching (`getDistanceMeters`).
* **Multilingual Support:** Full English and Hindi (`EN` / `HI`) toggle across portals.

---

## 🛠️ Tech Stack

* **Frontend:** React 19 (`^19.0.1`), TypeScript (`~5.8.2`), Vite 6 (`^6.2.3`), Zustand (`^5.0.15`), React ErrorBoundary
* **Styling & UI:** Tailwind CSS v4 (`@tailwindcss/vite`), Motion (`^12.23.24`), Lucide React (`^0.546.0`)
* **Mapping, 3D & Charts:** Leaflet (`^1.9.4`), Three.js (`^0.184.0`), `@vis.gl/react-google-maps`, Recharts (`^3.9.0`)
* **Vision & AI:** TensorFlow.js (`@tensorflow/tfjs` `^4.22.0`), COCO-SSD (`^2.2.3`), MobileNetV2 (`^2.1.1`), `@google/genai` (`^2.4.0`, Gemini 2.5 Flash)
* **Backend & Security:** Node.js, Express 4 (`^4.21.2`), `tsx` (`^4.21.0`), `esbuild` (`^0.25.0`), JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `hpp`, `express-rate-limit`
* **Data & ORM:** Prisma (`8.0.0-rc.14`), Firebase (`^12.17.1`), Repository/Service architecture
* **Testing & Reports:** `tsx` test suite + Python (`generate_test_cases_pdf.py`, `generate_doc.py`)

---

## 🚀 Getting Started

### Prerequisites
* Node.js (v20+)
* Python 3.x (optional, only for regenerating PDF/DOC reports)

### Installation

1. Install dependencies:
```bash
npm install
```

2. Configure Environment Variables:
Copy `.env.example` (if present) to `.env`:
```env
GEMINI_API_KEY=your_gemini_api_key_here
JWT_SECRET=your_jwt_secret_here
```

3. Run the Development Server:
```bash
npm run dev
```
The full-stack server starts on **`http://localhost:3000`**.

### Building for Production
```bash
npm run build
npm run start
```

---

## 📁 Project Structure

```text
Smart-City-Surveillance-System-1/
├── src/
│   ├── components/               # Citizen, Admin, Field Ops, Map, QR Cam & Case Modals
│   ├── store/                    # Zustand stores (useCityStore.ts, useUIStore.ts)
│   ├── utils/
│   │   ├── visualIncidentDetector.ts   # TF.js (COCO-SSD + MobileNetV2) + 12x12 Spatial CV
│   │   └── municipalVisionDataset.ts   # 34-prototype 14D dataset + ImageNet/COCO ontologies
│   ├── App.tsx                   # Portal-scoped shell & ErrorBoundary
│   └── types.ts                  # Shared domain schemas
│
├── backend/
│   ├── controllers/              # AuthController, CaseController (RBAC & PII masking), etc.
│   ├── middlewares/              # JWT auth guard & role enforcement
│   ├── routes/                   # /api/auth, /api/cases, /api/routing, /api/sla, /api/emergency
│   ├── services/                 # CivicCaseService, ComputerVisionService, SlaRepository, AuthService
│   └── database/                 # Persistence layer & schemas
│
├── prisma/                       # Prisma schema & dev/prod seed scripts
├── scripts/                      # Roster seeding, verification, and reset scripts
├── tests/                        # Automated image test cases (TC1-TC12) & report generators
├── reports/                      # Generated PDF & DOC verification deliverables
├── docs/                         # Architecture & database documentation
├── server.ts                     # Express + Vite + Open-Meteo/OSRM telemetry server (port 3000)
└── package.json                  # dev, build, start, lint, test, report:pdf, report:doc
```

### 🧪 Running Tests & Generating Reports

```bash
# Type-check project
npm run lint

# Execute automated image test suite (TC1 - TC12)
npm test

# Generate PDF / Word test reports
npm run report:pdf
npm run report:doc
```

## 🔒 Security & Portal Access

* **Portal-Scoped Authentication:** Users can only sign in through their designated portal (`Citizen`, `Command Admin`, or `Field Ops Team Head`); cross-portal logins are rejected by `AuthService`.
* **Strict Data Scoping:**
  * **Command Admin:** Full operational & dispatch oversight.
  * **Field Ops Team Head:** Scoped strictly to `assignedAuthority` with citizen contact PII masked.
  * **Citizen:** Public transparency view restricted to Case Name and `Resolved` / `Not Resolved` status.
