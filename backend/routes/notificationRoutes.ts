import { Router, Request, Response } from "express";
import { db } from "../database/db";

const router = Router();

// GET /api/notifications - List notifications with pagination
router.get("/", (req: Request, res: Response) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const offset = (page - 1) * limit;
    const role = (req.query.role as string) || "Admin";

    const countRow = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN isRead = 0 THEN 1 ELSE 0 END) as unreadCount
      FROM notifications
      WHERE recipientRole = ? OR recipientRole IS NULL
    `).get(role) as { total: number; unreadCount: number };

    const total = countRow ? countRow.total : 0;
    const unreadCount = countRow ? (countRow.unreadCount || 0) : 0;
    const totalPages = Math.ceil(total / limit) || 1;

    const notifications = db.prepare(`
      SELECT 
        n.*,
        c.title as caseTitle,
        c.caseNumber,
        c.severity as caseSeverity
      FROM notifications n
      LEFT JOIN cases c ON n.caseId = c.id
      WHERE n.recipientRole = ? OR n.recipientRole IS NULL
      ORDER BY n.createdAt DESC
      LIMIT ? OFFSET ?
    `).all(role, limit, offset);

    res.json({
      notifications: notifications.map((n: any) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        type: n.type,
        caseId: n.caseId,
        caseNumber: n.caseNumber,
        isRead: !!n.isRead,
        createdAt: n.createdAt,
      })),
      unreadCount,
      pagination: {
        total,
        page,
        limit,
        totalPages,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/notifications/:id/read - Mark notification as read
router.patch("/:id/read", (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    db.prepare(`UPDATE notifications SET isRead = 1 WHERE id = ?`).run(id);
    res.json({ success: true, message: "Notification marked as read." });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/notifications/read-all - Mark all as read
router.post("/read-all", (req: Request, res: Response) => {
  try {
    const role = (req.body.role as string) || "Admin";
    db.prepare(`UPDATE notifications SET isRead = 1 WHERE recipientRole = ? OR recipientRole IS NULL`).run(role);
    res.json({ success: true, message: "All notifications marked as read." });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/notifications - Create a new notification
router.post("/", (req: Request, res: Response) => {
  try {
    const { title, message, type, caseId, recipientRole } = req.body;
    if (!title || !message) {
      return res.status(400).json({ error: "Title and message are required." });
    }

    const id = `notif-${Date.now()}`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO notifications (id, recipientRole, title, message, type, caseId, isRead, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, 0, ?)
    `).run(id, recipientRole || "Admin", title, message, type || "INFO", caseId || null, now);

    res.status(201).json({ success: true, id, message: "Notification dispatched." });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
