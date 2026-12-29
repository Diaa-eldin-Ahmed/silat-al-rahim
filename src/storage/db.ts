import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { AppSettings, CheckIn, Relative } from '../domain/types';

export interface SilatDB extends DBSchema {
  relatives: {
    key: string;
    value: Relative;
    indexes: {
      'by-circle': string;
      'by-status': string;
    };
  };
  checkins: {
    key: string;
    value: CheckIn;
    indexes: {
      'by-relativeId': string;
      'by-occurredAt': string;
    };
  };
  settings: {
    key: string;
    value: AppSettings;
  };
}

let dbPromise: Promise<IDBPDatabase<SilatDB>> | null = null;

export function getDb(): Promise<IDBPDatabase<SilatDB>> {
  if (!dbPromise) {
    dbPromise = openDB<SilatDB>('silat-al-rahim-db', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('relatives')) {
          const relativesStore = db.createObjectStore('relatives', { keyPath: 'id' });
          relativesStore.createIndex('by-circle', 'circle');
          relativesStore.createIndex('by-status', 'status');
        }
        if (!db.objectStoreNames.contains('checkins')) {
          const checkinsStore = db.createObjectStore('checkins', { keyPath: 'id' });
          checkinsStore.createIndex('by-relativeId', 'relativeId');
          checkinsStore.createIndex('by-occurredAt', 'occurredAt');
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'id' });
        }
      }
    });
  }
  return dbPromise;
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) {
      return await navigator.storage.persist();
    }
  } catch {
    // ignore
  }
  return false;
}
