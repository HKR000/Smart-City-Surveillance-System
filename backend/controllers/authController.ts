import { Request, Response } from "express";
import { AuthService } from "../services/AuthService";

export class AuthController {
  static async register(req: Request, res: Response): Promise<void> {
    try {
      const { username, password, role, name, phone, email, department, team, badgeId, ward } = req.body;
      
      if (!username || !password) {
        res.status(400).json({ error: "Username and password are required" });
        return;
      }
      
      const user = await AuthService.registerUser(username, password, role, {
        name,
        phone,
        email,
        department,
        team,
        badgeId,
        ward
      });
      res.status(201).json({ message: "Registration successful", user });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  }

  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { username, password, portalRole } = req.body;
      
      if (!username || !password) {
        res.status(400).json({ error: "Username and password are required" });
        return;
      }
      
      const result = await AuthService.login(username, password);

      // Strict portal-role isolation: block cross-portal login
      if (portalRole) {
        const expected = String(portalRole).toLowerCase();
        const actual = String(result.user?.role || "").toLowerCase();
        const matchesPortal =
          (expected === "citizen" && actual.includes("citizen")) ||
          (expected === "field_worker" && actual.includes("field")) ||
          (expected === "admin" && actual.includes("admin"));

        if (!matchesPortal) {
          const correctPortal = actual.includes("admin")
            ? "Command Authority (Portal 3)"
            : actual.includes("field")
            ? "Field Operations Portal (Portal 2)"
            : "Citizen Portal (Portal 1)";
          res.status(403).json({
            error: `Cross-Portal Login Blocked: Account "${result.user.username}" belongs to ${correctPortal}. Please switch to that portal gateway to sign in.`,
          });
          return;
        }
      }

      res.json(result);
    } catch (err: any) {
      res.status(401).json({ error: err.message });
    }
  }

  static async getFieldWorkers(req: Request, res: Response): Promise<void> {
    try {
      const fieldWorkers = AuthService.getFieldWorkers();
      res.json(fieldWorkers);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  static async getDepartments(req: Request, res: Response): Promise<void> {
    try {
      const departments = AuthService.getDepartments();
      res.json(departments);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  static async me(req: Request, res: Response): Promise<void> {
    const user = (req as any).user;
    if (!user || !user.username) {
      res.status(401).json({ error: "Not authenticated" });
      return;
    }

    const dbUser = AuthService.getUserByUsername(user.username);
    if (!dbUser) {
      res.status(401).json({ error: "User no longer exists in authorized database" });
      return;
    }

    const { passwordHash, ...safeUser } = dbUser;
    res.json({ user: safeUser });
  }

  static async getAllUsers(req: Request, res: Response): Promise<void> {
    try {
      const users = AuthService.getAllUsers();
      res.json(users);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
}
