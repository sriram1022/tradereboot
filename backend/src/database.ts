import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";

// Project root directory
export const projectRoot = path.resolve(
  __dirname,
  "../.."
);

// Data directory
export const dataDirectory = path.join(
  projectRoot,
  "data"
);

// Ensure data directory exists
fs.mkdirSync(dataDirectory, {
  recursive: true
});

// Master database path
const masterDbPath = path.join(
  dataDirectory,
  "masters.sqlite"
);

// Application database path
const appDbPath = path.join(
  dataDirectory,
  "app.sqlite"
);

// Verify supplied master database exists
if (!fs.existsSync(masterDbPath)) {
  throw new Error(
    `Master database not found: ${masterDbPath}`
  );
}

// Open master database in read-only mode
export const masterDb = new Database(
  masterDbPath,
  {
    readonly: true,
    fileMustExist: true
  }
);

// Open or create application database
export const appDb = new Database(appDbPath);

// Database settings
appDb.pragma("journal_mode = WAL");
appDb.pragma("foreign_keys = ON");

// Create application tables
appDb.exec(`
  CREATE TABLE IF NOT EXISTS templates (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    definition_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS invoices (
    id TEXT PRIMARY KEY NOT NULL,
    template_id TEXT NOT NULL,
    template_snapshot_json TEXT NOT NULL,
    input_json TEXT NOT NULL,
    resolved_master_json TEXT NOT NULL,
    calculated_json TEXT NOT NULL,
    created_at TEXT NOT NULL,

    FOREIGN KEY (template_id)
      REFERENCES templates(id)
  );
`);

console.log("Master database connected:", masterDbPath);
console.log("Application database connected:", appDbPath);