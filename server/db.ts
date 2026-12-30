import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createSeedDatabase } from './seed.ts';
import type { DatabaseSchema } from './seed.ts';
import type { User } from '../src/types.ts';

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'liaqat-digital-data')
  : path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'liaqat-db.json');

let dbCache: DatabaseSchema | null = null;

function ensureDirectory(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function getDb(): DatabaseSchema {
  if (dbCache) return dbCache;
  ensureDirectory();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as DatabaseSchema;
      if (
        parsed &&
        Array.isArray(parsed.users) &&
        Array.isArray(parsed.services) &&
        Array.isArray(parsed.pricingPlans) &&
        Array.isArray(parsed.mediaAssets) &&
        parsed.settings?.homepageSections
      ) {
        dbCache = parsed;
        return dbCache;
      }
    } catch {
      // Fall through to fresh seed if file is corrupted
    }
  }
  dbCache = createSeedDatabase();
  saveDb();
  return dbCache;
}

export function saveDb(): void {
  if (!dbCache) return;
  ensureDirectory();
  const tempFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(dbCache, null, 2), 'utf8');
  fs.renameSync(tempFile, DB_FILE);
}

export function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(5).toString('hex')}`;
}

export function stripPassword(user: DatabaseSchema['users'][number]): User {
  const { passwordHash: _removed, ...safe } = user;
  return safe;
}

export function logActivity(actor: string, action: string, entity: string): void {
  const db = getDb();
  db.activities.unshift({
    id: generateId('act'),
    actor,
    action,
    entity,
    timestamp: new Date().toISOString(),
  });
  if (db.activities.length > 40) {
    db.activities = db.activities.slice(0, 40);
  }
  saveDb();
}

export function pushNotification(
  userId: string,
  title: string,
  message: string,
  type: 'order' | 'project' | 'inquiry' | 'system'
): void {
  const db = getDb();
  db.notifications.unshift({
    id: generateId('ntf'),
    userId,
    title,
    message,
    type,
    read: false,
    createdAt: new Date().toISOString(),
  });
  if (db.notifications.length > 100) {
    db.notifications = db.notifications.slice(0, 100);
  }
  saveDb();
}
