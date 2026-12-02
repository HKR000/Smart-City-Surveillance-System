import { db, runTransaction } from "../database/db";
import { 
  CivicCase, 
  CivicCaseStatus, 
  CivicAuditEvent, 
  CivicEvidence, 
  CivicComment, 
  IncidentSeverity, 
  CivicUrgency 
} from "../../src/types";

export interface CaseQueryFilters {
  status?: CivicCaseStatus | string;
  department?: string;
  departmentId?: string;
  severity?: string;
  wardZone?: string;
  wardZoneId?: string;
  type?: string;
  search?: string;
  assignedTeam?: string;
  assignedAuthority?: string;
  page?: number;
  limit?: number;
  sortBy?: "createdAt" | "slaDeadline" | "severity" | "status" | "priorityScore";
  sortOrder?: "asc" | "desc";
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export class CivicCaseRepository {
  /**
   * Helper: Resolve Department ID from Name or Code
   */
  private static resolveDepartmentId(deptNameOrCode?: string): string {
    if (!deptNameOrCode) return "dept-jal-board";
    const row = db.prepare(`
      SELECT id FROM departments 
      WHERE id = ? OR code = ? OR name LIKE ? 
      LIMIT 1
    `).get(deptNameOrCode, deptNameOrCode, `%${deptNameOrCode}%`) as { id: string } | undefined;
    return row ? row.id : "dept-jal-board";
  }

  /**
   * Helper: Resolve Ward Zone ID
   */
  private static resolveWardZoneId(wardNameOrCode?: string): string {
    if (!wardNameOrCode) return "ward-14";
    const row = db.prepare(`
      SELECT id FROM ward_zones 
      WHERE id = ? OR code = ? OR name LIKE ? 
      LIMIT 1
    `).get(wardNameOrCode, wardNameOrCode, `%${wardNameOrCode}%`) as { id: string } | undefined;
    return row ? row.id : "ward-14";
  }

  /**
   * Helper: Resolve Category ID
   */
  private static resolveCategoryId(catNameOrCode?: string): string {
    if (!catNameOrCode) return "cat-water";
    const row = db.prepare(`
      SELECT id FROM case_categories 
      WHERE id = ? OR code = ? OR name LIKE ? 
      LIMIT 1
    `).get(catNameOrCode, catNameOrCode, `%${catNameOrCode}%`) as { id: string } | undefined;
    return row ? row.id : "cat-water";
  }

  /**
   * Map raw relational database rows to typed CivicCase
   */
  private static hydrateCase(
    caseRow: any,
    locationRow?: any,
    evidenceRows: any[] = [],
    commentRows: any[] = [],
    assignmentRows: any[] = [],
    auditRows: any[] = []
  ): CivicCase {
    const activeAssignment = assignmentRows.find((a) => a.status === "ACTIVE") || assignmentRows[0];

    const evidence: CivicEvidence[] = evidenceRows.map((e) => ({
      id: e.id,
      type: (e.mediaType as any) || "photo",
      url: e.url,
      caption: e.caption || undefined,
      timestamp: e.createdAt,
      uploader: e.uploaderName || "System",
    }));

    const comments: CivicComment[] = commentRows.map((c) => ({
      id: c.id,
      timestamp: c.createdAt,
      author: c.authorName,
      role: c.authorRole,
      isInternal: !!c.isInternal,
      text: c.text,
    }));

    const auditHistory: CivicAuditEvent[] = auditRows.map((a) => {
      let details: any = {};
      try {
        details = JSON.parse(a.detailsJson || "{}");
      } catch {
        details = {};
      }
      return {
        id: a.id,
        caseId: caseRow.caseNumber || caseRow.id,
        timestamp: a.timestamp,
        actor: {
          id: a.actorId || "system",
          name: a.actorName,
          role: a.actorRole,
        },
        action: a.action,
        status: "SUCCESS",
        justification: details.justification || `Action ${a.action} executed.`,
        metadata: details,
      };
    });

    const lat = locationRow ? locationRow.lat : 28.6273;
    const lng = locationRow ? locationRow.lng : 77.3725;
    const address = locationRow ? locationRow.address : "Sector 62, Noida";
    const landmark = locationRow ? locationRow.landmark : undefined;

    return {
      id: caseRow.caseNumber || caseRow.id,
      title: caseRow.title,
      type: (caseRow.categoryCode === "WATER_SUPPLY" ? "Utility" :
             caseRow.categoryCode === "FIRE_SAFETY" ? "PublicSafety" :
             caseRow.categoryCode === "ROAD_INFRA" ? "Infrastructure" :
             caseRow.categoryCode === "SANITATION" ? "Sanitation" :
             caseRow.categoryCode === "TRAFFIC_HAZARD" ? "Traffic" : "Infrastructure") as any,
      category: caseRow.categoryName || "General Municipal",
      subcategory: caseRow.subcategory || "General",
      description: caseRow.description,
      reporter: {
        name: caseRow.reporterName || "Citizen Reporter",
        phone: caseRow.reporterPhone || undefined,
        role: (caseRow.reporterRole as any) || "Citizen",
      },
      location: {
        lat,
        lng,
        address,
        landmark,
      },
      wardZone: caseRow.wardName || "Ward 14 - Sector 62",
      severity: (caseRow.severity as IncidentSeverity) || "Medium",
      urgency: (caseRow.urgency as CivicUrgency) || "Normal",
      confidence: caseRow.confidenceScore || 85,
      provenance: "LIVE",
      status: (caseRow.status as CivicCaseStatus) || "REPORTED",
      department: caseRow.departmentName || "Noida Authority",
      assignedAuthority: activeAssignment ? activeAssignment.assignedOfficerName : undefined,
      assignedTeam: activeAssignment ? activeAssignment.assignedTeam : undefined,
      sla: {
        targetResolutionHours: caseRow.defaultSlaHours || 24,
        deadline: caseRow.slaDeadline,
        isBreached: !!caseRow.isBreached,
      },
      milestones: {
        reported_at: caseRow.createdAt,
        assigned_at: activeAssignment ? activeAssignment.assignedAt : undefined,
        resolved_at: caseRow.resolvedAt || undefined,
        verified_at: caseRow.verifiedAt || undefined,
        closed_at: caseRow.closedAt || undefined,
      },
      evidence,
      comments,
      internalNotes: [],
      citizenCommunication: comments
        .filter((c) => !c.isInternal)
        .map((c) => ({
          id: `cc-${c.id}`,
          timestamp: c.timestamp,
          channel: "PORTAL" as const,
          message: c.text,
          sentBy: c.author,
        })),
      aiRecommendations: {
        suggestedDepartment: caseRow.departmentName,
        suggestedSeverity: caseRow.severity,
        confidenceScore: caseRow.confidenceScore || 85,
        sopReference: caseRow.sopReference || undefined,
      },
      humanDecisions: [],
      auditHistory,
      createdAt: caseRow.createdAt,
      updatedAt: caseRow.updatedAt,
      imageUrl: caseRow.imageUrl || (evidence[0]?.url) || undefined,
      sopStep: caseRow.sopReference || undefined,
      reportingSource: caseRow.reportingSource || "citizen report",
    };
  }

  /**
   * Get all cases with server-side filtering, sorting, and pagination
   */
  static async getAll(filters: CaseQueryFilters = {}): Promise<CivicCase[] & { pagination: any }> {
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20));
    const offset = (page - 1) * limit;

