import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const directory = process.env.DATABASE_DIR ||
  fileURLToPath(new URL("../../data/", import.meta.url));

mkdirSync(directory, { recursive: true });

const db = new DatabaseSync(
  path.join(directory, "complaints.db")
);

db.exec(`
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS complaints (
    acknowledgment_number TEXT PRIMARY KEY,
    complaint_date TEXT NOT NULL,
    amount_lost TEXT NOT NULL,
    current_status TEXT NOT NULL,
    notes TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS complaint_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    acknowledgment_number TEXT NOT NULL,
    status TEXT NOT NULL,
    notes TEXT,
    timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (acknowledgment_number)
      REFERENCES complaints(acknowledgment_number)
  );
`);

export function saveComplaint(
  acknowledgmentNumber: string,
  complaintDate: string,
  amountLost: string,
  currentStatus: string,
  notes = ""
) {
  const existing = db.prepare(`
    SELECT current_status, notes
    FROM complaints
    WHERE acknowledgment_number = ?
  `).get(acknowledgmentNumber);

  if (
    existing &&
    existing.current_status === currentStatus &&
    (existing.notes ?? "") === notes
  ) {
    return getComplaint(acknowledgmentNumber);
  }

  db.exec("BEGIN IMMEDIATE");

  try {
    db.prepare(`
      INSERT INTO complaints (
        acknowledgment_number,
        complaint_date,
        amount_lost,
        current_status,
        notes
      ) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(acknowledgment_number) DO UPDATE SET
        current_status = excluded.current_status,
        notes = excluded.notes,
        updated_at = CURRENT_TIMESTAMP
    `).run(
      acknowledgmentNumber,
      complaintDate,
      amountLost,
      currentStatus,
      notes
    );

    db.prepare(`
      INSERT INTO complaint_history (
        acknowledgment_number, status, notes
      ) VALUES (?, ?, ?)
    `).run(acknowledgmentNumber, currentStatus, notes);

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  return getComplaint(acknowledgmentNumber);
}

export function getComplaint(acknowledgmentNumber: string) {
  const complaint = db.prepare(`
    SELECT * FROM complaints
    WHERE acknowledgment_number = ?
  `).get(acknowledgmentNumber);

  const history = db.prepare(`
    SELECT status, notes, timestamp
    FROM complaint_history
    WHERE acknowledgment_number = ?
    ORDER BY id DESC
  `).all(acknowledgmentNumber);

  return { complaint: complaint ?? null, history };
}

