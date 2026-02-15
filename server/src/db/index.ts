import { drizzle } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import * as schema from './schema';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import path from 'path';

const sqlite = new Database('fm_database.sqlite');

export const db = drizzle(sqlite, { schema });

// Run migrations
export function runMigrations() {
  const migrationsFolder = path.join(__dirname, '../../drizzle');
  migrate(db, { migrationsFolder });
  console.log('Database migrations completed');
}

export * from './schema';
