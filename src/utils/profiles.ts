import fs from 'fs';
import path from 'path';
import os from 'os';
import { OraConfig } from './config';

const PROFILES_DIR = path.join(os.homedir(), '.orasql-gen');
const PROFILES_FILE = path.join(PROFILES_DIR, 'profiles.json');

export interface Profile {
  name: string;
  savedAt: string;
  config: OraConfig;
}

function ensureDir(): void {
  if (!fs.existsSync(PROFILES_DIR)) fs.mkdirSync(PROFILES_DIR, { recursive: true });
}

export function readProfiles(): Profile[] {
  ensureDir();
  if (!fs.existsSync(PROFILES_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(PROFILES_FILE, 'utf-8'));
  } catch {
    return [];
  }
}

export function saveProfile(name: string, config: OraConfig): void {
  ensureDir();
  const profiles = readProfiles().filter((p) => p.name !== name);
  profiles.push({ name, savedAt: new Date().toISOString(), config });
  fs.writeFileSync(PROFILES_FILE, JSON.stringify(profiles, null, 2), 'utf-8');
}

export function getProfile(name: string): Profile | undefined {
  return readProfiles().find((p) => p.name === name);
}

export function deleteProfile(name: string): boolean {
  const profiles = readProfiles();
  const filtered = profiles.filter((p) => p.name !== name);
  if (filtered.length === profiles.length) return false;
  fs.writeFileSync(PROFILES_FILE, JSON.stringify(filtered, null, 2), 'utf-8');
  return true;
}
