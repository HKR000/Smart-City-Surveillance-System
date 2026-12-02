import fs from "fs";
import path from "path";
import {
  CivicCity,
  CivicZone,
  CivicWard,
  CivicDepartment,
  CivicTeam,
  CivicWorker,
  RoutingRule,
} from "../../src/types";

export interface ForbiddenPairing {
  category: string;
  forbiddenDepartmentIds: string[];
  reason: string;
}

export interface RoutingConfigFile {
  city: CivicCity;
  zones: CivicZone[];
  wards: CivicWard[];
  departments: CivicDepartment[];
  teams: CivicTeam[];
  workers: CivicWorker[];
  rules: RoutingRule[];
  forbiddenPairings: ForbiddenPairing[];
}

export class RoutingRepository {
  private static configPath = path.resolve(process.cwd(), "data", "routing_config.json");
  private static config: RoutingConfigFile | null = null;

  public static initialize(): RoutingConfigFile {
    if (this.config) return this.config;

    try {
      if (fs.existsSync(this.configPath)) {
        const raw = fs.readFileSync(this.configPath, "utf-8");
        this.config = JSON.parse(raw);
        console.log(`[RoutingRepository] Successfully loaded routing config with ${this.config?.rules.length} rules and ${this.config?.departments.length} departments.`);
      } else {
        throw new Error(`Config file not found at ${this.configPath}`);
      }
    } catch (err) {
      console.error("[RoutingRepository] Failed to read routing config file:", err);
      throw err;
    }

    return this.config!;
  }

  private static ensureLoaded(): RoutingConfigFile {
    if (!this.config) {
      return this.initialize();
    }
    return this.config;
  }

  public static save(): void {
    if (!this.config) return;
    try {
      fs.writeFileSync(this.configPath, JSON.stringify(this.config, null, 2), "utf-8");
    } catch (err) {
      console.error("[RoutingRepository] Failed to save config to disk:", err);
    }
  }

  // Hierarchy getters
  public static getCity(): CivicCity {
    return this.ensureLoaded().city;
  }

  public static getZones(): CivicZone[] {
    return this.ensureLoaded().zones;
  }

  public static getZoneById(id: string): CivicZone | undefined {
    return this.ensureLoaded().zones.find((z) => z.id === id);
  }

  public static getWards(): CivicWard[] {
    return this.ensureLoaded().wards;
  }

  public static getWardById(id: string): CivicWard | undefined {
    return this.ensureLoaded().wards.find((w) => w.id === id);
  }

  public static getWardByTag(tag: string): CivicWard | undefined {
    const norm = tag.toLowerCase().trim();
    return this.ensureLoaded().wards.find((w) => 
      w.jurisdictionTag.toLowerCase().includes(norm) ||
      norm.includes(w.code.toLowerCase()) ||
      norm.includes(w.name.toLowerCase()) ||
      w.id.toLowerCase() === norm
    );
  }

  public static getDepartments(): CivicDepartment[] {
    return this.ensureLoaded().departments;
  }

  public static getDepartmentById(id: string): CivicDepartment | undefined {
    const norm = id.toLowerCase().trim();
    return this.ensureLoaded().departments.find((d) => 
      d.id.toLowerCase() === norm || 
      d.code.toLowerCase() === norm ||
      d.name.toLowerCase() === norm
    );
  }

  public static getTeams(departmentId?: string): CivicTeam[] {
    const teams = this.ensureLoaded().teams;
    if (departmentId) {
      return teams.filter((t) => t.departmentId === departmentId);
    }
    return teams;
  }

  public static getTeamById(id: string): CivicTeam | undefined {
    const norm = id.toLowerCase().trim();
    return this.ensureLoaded().teams.find((t) => 
      t.id.toLowerCase() === norm ||
      t.name.toLowerCase() === norm
    );
  }

  public static getWorkers(teamId?: string): CivicWorker[] {
    const workers = this.ensureLoaded().workers;
    if (teamId) {
      return workers.filter((w) => w.teamId === teamId);
    }
    return workers;
  }

  public static getWorkerById(id: string): CivicWorker | undefined {
    const norm = id.toLowerCase().trim();
    return this.ensureLoaded().workers.find((w) => 
      w.id.toLowerCase() === norm ||
      w.name.toLowerCase() === norm
    );
  }

