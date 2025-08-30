import Database from 'better-sqlite3';
import { join, dirname } from 'path';
import { existsSync, mkdirSync } from 'fs';

const dbPath = process.env.DATABASE_PATH || join(process.cwd(), 'database.db');

let db: Database.Database | null = null;

export function getDb() {
  if (!db) {
    try {
      // Ensure the directory exists
      const dbDir = dirname(dbPath);
      if (!existsSync(dbDir)) {
        mkdirSync(dbDir, { recursive: true });
      }
      
      db = new Database(dbPath);
      initializeDb();
    } catch (error) {
      console.warn('Failed to initialize database:', error);
      throw error;
    }
  }
  return db;
}

function initializeDb() {
  if (!db) return;
  
  db.exec(`
    CREATE TABLE IF NOT EXISTS pages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE TRIGGER IF NOT EXISTS update_pages_timestamp 
    AFTER UPDATE ON pages
    BEGIN
      UPDATE pages SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;
  `);
}

export interface Page {
  id: number;
  slug: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export const pageQueries = {
  getAll: () => getDb().prepare('SELECT * FROM pages ORDER BY updated_at DESC'),
  getBySlug: () => getDb().prepare('SELECT * FROM pages WHERE slug = ?'),
  create: () => getDb().prepare('INSERT INTO pages (slug, title, content) VALUES (?, ?, ?)'),
  update: () => getDb().prepare('UPDATE pages SET slug = ?, title = ?, content = ? WHERE id = ?'),
  delete: () => getDb().prepare('DELETE FROM pages WHERE id = ?'),
};