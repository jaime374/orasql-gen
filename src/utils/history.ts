import fs from 'fs';
import path from 'path';
import os from 'os';

const HISTORY_DIR = path.join(os.homedir(), '.orasql-gen');
const HISTORY_FILE = path.join(HISTORY_DIR, 'history.json');
const MAX_HISTORY = 100;

export interface HistoryEntry {
  id: number;
  timestamp: string;
  command: string;
  table: string;
  sql: string;
}

function ensureDir(): void {
  if (!fs.existsSync(HISTORY_DIR)) fs.mkdirSync(HISTORY_DIR, { recursive: true });
}

export function readHistory(): HistoryEntry[] {
  ensureDir();
  if (!fs.existsSync(HISTORY_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf-8'));
  } catch {
    return [];
  }
}

export function saveToHistory(command: string, table: string, sql: string): void {
  ensureDir();
  const entries = readHistory();
  const newEntry: HistoryEntry = {
    id: (entries[entries.length - 1]?.id ?? 0) + 1,
    timestamp: new Date().toISOString(),
    command,
    table: table.toUpperCase(),
    sql,
  };
  entries.push(newEntry);
  // Mantener solo los últimos MAX_HISTORY
  const trimmed = entries.slice(-MAX_HISTORY);
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(trimmed, null, 2), 'utf-8');
}

export function clearHistory(): void {
  ensureDir();
  fs.writeFileSync(HISTORY_FILE, '[]', 'utf-8');
}
