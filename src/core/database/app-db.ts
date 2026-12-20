import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

/** Ordered migrations for user data (orders). Never edit a shipped migration; append. */
const MIGRATIONS: string[] = [
  `CREATE TABLE IF NOT EXISTS orders (
     id TEXT PRIMARY KEY NOT NULL,
     package_id TEXT NOT NULL,
     destination_slug TEXT NOT NULL,
     destination_name TEXT NOT NULL,
     plan_title TEXT NOT NULL,
     amount_cents INTEGER NOT NULL,
     email TEXT NOT NULL,
     recipient TEXT,
     status TEXT NOT NULL,
     pay_url TEXT,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL
   );
   CREATE INDEX IF NOT EXISTS orders_created ON orders(created_at DESC);`,
];

export async function migrateAppDb(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  for (let version = current; version < MIGRATIONS.length; version++) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[version]);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}

let appDb: Promise<SQLiteDatabase> | null = null;

export function getAppDb(): Promise<SQLiteDatabase> {
  appDb ??= openDatabaseAsync('app.db').then(async (db) => {
    await migrateAppDb(db);
    return db;
  });
  return appDb;
}
