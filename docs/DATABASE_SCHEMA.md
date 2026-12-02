# Metropolis Smart City Digital Twin — Relational Database Schema

## 1. Architectural Overview

The Metropolis Civic Governance & Smart City Surveillance system operates on a **data-first relational database architecture**. All core workflows—citizen issue reporting, automated triage, field dispatch, status transitions, SLA milestone tracking, live emergency alerts, and tamper-evident municipal accountability trails—are backed by relational database tables with strict ACID transactional guarantees, foreign key constraints, and performance indexes.

* **Primary Engine**: SQLite via `libsql` with Write-Ahead Logging (`WAL`) enabled.
* **Portability**: Standard SQL / PostgreSQL compatible DDL and Prisma-ready schema (`prisma/schema.prisma`).
* **Relational Integrity**: `PRAGMA foreign_keys = ON` enforced on every database connection.
* **Audit & Accountability**: Question #10 compliant immutable audit logging on every municipal action.

---

## 2. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    roles ||--o{ users : "has"
    departments ||--o{ users : "employs"
    departments ||--o{ case_categories : "owns"
    departments ||--o{ sla_policies : "governed by"
    departments ||--o{ cases : "responsible for"
    ward_zones ||--o{ citizens : "resides in"
    ward_zones ||--o{ case_locations : "geolocated in"
    ward_zones ||--o{ cases : "zoned in"
    citizens ||--o{ cases : "submits"
    case_categories ||--o{ cases : "classifies"
    case_categories ||--o{ sla_policies : "rules"
    cases ||--|| case_locations : "located at (1:1)"
    cases ||--o{ case_status_history : "transition history"
    cases ||--o{ case_assignments : "dispatched to"
    cases ||--o{ case_evidence : "supported by"
    cases ||--o{ case_comments : "annotated by"
    cases ||--o{ notifications : "triggers"
    users ||--o{ case_assignments : "assigned to"
    users ||--o{ case_comments : "authors"
    users ||--o{ notifications : "receives"
    users ||--o{ audit_events : "originates"
```

---

## 3. Data Dictionary: 15 Core Production Entities

### 3.1 `roles`
System access tiers for municipal personnel and public users.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Unique role identifier (e.g. `role-admin`) |
| `name` | `TEXT` | `NOT NULL UNIQUE` | Role name (`Admin`, `Supervisor`, `Field_Worker`, `Dispatcher`, `Citizen`) |
| `description` | `TEXT` | `NULL` | Plain-language responsibility scope |
| `permissions` | `TEXT` | `NOT NULL` | JSON array of RBAC capability strings |
| `createdAt` | `TEXT` | `DEFAULT (datetime('now'))` | Timestamp of creation |
| `updatedAt` | `TEXT` | `DEFAULT (datetime('now'))` | Timestamp of last update |

### 3.2 `departments`
Municipal authorities and administrative divisions.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Department identifier (`dept-jal-board`, `dept-pwd`) |
| `code` | `TEXT` | `NOT NULL UNIQUE` | Machine-readable authority code (`NOIDA_JAL_BOARD`) |
| `name` | `TEXT` | `NOT NULL` | Full legal title (`Noida Jal Board`) |
| `contactEmail`| `TEXT` | `NULL` | Official escalation email |
| `contactPhone`| `TEXT` | `NULL` | Department hotline / control desk |
| `isActive` | `INTEGER`| `DEFAULT 1` | Status flag (`1` active, `0` archived) |
| `createdAt` | `TEXT` | `DEFAULT (datetime('now'))` | Timestamp of registration |

### 3.3 `ward_zones`
Geographic administrative boundaries across the Noida Sector 62 & NH-24 corridor.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Unique ward identifier (`ward-14`) |
| `code` | `TEXT` | `NOT NULL UNIQUE` | Official zone code (`WARD_14`, `NH24_CORRIDOR`) |
| `name` | `TEXT` | `NOT NULL` | Ward name (`Ward 14 - Sector 62 Central`) |
| `jurisdiction`| `TEXT` | `NOT NULL` | Legal municipal jurisdiction |
| `centerLat` | `REAL` | `NOT NULL` | Centroid latitude for spatial clustering |
| `centerLng` | `REAL` | `NOT NULL` | Centroid longitude for spatial clustering |
| `createdAt` | `TEXT` | `DEFAULT (datetime('now'))` | Timestamp |

### 3.4 `users`
Authenticated municipal officers, field workers, and administrators.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | User identifier |
| `username` | `TEXT` | `NOT NULL UNIQUE` | System login handle |
| `email` | `TEXT` | `UNIQUE` | Contact email |
| `phone` | `TEXT` | `NULL` | Contact phone for SMS dispatch |
| `passwordHash`| `TEXT` | `NOT NULL` | Bcrypt hashed credential |
| `roleId` | `TEXT` | `REFERENCES roles(id)` | Foreign key to `roles` |
| `departmentId`| `TEXT` | `REFERENCES departments(id)`| Foreign key to `departments` |
| `isActive` | `INTEGER`| `DEFAULT 1` | Account status |
| `createdAt` | `TEXT` | `DEFAULT (datetime('now'))` | Timestamp |
| `updatedAt` | `TEXT` | `DEFAULT (datetime('now'))` | Timestamp |

### 3.5 `citizens`
Public citizens and residents registered on the civic portal.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Citizen identifier |
| `name` | `TEXT` | `NOT NULL` | Citizen full name |
| `phone` | `TEXT` | `UNIQUE` | Mobile number for OTP & SMS updates |
| `email` | `TEXT` | `NULL` | Email address |
| `address` | `TEXT` | `NULL` | Residential address |
| `wardZoneId` | `TEXT` | `REFERENCES ward_zones(id)` | Home administrative ward |
| `isVerified` | `INTEGER`| `DEFAULT 0` | Mobile/Aadhaar verification status |
| `createdAt` | `TEXT` | `DEFAULT (datetime('now'))` | Timestamp |

### 3.6 `case_categories`
Taxonomy of civic hazards, utility failures, and public safety issues.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Category identifier |
| `code` | `TEXT` | `NOT NULL UNIQUE` | Category code (`WATER_SUPPLY`, `ROAD_INFRA`) |
| `name` | `TEXT` | `NOT NULL` | Category name |
| `departmentId`| `TEXT` | `REFERENCES departments(id)`| Responsible authority |
| `defaultSlaHours`|`INTEGER`|`DEFAULT 24` | Default SLA resolution target |
| `isActive` | `INTEGER`| `DEFAULT 1` | Status flag |

### 3.7 `cases`
The central civic entity tracking incidents across their 13-stage legal lifecycle.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Internal database UUID |
| `caseNumber` | `TEXT` | `NOT NULL UNIQUE` | Public reference (e.g. `CASE-2026-0101`) |
| `title` | `TEXT` | `NOT NULL` | Concise incident description |
| `description` | `TEXT` | `NOT NULL` | Full technical details |
| `categoryId` | `TEXT` | `REFERENCES case_categories(id)` | Category foreign key |
| `subcategory` | `TEXT` | `NOT NULL` | Specific hazard (`WaterLeakage`, `Pothole`) |
| `severity` | `TEXT` | `NOT NULL` | `Critical`, `High`, `Medium`, `Low` |
| `urgency` | `TEXT` | `NOT NULL` | `Immediate`, `High`, `Normal`, `Low` |
| `status` | `TEXT` | `NOT NULL` | Legal state (13 stages: `REPORTED` to `CLOSED`) |
| `priorityScore`| `INTEGER`| `DEFAULT 50` | Composite urgency priority (0 - 100) |
| `departmentId`| `TEXT` | `REFERENCES departments(id)` | Responsible authority |
| `wardZoneId` | `TEXT` | `REFERENCES ward_zones(id)` | Administrative ward |
| `citizenId` | `TEXT` | `REFERENCES citizens(id)` | Reporting citizen (nullable) |
| `reporterName`| `TEXT` | `NOT NULL` | Name of reporting citizen or operator |
| `reporterPhone`|`TEXT` | `NULL` | Reporter contact phone |
| `reporterRole`| `TEXT` | `NOT NULL` | `Citizen`, `Operator`, `IoT_Sensor`, etc. |
| `reportingSource`|`TEXT`| `DEFAULT 'Citizen SOS'` | Source channel (`CCTV`, `Citizen SOS`, `Drone Patrol`) |
| `slaDeadline` | `TEXT` | `NOT NULL` | ISO-8601 SLA expiry timestamp |
| `isBreached` | `INTEGER`| `DEFAULT 0` | `1` if breached SLA deadline |
| `resolvedAt` | `TEXT` | `NULL` | Timestamp of field resolution |
| `verifiedAt` | `TEXT` | `NULL` | Timestamp of citizen/supervisor verification |
| `closedAt` | `TEXT` | `NULL` | Timestamp of case closure |
| `imageUrl` | `TEXT` | `NULL` | Primary photographic proof URL |
| `confidenceScore`|`INTEGER`|`DEFAULT 85` | AI/Operator confidence score (0-100) |
| `sopReference`| `TEXT` | `NULL` | Recommended Standard Operating Procedure |
| `createdAt` | `TEXT` | `DEFAULT (datetime('now'))` | Initial registration timestamp |
| `updatedAt` | `TEXT` | `DEFAULT (datetime('now'))` | Last modification timestamp |

### 3.8 `case_locations`
Normalized 1-to-1 spatial location records for cases.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Location record ID |
| `caseId` | `TEXT` | `NOT NULL UNIQUE REFERENCES cases(id) ON DELETE CASCADE` | Parent case ID |
| `lat` | `REAL` | `NOT NULL` | Latitude coordinate |
| `lng` | `REAL` | `NOT NULL` | Longitude coordinate |
| `address` | `TEXT` | `NOT NULL` | Street address / road segment |
| `landmark` | `TEXT` | `NULL` | Recognizable city landmark |
| `wardZoneId` | `TEXT` | `REFERENCES ward_zones(id)` | Ward association |

### 3.9 `case_status_history`
Immutable legal audit log tracking every status transition.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Transition log ID |
| `caseId` | `TEXT` | `NOT NULL REFERENCES cases(id) ON DELETE CASCADE` | Target case |
| `fromStatus` | `TEXT` | `NULL` | Prior status |
| `toStatus` | `TEXT` | `NOT NULL` | Target status |
| `changedById` | `TEXT` | `REFERENCES users(id)` | Acting officer (nullable) |
| `changedByName`|`TEXT` | `NOT NULL` | Name of actor |
| `changedByRole`|`TEXT` | `NOT NULL` | Role of actor |
| `reason` | `TEXT` | `NULL` | Transition justification |
| `metadata` | `TEXT` | `NULL` | JSON metadata (sensor readings, coordinates) |
| `createdAt` | `TEXT` | `DEFAULT (datetime('now'))` | Timestamp |

### 3.10 `case_assignments`
Tracks dispatch, crew assignment, and reassignments over time.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Assignment ID |
| `caseId` | `TEXT` | `NOT NULL REFERENCES cases(id) ON DELETE CASCADE` | Target case |
| `assignedTeam`| `TEXT` | `NOT NULL` | Gang / unit name (e.g. `Rapid Valve Crew Alpha`) |
| `assignedOfficerId`|`TEXT`| `REFERENCES users(id)` | Individual officer (nullable) |
| `assignedOfficerName`|`TEXT`|`NULL` | Officer display name |
| `assignedById`| `TEXT` | `REFERENCES users(id)` | Dispatcher who made assignment |
| `assignedAt` | `TEXT` | `DEFAULT (datetime('now'))` | Timestamp |
| `unassignedAt`| `TEXT` | `NULL` | Timestamp if reassigned or cancelled |
| `status` | `TEXT` | `DEFAULT 'ACTIVE'` | `ACTIVE`, `COMPLETED`, `REASSIGNED`, `CANCELLED` |
| `notes` | `TEXT` | `NULL` | Dispatcher instructions |

### 3.11 `case_evidence`
Photographic, video, and telemetry proof uploaded during reporting and resolution.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Evidence ID |
| `caseId` | `TEXT` | `NOT NULL REFERENCES cases(id) ON DELETE CASCADE` | Target case |
| `mediaType` | `TEXT` | `NOT NULL` | `photo`, `video`, `telemetry`, `report` |
| `url` | `TEXT` | `NOT NULL` | Storage URL |
| `caption` | `TEXT` | `NULL` | Field notes on photo |
| `hash` | `TEXT` | `NULL` | Cryptographic tamper-verification hash |
| `uploadedById`| `TEXT` | `REFERENCES users(id)` | Uploader ID |
| `uploaderName`| `TEXT` | `NOT NULL` | Uploader name |
| `createdAt` | `TEXT` | `DEFAULT (datetime('now'))` | Timestamp |

### 3.12 `case_comments`
Chronological discussion, citizen notes, and internal operational directives.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Comment ID |
| `caseId` | `TEXT` | `NOT NULL REFERENCES cases(id) ON DELETE CASCADE` | Target case |
| `authorId` | `TEXT` | `REFERENCES users(id)` | Author user ID |
| `authorName` | `TEXT` | `NOT NULL` | Author display name |
| `authorRole` | `TEXT` | `NOT NULL` | Author role (`Citizen`, `Supervisor`, etc.) |
| `isInternal` | `INTEGER`| `DEFAULT 0` | `1` if hidden from public citizen portal |
| `text` | `TEXT` | `NOT NULL` | Comment body |
| `createdAt` | `TEXT` | `DEFAULT (datetime('now'))` | Timestamp |

### 3.13 `sla_policies`
Service Level Agreement governance rules and escalation tiers.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Policy ID |
| `code` | `TEXT` | `NOT NULL UNIQUE` | Code (`SLA_WATER_CRIT`) |
| `name` | `TEXT` | `NOT NULL` | Policy title |
| `departmentId`| `TEXT` | `REFERENCES departments(id)` | Enforcing department |
| `categoryId` | `TEXT` | `REFERENCES case_categories(id)` | Applicable category |
| `severity` | `TEXT` | `NOT NULL` | `Critical`, `High`, `Medium`, `Low` |
| `targetResolutionHours`|`INTEGER`|`NOT NULL` | Max hours before legal breach |
| `warningThresholdPct`|`INTEGER`|`DEFAULT 70` | Percentage of SLA elapsed before warning |
| `atRiskThresholdPct`|`INTEGER`|`DEFAULT 85` | Percentage of SLA elapsed before critical risk |
| `escalationTiersJson`|`TEXT`| `NOT NULL` | Structured JSON escalation tiers |
| `isActive` | `INTEGER`| `DEFAULT 1` | Policy active status |
| `createdAt` | `TEXT` | `DEFAULT (datetime('now'))` | Timestamp |
| `updatedAt` | `TEXT` | `DEFAULT (datetime('now'))` | Timestamp |

### 3.14 `notifications`
Live system alerts, SLA warnings, and field task notices with read receipts.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Notification ID |
| `recipientId` | `TEXT` | `REFERENCES users(id)` | Specific recipient user (nullable) |
| `recipientRole`|`TEXT` | `NULL` | Broadcast role (`Admin`, `Field_Worker`) |
| `title` | `TEXT` | `NOT NULL` | Short alert header |
| `message` | `TEXT` | `NOT NULL` | Full alert body |
| `type` | `TEXT` | `NOT NULL` | `SLA_WARNING`, `SLA_BREACH`, `EMERGENCY_ALERT` |
| `caseId` | `TEXT` | `REFERENCES cases(id) ON DELETE CASCADE` | Linked case |
| `isRead` | `INTEGER`| `DEFAULT 0` | Read flag (`1` read, `0` unread) |
| `createdAt` | `TEXT` | `DEFAULT (datetime('now'))` | Timestamp |

### 3.15 `audit_events`
Tamper-evident legal audit log (Question #10 accountability compliance).

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Audit event ID |
| `entityType` | `TEXT` | `NOT NULL` | `CASE`, `ASSIGNMENT`, `SLA`, `USER`, `ROUTING` |
| `entityId` | `TEXT` | `NOT NULL` | ID of modified entity |
| `action` | `TEXT` | `NOT NULL` | Action code (`CASE_CREATED`, `TRANSITIONED`) |
| `actorId` | `TEXT` | `REFERENCES users(id)` | User who took action |
| `actorName` | `TEXT` | `NOT NULL` | Display name of actor |
| `actorRole` | `TEXT` | `NOT NULL` | Role of actor |
| `detailsJson` | `TEXT` | `NOT NULL` | Complete event state & parameters |
| `timestamp` | `TEXT` | `DEFAULT (datetime('now'))` | Immutable timestamp |

---

## 4. Query Optimization & Indexes

The following B-tree indexes are enforced in `backend/database/schema.sql` to support high-throughput real-time spatial queries, SLA checks, and server-side pagination:

* `idx_cases_status_created` ON `cases(status, createdAt)` — Accelerates active queue filtering and dashboard lists.
* `idx_cases_department` ON `cases(departmentId)` — Supports departmental workload partitioning.
* `idx_cases_ward` ON `cases(wardZoneId)` — Supports GIS spatial filtering and zone containment.
* `idx_cases_severity` ON `cases(severity)` — Fast retrieval of Critical and High urgency incidents.
* `idx_cases_deadline` ON `cases(slaDeadline)` — Powers automated cron breach evaluations.
* `idx_cases_breached` ON `cases(isBreached)` — Instant count of overdue non-compliant cases.
* `idx_locations_case` ON `case_locations(caseId)` — 1:1 location join optimization.
* `idx_history_case_created` ON `case_status_history(caseId, createdAt)` — Chronological case timeline rendering.
* `idx_assignments_case_status` ON `case_assignments(caseId, status)` — Active field squad lookups.
* `idx_notifications_recipient` ON `notifications(recipientId, isRead)` — Instant unread count calculation.
* `idx_audit_timestamp` ON `audit_events(timestamp)` — Real-time municipal accountability audit stream.

---

## 5. Server-Side Pagination & Query Standards

The REST API implements standard server-side pagination:
```
GET /api/cases?page=1&limit=10&status=REPORTED&severity=Critical&sortBy=createdAt&sortOrder=desc
```

Response format:
```json
{
  "cases": [ ... ],
  "pagination": {
    "total": 42,
    "page": 1,
    "limit": 10,
    "totalPages": 5
  }
}
```

Backward compatibility:
For legacy endpoints expecting direct arrays, `CivicCaseService.getAllCases()` returns an array with an attached `.pagination` property and emits the standard `X-Total-Count` HTTP response header.

---

## 6. Seed Separation Strategy

* **Development Seed (`prisma/seeds/seed_dev.ts`)**:
  * Populates 5 departments, 4 ward zones, 6 categories, 5 SLA policies.
  * Creates 7 development users (admin, supervisor, field workers, operators, citizens).
  * Creates 16 realistic, highly structured cases in Sector 62 & NH-24 corridor with complete 1:1 locations, assignments, photographic evidence, comments, status histories, notifications, and audit records.
  * Executed automatically on initial boot if database is empty.
* **Production Seed (`prisma/seeds/seed_prod.ts`)**:
  * Initializes only foundational reference entities (Roles, Departments, Wards, Categories, standard SLA policies).
  * Contains zero mock cases, fictional coordinates, or synthetic user credentials.
