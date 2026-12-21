import * as SQLite from 'expo-sqlite';
import { INITIAL_SQLITE_TABLES } from './schema';

export interface SqlExecuteResult<T = Record<string, unknown>> {
  rows: {
    _array: T[];
  };
}

export interface MobileSqlDatabase {
  execute: <T = Record<string, unknown>>(
    sql: string,
    params?: Array<string | number | null>,
  ) => SqlExecuteResult<T>;
}

const sqlite = SQLite.openDatabaseSync('js_mobile.db');
let initialized = false;

export function initMobileDatabase(): void {
  if (initialized) return;

  for (const statement of INITIAL_SQLITE_TABLES) {
    sqlite.execSync(statement);
  }

  initialized = true;
}

export const db: MobileSqlDatabase = {
  execute<T = Record<string, unknown>>(
    sql: string,
    params: Array<string | number | null> = [],
  ): SqlExecuteResult<T> {
    initMobileDatabase();

    const trimmed = sql.trim().toUpperCase();
    if (trimmed.startsWith('SELECT') || trimmed.startsWith('PRAGMA')) {
      const rows = sqlite.getAllSync<T>(sql, params);
      return { rows: { _array: rows } };
    }

    sqlite.runSync(sql, params);
    return { rows: { _array: [] } };
  },
};
