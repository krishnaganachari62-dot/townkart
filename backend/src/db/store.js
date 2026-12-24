import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';
import { getSupabaseClient } from '../config/supabase.js';
import { createInitialSeedData } from './seedData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const DEMO_DB_PATH = path.join(DATA_DIR, 'demo-db.json');

let memoryDb = null;

function loadDemoDb() {
  if (memoryDb) return memoryDb;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DEMO_DB_PATH)) {
    try {
      const raw = fs.readFileSync(DEMO_DB_PATH, 'utf-8');
      memoryDb = JSON.parse(raw);
      return memoryDb;
    } catch {
      // Fallback to fresh seed if corrupted
    }
  }
  memoryDb = createInitialSeedData();
  saveDemoDb(memoryDb);
  return memoryDb;
}

function saveDemoDb(db) {
  memoryDb = db;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DEMO_DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
}

export function resetDemoDb() {
  memoryDb = createInitialSeedData();
  saveDemoDb(memoryDb);
  return memoryDb;
}

export function newId(prefix = '') {
  const uuid = crypto.randomUUID();
  return prefix ? `${prefix}-${uuid.slice(0, 8)}` : uuid;
}

/**
 * Unified data store supporting both Demo JSON persistence and Supabase PostgreSQL.
 */
export const store = {
  isSupabase() {
    return env.dataMode === 'supabase';
  },

  async getAll(table) {
    if (this.isSupabase()) {
      const sb = getSupabaseClient();
      if (table === 'platform_settings') {
        const { data, error } = await sb.from('platform_settings').select('*').eq('key', 'marketplace_config').single();
        if (error) throw error;
        return data.value;
      }
      const { data, error } = await sb.from(table).select('*');
      if (error) throw error;
      return data || [];
    }
    const db = loadDemoDb();
    return db[table];
  },

  async findOne(table, predicate) {
    const rows = await this.getAll(table);
    return rows.find(predicate) || null;
  },

  async insert(table, record) {
    if (this.isSupabase()) {
      const sb = getSupabaseClient();
      const { data, error } = await sb.from(table).insert(record).select().single();
      if (error) throw error;
      return data;
    }
    const db = loadDemoDb();
    db[table].push(record);
    saveDemoDb(db);
    return record;
  },

  async update(table, id, patch) {
    if (this.isSupabase()) {
      const sb = getSupabaseClient();
      const { data, error } = await sb.from(table).update(patch).eq('id', id).select().single();
      if (error) throw error;
      return data;
    }
    const db = loadDemoDb();
    const idx = db[table].findIndex((r) => r.id === id);
    if (idx === -1) return null;
    db[table][idx] = { ...db[table][idx], ...patch };
    saveDemoDb(db);
    return db[table][idx];
  },

  async remove(table, id) {
    if (this.isSupabase()) {
      const sb = getSupabaseClient();
      const { error } = await sb.from(table).delete().eq('id', id);
      if (error) throw error;
      return true;
    }
    const db = loadDemoDb();
    const before = db[table].length;
    db[table] = db[table].filter((r) => r.id !== id);
    saveDemoDb(db);
    return db[table].length < before;
  },

  async getSettings() {
    return this.getAll('platform_settings');
  },

  async updateSettings(patch) {
    if (this.isSupabase()) {
      const sb = getSupabaseClient();
      const current = await this.getSettings();
      const merged = { ...current, ...patch };
      const { data, error } = await sb
        .from('platform_settings')
        .upsert({ key: 'marketplace_config', value: merged, updated_at: new Date().toISOString() })
        .select()
        .single();
      if (error) throw error;
      return data.value;
    }
    const db = loadDemoDb();
    db.platform_settings = { ...db.platform_settings, ...patch };
    saveDemoDb(db);
    return db.platform_settings;
  },
};