    const whereClauses: string[] = ["1=1"];
    const params: any[] = [];

    if (filters.status && filters.status !== "ALL") {
      whereClauses.push("c.status = ?");
      params.push(filters.status);
    }

    if (filters.severity && filters.severity !== "ALL") {
      whereClauses.push("c.severity = ?");
      params.push(filters.severity);
    }

    if (filters.department && filters.department !== "ALL") {
      whereClauses.push("(d.name LIKE ? OR d.code = ?)");
      params.push(`%${filters.department}%`, filters.department);
    }

    if (filters.wardZone && filters.wardZone !== "ALL") {
      whereClauses.push("(w.name LIKE ? OR w.code = ?)");
      params.push(`%${filters.wardZone}%`, filters.wardZone);
    }

    if (filters.search) {
      const q = `%${filters.search.toLowerCase()}%`;
      whereClauses.push("(LOWER(c.title) LIKE ? OR LOWER(c.description) LIKE ? OR LOWER(c.caseNumber) LIKE ? OR LOWER(c.subcategory) LIKE ?)");
      params.push(q, q, q, q);
    }

    if (filters.assignedTeam && filters.assignedTeam !== "ALL") {
      whereClauses.push("EXISTS (SELECT 1 FROM case_assignments ca WHERE ca.caseId = c.id AND ca.status = 'ACTIVE' AND ca.assignedTeam LIKE ?)");
      params.push(`%${filters.assignedTeam}%`);
    }

