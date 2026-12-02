-- Metropolis Smart City Relational Database DDL Schema
-- SQLite & PostgreSQL Compatible DDL with strict Foreign Keys, Constraints, and Indexes

PRAGMA foreign_keys = ON;

-- 1. Roles
CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  permissions TEXT NOT NULL,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 2. Departments
CREATE TABLE IF NOT EXISTS departments (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  contactEmail TEXT,
  contactPhone TEXT,
  isActive INTEGER NOT NULL DEFAULT 1,
  createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 3. Ward Zones
CREATE TABLE IF NOT EXISTS ward_zones (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  jurisdiction TEXT NOT NULL,
  centerLat REAL NOT NULL,
  centerLng REAL NOT NULL,
  createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 4. Users
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  email TEXT UNIQUE,
  phone TEXT,
  passwordHash TEXT NOT NULL,
  roleId TEXT NOT NULL REFERENCES roles(id),
  departmentId TEXT REFERENCES departments(id),
  isActive INTEGER NOT NULL DEFAULT 1,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 5. Citizens
CREATE TABLE IF NOT EXISTS citizens (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT UNIQUE,
  email TEXT,
  address TEXT,
  wardZoneId TEXT REFERENCES ward_zones(id),
  isVerified INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 6. Case Categories
CREATE TABLE IF NOT EXISTS case_categories (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  departmentId TEXT NOT NULL REFERENCES departments(id),
  defaultSlaHours INTEGER NOT NULL DEFAULT 24,
  isActive INTEGER NOT NULL DEFAULT 1
);

-- 7. Cases
CREATE TABLE IF NOT EXISTS cases (
  id TEXT PRIMARY KEY,
  caseNumber TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  categoryId TEXT NOT NULL REFERENCES case_categories(id),
  subcategory TEXT NOT NULL,
  severity TEXT NOT NULL, -- Critical, High, Medium, Low
  urgency TEXT NOT NULL,  -- Immediate, High, Normal, Low
  status TEXT NOT NULL,   -- REPORTED, RECEIVED, VALIDATING, VALIDATED, TRIAGED, ASSIGNED, ACKNOWLEDGED, IN_PROGRESS, AWAITING_INFORMATION, ESCALATED, RESOLVED, AWAITING_VERIFICATION, VERIFIED, CLOSED
  priorityScore INTEGER NOT NULL DEFAULT 50,
  departmentId TEXT NOT NULL REFERENCES departments(id),
  wardZoneId TEXT NOT NULL REFERENCES ward_zones(id),
  citizenId TEXT REFERENCES citizens(id),
  reporterName TEXT NOT NULL DEFAULT 'Citizen Reporter',
  reporterPhone TEXT,
  reporterRole TEXT NOT NULL DEFAULT 'Citizen',
  reportingSource TEXT NOT NULL DEFAULT 'Citizen SOS',
  slaDeadline TEXT NOT NULL,
  isBreached INTEGER NOT NULL DEFAULT 0,
  resolvedAt TEXT,
  verifiedAt TEXT,
  closedAt TEXT,
  imageUrl TEXT,
  confidenceScore INTEGER NOT NULL DEFAULT 85,
  sopReference TEXT,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 8. Case Locations (1:1 with Case)
CREATE TABLE IF NOT EXISTS case_locations (
  id TEXT PRIMARY KEY,
  caseId TEXT NOT NULL UNIQUE REFERENCES cases(id) ON DELETE CASCADE,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  address TEXT NOT NULL,
  landmark TEXT,
  wardZoneId TEXT REFERENCES ward_zones(id)
);

-- 9. Case Status History
CREATE TABLE IF NOT EXISTS case_status_history (
  id TEXT PRIMARY KEY,
  caseId TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  fromStatus TEXT,
  toStatus TEXT NOT NULL,
  changedById TEXT REFERENCES users(id),
  changedByName TEXT NOT NULL DEFAULT 'System',
  changedByRole TEXT NOT NULL DEFAULT 'System',
  reason TEXT,
  metadata TEXT,
  createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 10. Case Assignments
CREATE TABLE IF NOT EXISTS case_assignments (
  id TEXT PRIMARY KEY,
  caseId TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  assignedTeam TEXT NOT NULL,
  assignedOfficerId TEXT REFERENCES users(id),
  assignedOfficerName TEXT,
  assignedById TEXT REFERENCES users(id),
  assignedAt TEXT NOT NULL DEFAULT (datetime('now')),
  unassignedAt TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, COMPLETED, REASSIGNED, CANCELLED
  notes TEXT
);

-- 11. Case Evidence
CREATE TABLE IF NOT EXISTS case_evidence (
  id TEXT PRIMARY KEY,
  caseId TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  mediaType TEXT NOT NULL, -- photo, video, telemetry, report
  url TEXT NOT NULL,
  caption TEXT,
  hash TEXT,
  uploadedById TEXT REFERENCES users(id),
  uploaderName TEXT NOT NULL DEFAULT 'System',
  createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 12. Case Comments
CREATE TABLE IF NOT EXISTS case_comments (
  id TEXT PRIMARY KEY,
  caseId TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  authorId TEXT REFERENCES users(id),
  authorName TEXT NOT NULL,
  authorRole TEXT NOT NULL,
  isInternal INTEGER NOT NULL DEFAULT 0,
  text TEXT NOT NULL,
  createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 13. SLA Policies
CREATE TABLE IF NOT EXISTS sla_policies (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  departmentId TEXT NOT NULL REFERENCES departments(id),
  categoryId TEXT REFERENCES case_categories(id),
  severity TEXT NOT NULL,
  targetResolutionHours INTEGER NOT NULL,
  warningThresholdPct INTEGER NOT NULL DEFAULT 70,
  atRiskThresholdPct INTEGER NOT NULL DEFAULT 85,
  escalationTiersJson TEXT NOT NULL,
  isActive INTEGER NOT NULL DEFAULT 1,
  createdAt TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 14. Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  recipientId TEXT REFERENCES users(id),
  recipientRole TEXT,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL,
  caseId TEXT REFERENCES cases(id) ON DELETE CASCADE,
  isRead INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 15. Audit Events
CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY,
  entityType TEXT NOT NULL,
  entityId TEXT NOT NULL,
  action TEXT NOT NULL,
  actorId TEXT REFERENCES users(id),
  actorName TEXT NOT NULL,
  actorRole TEXT NOT NULL,
  detailsJson TEXT NOT NULL,
  timestamp TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Performance & Query Optimization Indexes
CREATE INDEX IF NOT EXISTS idx_cases_status_created ON cases(status, createdAt);
CREATE INDEX IF NOT EXISTS idx_cases_department ON cases(departmentId);
CREATE INDEX IF NOT EXISTS idx_cases_ward ON cases(wardZoneId);
CREATE INDEX IF NOT EXISTS idx_cases_severity ON cases(severity);
CREATE INDEX IF NOT EXISTS idx_cases_deadline ON cases(slaDeadline);
CREATE INDEX IF NOT EXISTS idx_cases_breached ON cases(isBreached);
CREATE INDEX IF NOT EXISTS idx_cases_number ON cases(caseNumber);

CREATE INDEX IF NOT EXISTS idx_locations_case ON case_locations(caseId);
CREATE INDEX IF NOT EXISTS idx_locations_ward ON case_locations(wardZoneId);

CREATE INDEX IF NOT EXISTS idx_history_case_created ON case_status_history(caseId, createdAt);
CREATE INDEX IF NOT EXISTS idx_assignments_case_status ON case_assignments(caseId, status);
CREATE INDEX IF NOT EXISTS idx_assignments_officer ON case_assignments(assignedOfficerId);

CREATE INDEX IF NOT EXISTS idx_evidence_case ON case_evidence(caseId);
CREATE INDEX IF NOT EXISTS idx_comments_case_created ON case_comments(caseId, createdAt);

CREATE INDEX IF NOT EXISTS idx_sla_dept_severity ON sla_policies(departmentId, severity);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications(recipientId, isRead);
CREATE INDEX IF NOT EXISTS idx_notifications_role ON notifications(recipientRole, isRead);

CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_events(entityType, entityId);
CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_events(timestamp);
