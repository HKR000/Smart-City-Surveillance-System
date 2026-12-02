import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";

const JWT_SECRET = process.env.JWT_SECRET || "fallback_dev_secret_metropolis";
const JWT_EXPIRES_IN = "24h";

const USERS_FILE = path.join(process.cwd(), "dev-users.json");

// Helper to get users
function getUsers(): any[] {
  try {
    if (fs.existsSync(USERS_FILE)) {
      return JSON.parse(fs.readFileSync(USERS_FILE, "utf-8"));
    }
  } catch(e) {}
  return [];
}

// Helper to save users
function saveUsers(users: any[]) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

// Seed admin, field worker, and citizen
const users = getUsers();
let dirty = false;
if (!users.find(u => u.username === "admin")) {
  users.push({
    id: "admin-id-1",
    username: "admin",
    name: "Commander Sharma (ICCC Director)",
    passwordHash: bcrypt.hashSync("admin", 10),
    role: "Admin",
    department: "Integrated Command & Control Centre",
    badgeId: "ICCC-DIR-01"
  });
  dirty = true;
}
if (!users.find(u => u.username === "field1")) {
  users.push({
    id: "field-id-1",
    username: "field1",
    name: "Er. Ramesh Verma (Rapid Repair Unit 3)",
    passwordHash: bcrypt.hashSync("field123", 10),
    role: "Field_Worker",
    department: "Noida Jal Board",
    badgeId: "NJB-RR-03",
    phone: "+91-98112-44551"
  });
  dirty = true;
}
if (!users.find(u => u.username === "citizen1")) {
  users.push({
    id: "citizen-id-1",
    username: "citizen1",
    name: "Aakash Gupta (Resident)",
    passwordHash: bcrypt.hashSync("citizen123", 10),
    role: "Citizen",
    phone: "+91-98765-43210",
    ward: "Ward 14 (Sector 62)"
  });
  dirty = true;
}
if (dirty) {
  saveUsers(users);
}

export interface UserRegistrationMeta {
  name?: string;
  phone?: string;
  email?: string;
  department?: string;
  team?: string;
  badgeId?: string;
  ward?: string;
}

export class AuthService {
  static getFieldWorkers() {
    const users = getUsers();
    return users
      .filter((u: any) => u.role === "Field_Worker" || u.role?.toLowerCase().includes("field"))
      .map((u: any) => ({
        id: u.id,
        username: u.username,
        name: u.name || u.username,
        department: u.department || "Noida Jal Board",
        team: u.team || "Rapid Repair Unit 3",
        badgeId: u.badgeId || "NJB-RR-03",
        phone: u.phone || ""
      }));
  }

  static getDepartments() {
    const defaultDepts = [
      "Noida Jal Board",
      "Public Works Department (PWD)",
      "Power Discom (PVVNL)",
      "Traffic Police & Fire Services",
      "Noida Electrical Maintenance",
      "Municipal Solid Waste & Sanitation",
      "Integrated Command & Control Centre"
    ];
    const users = getUsers();
    const registeredDepts = users.map((u: any) => u.department).filter(Boolean);
    return Array.from(new Set([...defaultDepts, ...registeredDepts]));
  }

  static async registerUser(username: string, plainTextPass: string, role: string = "Citizen", meta?: UserRegistrationMeta) {
    const users = getUsers();
    const existing = users.find((u: any) => u.username.toLowerCase() === username.toLowerCase());
    if (existing) {
      throw new Error("Username already taken. Please choose another username.");
    }
    if ((role || "").toLowerCase().includes("admin") && users.some((u: any) => String(u.role || "").toLowerCase().includes("admin"))) {
      throw new Error("Only one Command Admin account is permitted. Please register as a Citizen or Field Ops.");
    }

    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(plainTextPass, saltRounds);

    const newUser = {
      id: "usr-" + Date.now().toString(),
      username,
      passwordHash,
      role: role || "Citizen",
      name: meta?.name || username,
      phone: meta?.phone,
      email: meta?.email,
      department: meta?.department,
      team: meta?.team,
      badgeId: meta?.badgeId,
      ward: meta?.ward,
      createdAt: new Date().toISOString()
    };
    
    users.push(newUser);
    saveUsers(users);

    // Also persist into relational SQLite users table if available
    try {
      const { db } = await import("../database/db");
      if (db) {
        const roleId = role.toLowerCase().includes("admin") ? "role_admin" : role.toLowerCase().includes("field") ? "role_field_worker" : "role_citizen";
        const emailVal = meta?.email || `${username.toLowerCase()}@metropolis.gov.in`;
        db.prepare(`
          INSERT OR IGNORE INTO users (id, username, email, phone, passwordHash, roleId, isActive, createdAt)
          VALUES (?, ?, ?, ?, ?, ?, 1, datetime('now'))
        `).run(newUser.id, newUser.username, emailVal, meta?.phone || null, passwordHash, roleId);

        if (roleId === "role_citizen") {
          db.prepare(`
            INSERT OR IGNORE INTO citizens (id, name, phone, email, address, wardZoneId, isVerified, createdAt)
            VALUES (?, ?, ?, ?, ?, ?, 1, datetime('now'))
          `).run("cit-" + Date.now().toString(), meta?.name || username, meta?.phone || null, emailVal, meta?.ward || "Sector 62, Noida", "w_ward14");
        }
      }
    } catch (dbErr) {
      console.warn("Could not insert user into relational database, saved in JSON store:", dbErr);
    }

    return { 
      id: newUser.id, 
      username: newUser.username, 
      role: newUser.role,
      name: newUser.name,
      department: newUser.department,
      team: newUser.team,
      badgeId: newUser.badgeId,
      phone: newUser.phone
    };
  }

  static async login(username: string, plainTextPass: string) {
    const users = getUsers();
    const user = users.find((u: any) => u.username === username);
    if (!user) {
      throw new Error("Invalid credentials");
    }

    const match = await bcrypt.compare(plainTextPass, user.passwordHash);
    if (!match) {
      throw new Error("Invalid credentials");
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return { 
      token, 
      user: { 
        id: user.id, 
        username: user.username, 
        role: user.role, 
        name: user.name || user.username,
        department: user.department,
        team: user.team,
        badgeId: user.badgeId,
        phone: user.phone,
        ward: user.ward
      } 
    };
  }

  static verifyToken(token: string) {
    try {
      return jwt.verify(token, JWT_SECRET);
    } catch (e) {
      return null;
    }
  }

  static getUserByUsername(username: string) {
    const allUsers = getUsers();
    return allUsers.find((u: any) => u.username?.toLowerCase() === username.toLowerCase()) || null;
  }

  static getAllUsers() {
    const allUsers = getUsers();
    return allUsers.map((u: any) => {
      const { passwordHash, ...safe } = u;
      return safe;
    });
  }
}
