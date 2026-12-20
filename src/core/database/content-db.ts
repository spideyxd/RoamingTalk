import Storage from 'expo-sqlite/kv-store';
import { deleteDatabaseAsync, type SQLiteDatabase, type SQLiteProviderAssetSource } from 'expo-sqlite';

import { logger } from '@/core/logging/logger';
import { CONTENT_SNAPSHOT_VERSION } from './content-snapshot.generated';

/**
 * The bundled snapshot is copied to a file named after its version, so a new app
 * release with a newer snapshot starts from that snapshot instead of an older,
 * partially synced copy.
 */
export const CONTENT_DB_NAME = `content-${CONTENT_SNAPSHOT_VERSION}.db`;

export const contentAssetSource: SQLiteProviderAssetSource = {
  assetId: require('@/assets/content/content.db'),
};

const ACTIVE_KEY = 'content-db-name';

export async function onContentDbInit(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  const previous = await Storage.getItem(ACTIVE_KEY);
  if (previous && previous !== CONTENT_DB_NAME) {
    try {
      await deleteDatabaseAsync(previous);
    } catch (error) {
      logger.warn('Could not delete old content database', { previous, error: String(error) });
    }
  }
  await Storage.setItem(ACTIVE_KEY, CONTENT_DB_NAME);
}
