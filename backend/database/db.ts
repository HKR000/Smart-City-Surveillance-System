import Database from "libsql";
import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_FILE = path.join(DATA_DIR, "metropolis.db");
const SCHEMA_FILE = path.join(process.cwd(), "backend", "database", "schema.sql");

// Singleton connection instance
let dbInstance: Database.Database | null = null;

export function getDatabase(): Database.Database {
  if (!dbInstance) {
    dbInstance = new Database(DB_FILE);
    
    // Performance & Relational Integrity Pragmas (set busy_timeout first to handle WAL recovery cleanly)
    dbInstance.exec("PRAGMA busy_timeout = 5000;");
    dbInstance.exec("PRAGMA foreign_keys = ON;");
    dbInstance.exec("PRAGMA journal_mode = WAL;");
    dbInstance.exec("PRAGMA synchronous = NORMAL;");

    // Execute Schema DDL
    if (fs.existsSync(SCHEMA_FILE)) {
      const ddl = fs.readFileSync(SCHEMA_FILE, "utf-8");
      dbInstance.exec(ddl);
    }

    // Auto-seed reference data if development database is empty
    try {
      const row = dbInstance.prepare("SELECT COUNT(*) as count FROM departments").get() as { count: number } | undefined;
      if (!row || row.count === 0) {
        console.log("Database empty. Initializing with reference metadata...");
        import("../../prisma/seeds/seed_dev").then((mod) => {
          mod.seedDevelopment().catch(console.error);
        });
      }
    } catch (err) {
      console.warn("Could not check initial seed status:", err);
    }
  }
  return dbInstance;
}

export const db = getDatabase();

/**
 * Execute a sequence of operations inside an ACID transaction
 */
export function runTransaction<T>(callback: (db: Database.Database) => T): T {
  const database = getDatabase();
  database.exec("BEGIN TRANSACTION;");
  try {
    const result = callback(database);
    database.exec("COMMIT;");
    return result;
  } catch (error) {
    database.exec("ROLLBACK;");
    throw error;
  }
}

export default db;