  /**
   * Maps each team ID/name to its single authorized Team Head login username.
   */
  public static getTeamHeadUsername(teamIdOrName?: string): string {
    const map: Record<string, string> = {
      "team-valve-alpha": "field1",
      "rapid valve isolation crew alpha": "field1",
      "team-sewer-bravo": "field_jal_sewer",
      "deep sewer suction squad bravo": "field_jal_sewer",
      "team-power-substation": "field_pvvnl_sub1",
      "33kv substation quick response gang 1": "field_pvvnl_sub1",
      "team-power-lighting": "field_pvvnl_light2",
      "smart streetlight & low tension crew 2": "field_pvvnl_light2",
      "team-pwd-patch": "field_pwd_unit1",
      "rapid asphalt patching squad 4": "field_pwd_unit1",
      "team-pwd-highway": "field_pwd_flyover",
      "expressway structural & flyover unit 1": "field_pwd_flyover",
      "team-traffic-qrt": "field_traffic_alpha",
      "sector 62 traffic rapid squad alpha": "field_traffic_alpha",
      "team-sanitation-rapid": "field_sanitation_3",
      "solid waste compactor crew 3": "field_sanitation_3",
      "team-fire-rescue": "field_fire_hazmat1",
      "sector 62 hazmat & fire rescue company 1": "field_fire_hazmat1",
    };
    const key = (teamIdOrName || "").toLowerCase().trim();
    return map[key] || "field1";
  }

  // Rules getters & mutations
  public static getRules(): RoutingRule[] {
    return this.ensureLoaded().rules;
  }

  public static getRuleById(id: string): RoutingRule | undefined {
    return this.ensureLoaded().rules.find((r) => r.id === id);
  }

  public static saveRule(rule: RoutingRule): RoutingRule {
    const cfg = this.ensureLoaded();
    const existingIndex = cfg.rules.findIndex((r) => r.id === rule.id);
    const now = new Date().toISOString();
    
    if (existingIndex >= 0) {
      rule.updatedAt = now;
      cfg.rules[existingIndex] = rule;
    } else {
      rule.createdAt = now;
      rule.updatedAt = now;
      cfg.rules.push(rule);
    }

    // Keep sorted by priority descending
    cfg.rules.sort((a, b) => b.priority - a.priority);
    this.save();
    return rule;
  }

  public static deleteRule(id: string): boolean {
    const cfg = this.ensureLoaded();
    const initialLen = cfg.rules.length;
    cfg.rules = cfg.rules.filter((r) => r.id !== id);
    if (cfg.rules.length < initialLen) {
      this.save();
      return true;
    }
    return false;
  }

  public static toggleRule(id: string, enabled: boolean): RoutingRule | null {
    const rule = this.getRuleById(id);
    if (!rule) return null;
    rule.enabled = enabled;
    rule.updatedAt = new Date().toISOString();
    this.save();
    return rule;
  }

  public static getForbiddenPairings(): ForbiddenPairing[] {
    return this.ensureLoaded().forbiddenPairings;
  }

  // Workload tracking
  public static incrementTeamWorkload(teamId: string): void {
    const team = this.getTeamById(teamId);
    if (team) {
      team.activeCasesCount = (team.activeCasesCount || 0) + 1;
      if (team.activeCasesCount >= team.maxWorkload) {
        team.status = "BUSY";
      }
      this.save();
    }
  }

  public static decrementTeamWorkload(teamId: string): void {
    const team = this.getTeamById(teamId);
    if (team) {
      team.activeCasesCount = Math.max(0, (team.activeCasesCount || 0) - 1);
      if (team.activeCasesCount < team.maxWorkload && team.status === "BUSY") {
        team.status = "AVAILABLE";
      }
      this.save();
    }
  }

  public static getFullHierarchy() {
    const cfg = this.ensureLoaded();
    const normalizedDepartments = cfg.departments.map((d) => ({
      ...d,
      categorySpecializations: d.authorizedCategories || [],
      status: "ACTIVE",
    }));

    const normalizedTeams = cfg.teams.map((t) => {
      const leadWorker = cfg.workers.find((w) => w.id === t.leadWorkerId);
      return {
        ...t,
        assignedWards: t.assignedWardIds || [],
        specializations: t.specializations || [],
        currentWorkload: t.activeCasesCount ?? 0,
        maxConcurrentCapacity: t.maxWorkload ?? 5,
        availabilityStatus: t.status || "AVAILABLE",
        leadName: leadWorker ? leadWorker.name : `Lead (${t.leadWorkerId})`,
      };
    });

    const normalizedWorkers = cfg.workers.map((w) => ({
      ...w,
      activeCasesCount: 1,
    }));

    return {
      city: cfg.city,
      zones: cfg.zones.map((z) => ({
        ...z,
        wards: cfg.wards
          .filter((w) => z.wardIds.includes(w.id))
          .map((w) => ({
            ...w,
            departments: cfg.departments
              .filter((d) => d.jurisdictionalWards.includes(w.id))
              .map((d) => ({
                ...d,
                teams: cfg.teams
                  .filter((t) => t.departmentId === d.id && t.assignedWardIds.includes(w.id))
                  .map((t) => ({
                    ...t,
                    workers: cfg.workers.filter((wk) => wk.teamId === t.id),
                  })),
              })),
          })),
      })),
      wards: cfg.wards,
      departments: normalizedDepartments,
      teams: normalizedTeams,
      workers: normalizedWorkers,
      allDepartments: cfg.departments,
      allTeams: cfg.teams,
      allWorkers: cfg.workers,
      rulesCount: cfg.rules.length,
    };
  }
}