    const whereSql = whereClauses.join(" AND ");

    // 1. Get Total Count for Pagination
    const countSql = `
      SELECT COUNT(*) as count 
      FROM cases c
      JOIN departments d ON c.departmentId = d.id
      JOIN ward_zones w ON c.wardZoneId = w.id
      WHERE ${whereSql}
    `;
    const countRow = db.prepare(countSql).get(...params) as { count: number };
    const total = countRow ? countRow.count : 0;
    const totalPages = Math.ceil(total / limit) || 1;

    // 2. Sorting
    const sortField = filters.sortBy || "createdAt";
    const sortOrder = filters.sortOrder === "asc" ? "ASC" : "DESC";
    const validSortFields: Record<string, string> = {
      createdAt: "c.createdAt",
      slaDeadline: "c.slaDeadline",
      severity: "c.severity",
      status: "c.status",
      priorityScore: "c.priorityScore",
    };
    const orderSql = validSortFields[sortField] ? `${validSortFields[sortField]} ${sortOrder}` : `c.createdAt DESC`;

    // 3. Paginated Query
    const querySql = `
      SELECT 
        c.*,
        cat.code as categoryCode,
        cat.name as categoryName,
        cat.defaultSlaHours,
        d.code as departmentCode,
        d.name as departmentName,
        w.code as wardCode,
        w.name as wardName,
        l.lat,
        l.lng,
        l.address,
        l.landmark
      FROM cases c
      JOIN case_categories cat ON c.categoryId = cat.id
      JOIN departments d ON c.departmentId = d.id
      JOIN ward_zones w ON c.wardZoneId = w.id
      LEFT JOIN case_locations l ON c.id = l.caseId
      WHERE ${whereSql}
      ORDER BY ${orderSql}
      LIMIT ? OFFSET ?
    `;

    const caseRows = db.prepare(querySql).all(...params, limit, offset);

    // 4. Batch fetch sub-records for returned cases
    const caseDbIds = caseRows.map((r: any) => r.id);
    const caseNumbers = caseRows.map((r: any) => r.caseNumber);
    const allQueryIds = [...new Set([...caseDbIds, ...caseNumbers])];

    let evidenceMap = new Map<string, any[]>();
    let commentMap = new Map<string, any[]>();
    let assignmentMap = new Map<string, any[]>();
    let auditMap = new Map<string, any[]>();

    if (allQueryIds.length > 0) {
      const placeholders = allQueryIds.map(() => "?").join(",");

      const evidenceRows = db.prepare(`
        SELECT * FROM case_evidence 
        WHERE caseId IN (${placeholders}) 
        ORDER BY createdAt ASC
      `).all(...allQueryIds);
      for (const e of evidenceRows as any[]) {
        const list = evidenceMap.get(e.caseId) || [];
        list.push(e);
        evidenceMap.set(e.caseId, list);
      }

      const commentRows = db.prepare(`
        SELECT * FROM case_comments 
        WHERE caseId IN (${placeholders}) 
        ORDER BY createdAt ASC
      `).all(...allQueryIds);
      for (const c of commentRows as any[]) {
        const list = commentMap.get(c.caseId) || [];
        list.push(c);
        commentMap.set(c.caseId, list);
      }

      const assignmentRows = db.prepare(`
        SELECT * FROM case_assignments 
        WHERE caseId IN (${placeholders}) 
        ORDER BY assignedAt DESC
      `).all(...allQueryIds);
      for (const a of assignmentRows as any[]) {
        const list = assignmentMap.get(a.caseId) || [];
        list.push(a);
        assignmentMap.set(a.caseId, list);
      }

      const auditRows = db.prepare(`
        SELECT * FROM audit_events 
        WHERE entityType = 'CASE' AND entityId IN (${placeholders}) 
        ORDER BY timestamp ASC
      `).all(...allQueryIds);
      for (const a of auditRows as any[]) {
        const list = auditMap.get(a.entityId) || [];
        list.push(a);
        auditMap.set(a.entityId, list);
      }
    }

    // 5. Hydrate cases
    const cases: CivicCase[] = caseRows.map((row: any) => {
      const ev = evidenceMap.get(row.id) || evidenceMap.get(row.caseNumber) || [];
      const comm = commentMap.get(row.id) || commentMap.get(row.caseNumber) || [];
      const assign = assignmentMap.get(row.id) || assignmentMap.get(row.caseNumber) || [];
      const aud = auditMap.get(row.id) || auditMap.get(row.caseNumber) || [];

      return this.hydrateCase(
        row,
        { lat: row.lat, lng: row.lng, address: row.address, landmark: row.landmark },
        ev,
        comm,
        assign,
        aud
      );
    });

    // Attach pagination metadata
    const result = cases as CivicCase[] & { pagination: any };
    result.pagination = {
      total,
      page,
      limit,
      totalPages,
    };

    return result;
  }

  /**
   * Get Case by ID or CaseNumber with full relational graph
   */
  static async getById(id: string): Promise<CivicCase | null> {
    const caseRow = db.prepare(`
      SELECT 
        c.*,
        cat.code as categoryCode,
        cat.name as categoryName,
        cat.defaultSlaHours,
        d.code as departmentCode,
        d.name as departmentName,
        w.code as wardCode,
        w.name as wardName,
        l.lat,
        l.lng,
        l.address,
        l.landmark
      FROM cases c
      JOIN case_categories cat ON c.categoryId = cat.id
      JOIN departments d ON c.departmentId = d.id
      JOIN ward_zones w ON c.wardZoneId = w.id
      LEFT JOIN case_locations l ON c.id = l.caseId
      WHERE c.id = ? OR c.caseNumber = ?
      LIMIT 1
    `).get(id, id) as any;

    if (!caseRow) return null;

    const queryIds = [caseRow.id, caseRow.caseNumber];
    const placeholders = queryIds.map(() => "?").join(",");

    const evidenceRows = db.prepare(`
      SELECT * FROM case_evidence WHERE caseId IN (${placeholders}) ORDER BY createdAt ASC
    `).all(...queryIds);

    const commentRows = db.prepare(`
      SELECT * FROM case_comments WHERE caseId IN (${placeholders}) ORDER BY createdAt ASC
    `).all(...queryIds);

    const assignmentRows = db.prepare(`
      SELECT * FROM case_assignments WHERE caseId IN (${placeholders}) ORDER BY assignedAt DESC
    `).all(...queryIds);

    const auditRows = db.prepare(`
      SELECT * FROM audit_events WHERE entityType = 'CASE' AND entityId IN (${placeholders}) ORDER BY timestamp ASC
    `).all(...queryIds);

    return this.hydrateCase(
      caseRow,
      { lat: caseRow.lat, lng: caseRow.lng, address: caseRow.address, landmark: caseRow.landmark },
      evidenceRows,
      commentRows,
      assignmentRows,
      auditRows
    );
  }

  /**
   * Create a new Case transactionally with location, initial assignment, and audit trail
   */
  static async create(input: Partial<CivicCase> & { category?: string; subcategory?: string }): Promise<CivicCase> {
    return runTransaction((database) => {
      const dbId = `case-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const caseNumber = input.id && input.id.startsWith("CASE-")
        ? input.id
        : `CASE-2026-${String(Math.floor(1000 + Math.random() * 9000))}`;

      const deptId = this.resolveDepartmentId(input.department);
      const wardId = this.resolveWardZoneId(input.wardZone);
      const catId = this.resolveCategoryId(input.category || input.subcategory);

      const now = new Date().toISOString();
      const slaHours = input.sla?.targetResolutionHours || 24;
      const slaDeadline = input.sla?.deadline || new Date(Date.now() + slaHours * 3600 * 1000).toISOString();

      // 1. Insert Case
      database.prepare(`
        INSERT INTO cases (
          id, caseNumber, title, description, categoryId, subcategory, severity, urgency, status,
          priorityScore, departmentId, wardZoneId, citizenId, reporterName, reporterPhone, reporterRole,
          reportingSource, slaDeadline, isBreached, imageUrl, confidenceScore, sopReference, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        dbId,
        caseNumber,
        input.title || "Civic Incident",
        input.description || "Reported via platform",
        catId,
        input.subcategory || "General Hazard",
        input.severity || "Medium",
        input.urgency || "Normal",
        input.status || "REPORTED",
        input.confidence || 85,
        deptId,
        wardId,
        null,
        input.reporter?.name || "Citizen Reporter",
        input.reporter?.phone || null,
        input.reporter?.role || "Citizen",
        input.reportingSource || "Citizen SOS",
        slaDeadline,
        input.sla?.isBreached ? 1 : 0,
        input.imageUrl || null,
        input.confidence || 85,
        input.sopStep || null,
        now,
        now
      );

      // 2. Insert Location (1:1)
      const lat = input.location?.lat ?? 28.6273;
      const lng = input.location?.lng ?? 77.3725;
      const address = input.location?.address || "Sector 62, Noida";
      const landmark = input.location?.landmark || null;

      database.prepare(`
        INSERT INTO case_locations (id, caseId, lat, lng, address, landmark, wardZoneId)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(`loc-${dbId}`, dbId, lat, lng, address, landmark, wardId);

      // 3. Insert Initial Status History
      database.prepare(`
        INSERT INTO case_status_history (id, caseId, fromStatus, toStatus, changedById, changedByName, changedByRole, reason, metadata, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        `hist-${dbId}-init`,
        dbId,
        null,
        input.status || "REPORTED",
        null,
        input.reporter?.name || "Citizen",
        input.reporter?.role || "Citizen",
        "Initial case registration.",
        JSON.stringify({ reportingSource: input.reportingSource }),
        now
      );

      // 4. Insert Initial Assignment if defined
      if (input.assignedTeam) {
        database.prepare(`
          INSERT INTO case_assignments (id, caseId, assignedTeam, assignedOfficerId, assignedOfficerName, assignedById, assignedAt, status, notes)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?)
        `).run(
          `assign-${dbId}`,
          dbId,
          input.assignedTeam,
          null,
          input.assignedAuthority || null,
          null,
          now,
          "Initial triage assignment"
        );
      }

      // 5. Insert Evidence if provided
      if (input.evidence && input.evidence.length > 0) {
        const insertEv = database.prepare(`
          INSERT INTO case_evidence (id, caseId, mediaType, url, caption, hash, uploaderName, createdAt)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `);
        for (const e of input.evidence) {
          insertEv.run(
            e.id || `ev-${dbId}-${Date.now()}`,
            dbId,
            e.type || "photo",
            e.url,
            e.caption || null,
            null,
            e.uploader || input.reporter?.name || "Citizen",
            now
          );
        }
      }

      // 6. Insert Audit Event
      database.prepare(`
        INSERT INTO audit_events (id, entityType, entityId, action, actorId, actorName, actorRole, detailsJson, timestamp)
        VALUES (?, 'CASE', ?, 'CASE_CREATED', null, ?, ?, ?, ?)
      `).run(
        `aud-${dbId}`,
        caseNumber,
        input.reporter?.name || "Citizen",
        input.reporter?.role || "Citizen",
        JSON.stringify({ title: input.title, severity: input.severity, location: { lat, lng, address } }),
        now
      );

      // 7. Insert Notification for Admin for every citizen report
      database.prepare(`
        INSERT INTO notifications (id, recipientRole, title, message, type, caseId, isRead, createdAt)
        VALUES (?, 'Admin', ?, ?, ?, ?, 0, ?)
      `).run(
        `notif-${dbId}`,
        `${input.severity?.toUpperCase() || "NEW"} CASE: ${input.title}`,
        `New case reported by citizen at ${address}. Immediate operational review required.`,
        input.severity === "Critical" ? "EMERGENCY_ALERT" : "INFO",
        dbId,
        now
      );

      // Return hydrated case
      const created = this.getById(caseNumber);
      if (!created) throw new Error("Failed to retrieve created case");
      return created as any;
    });
  }

  /**
   * Update an existing case
   */
  static async update(target: CivicCase | string, updates: Partial<CivicCase> = {}): Promise<CivicCase | null> {
    const id = typeof target === "string" ? target : target.id;
    const existing = await this.getById(id);
    if (!existing) return null;

    const dbCaseRow = db.prepare(`
      SELECT id, caseNumber, status FROM cases WHERE id = ? OR caseNumber = ? LIMIT 1
    `).get(id, id) as { id: string; caseNumber: string; status: string } | undefined;

    if (!dbCaseRow) return null;
    const realDbId = dbCaseRow.id;
    const now = new Date().toISOString();

    return runTransaction((database) => {
      // Update case fields
      if (updates.status && updates.status !== dbCaseRow.status) {
        database.prepare(`
          UPDATE cases 
          SET status = ?, updatedAt = ? 
          WHERE id = ?
        `).run(updates.status, now, realDbId);

        database.prepare(`
          INSERT INTO case_status_history (id, caseId, fromStatus, toStatus, changedByName, changedByRole, reason, createdAt)
          VALUES (?, ?, ?, ?, 'Supervisor', 'Supervisor', 'Case status transition', ?)
        `).run(`hist-${realDbId}-${Date.now()}`, realDbId, dbCaseRow.status, updates.status, now);

        database.prepare(`
          INSERT INTO audit_events (id, entityType, entityId, action, actorId, actorName, actorRole, detailsJson, timestamp)
          VALUES (?, 'CASE', ?, 'STATUS_TRANSITION', null, 'Supervisor', 'Supervisor', ?, ?)
        `).run(
          `aud-${realDbId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          dbCaseRow.caseNumber || realDbId,
          JSON.stringify({ fromStatus: dbCaseRow.status, toStatus: updates.status }),
          now
        );
      }

      if (updates.auditHistory && updates.auditHistory.length > 0) {
        const lastAudit = updates.auditHistory[updates.auditHistory.length - 1];
        if (lastAudit && lastAudit.action !== 'CASE_CREATED') {
          let validActorId: string | null = null;
          if (lastAudit.actor?.id) {
            const userExists = database.prepare("SELECT id FROM users WHERE id = ?").get(lastAudit.actor.id);
            if (userExists) validActorId = lastAudit.actor.id;
          }

          database.prepare(`
            INSERT OR IGNORE INTO audit_events (id, entityType, entityId, action, actorId, actorName, actorRole, detailsJson, timestamp)
            VALUES (?, 'CASE', ?, ?, ?, ?, ?, ?, ?)
          `).run(
            lastAudit.id || `aud-${realDbId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            dbCaseRow.caseNumber || realDbId,
            lastAudit.action,
            validActorId,
            lastAudit.actor?.name || "System",
            lastAudit.actor?.role || "System",
            JSON.stringify(lastAudit.metadata || { justification: lastAudit.justification }),
            lastAudit.timestamp || now
          );
        }
      }

      if (updates.assignedTeam) {
        database.prepare(`
          UPDATE case_assignments SET status = 'REASSIGNED', unassignedAt = ? WHERE caseId = ? AND status = 'ACTIVE'
        `).run(now, realDbId);

        database.prepare(`
          INSERT INTO case_assignments (id, caseId, assignedTeam, assignedOfficerName, assignedAt, status)
          VALUES (?, ?, ?, ?, ?, 'ACTIVE')
        `).run(`assign-${realDbId}-${Date.now()}`, realDbId, updates.assignedTeam, updates.assignedAuthority || null, now);
      }

      if (updates.department) {
        const deptId = this.resolveDepartmentId(updates.department);
        database.prepare(`UPDATE cases SET departmentId = ?, updatedAt = ? WHERE id = ?`).run(deptId, now, realDbId);
      }

      if (updates.sla) {
        database.prepare(`
          UPDATE cases 
          SET isBreached = ?, slaDeadline = ?, updatedAt = ? 
          WHERE id = ?
        `).run(updates.sla.isBreached ? 1 : 0, updates.sla.deadline, now, realDbId);
      }

      const refreshed = this.getById(realDbId);
      return refreshed;
    });
  }

  /**
   * Append an audit event to a case
   */
  static async appendAudit(caseId: string, auditEvent: CivicAuditEvent): Promise<boolean> {
    db.prepare(`
      INSERT INTO audit_events (id, entityType, entityId, action, actorId, actorName, actorRole, detailsJson, timestamp)
      VALUES (?, 'CASE', ?, ?, ?, ?, ?, ?, ?)
    `).run(
      auditEvent.id || `aud-${Date.now()}`,
      caseId,
      auditEvent.action,
      auditEvent.actor?.id || null,
      auditEvent.actor?.name || "System",
      auditEvent.actor?.role || "System",
      JSON.stringify(auditEvent.metadata || {}),
      auditEvent.timestamp || new Date().toISOString()
    );
    return true;
  }
}
