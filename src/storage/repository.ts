import {
  createDefaultSettings,
  type AppSettings,
  type BackupEnvelope,
  type Channel,
  type CheckIn,
  type Relative
} from '../domain/types';
import { getDb } from './db';

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function loadAllData(): Promise<{
  relatives: Relative[];
  checkins: CheckIn[];
  settings: AppSettings;
}> {
  const db = await getDb();
  const [relatives, checkins, savedSettings] = await Promise.all([
    db.getAll('relatives'),
    db.getAll('checkins'),
    db.get('settings', 'app')
  ]);
  const settings: AppSettings = savedSettings
    ? { ...createDefaultSettings(), ...savedSettings, id: 'app', schemaVersion: 1 }
    : createDefaultSettings();
  return { relatives, checkins, settings };
}

export async function saveSettings(settings: AppSettings): Promise<AppSettings> {
  const db = await getDb();
  await db.put('settings', settings);
  return settings;
}

export async function saveRelative(relative: Relative): Promise<Relative> {
  const db = await getDb();
  const updated: Relative = { ...relative, updatedAt: new Date().toISOString() };
  await db.put('relatives', updated);
  return updated;
}

export async function addRelativesBulk(items: Relative[]): Promise<void> {
  if (items.length === 0) return;
  const db = await getDb();
  const tx = db.transaction('relatives', 'readwrite');
  for (const item of items) {
    await tx.store.put(item);
  }
  await tx.done;
}

export async function deleteRelative(relativeId: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['relatives', 'checkins'], 'readwrite');
  await tx.objectStore('relatives').delete(relativeId);
  const index = tx.objectStore('checkins').index('by-relativeId');
  let cursor = await index.openCursor(IDBKeyRange.only(relativeId));
  while (cursor) {
    await cursor.delete();
    cursor = await cursor.continue();
  }
  await tx.done;
}

export async function logCheckIn(params: {
  relativeId: string;
  channel: Channel;
  occurredAt?: string;
  note?: string;
}): Promise<{ checkin: CheckIn; relative: Relative }> {
  const db = await getDb();
  const tx = db.transaction(['relatives', 'checkins'], 'readwrite');
  const relStore = tx.objectStore('relatives');
  const checkStore = tx.objectStore('checkins');

  const existing = await relStore.get(params.relativeId);
  if (!existing) {
    throw new Error('لم يُعثر على هذا القريب.');
  }

  const nowIso = new Date().toISOString();
  const occurredAt = params.occurredAt ?? nowIso;

  const checkin: CheckIn = {
    id: makeId(),
    relativeId: params.relativeId,
    channel: params.channel,
    occurredAt,
    note: params.note?.trim() || undefined
  };

  await checkStore.put(checkin);

  const prevMs = existing.lastContactedAt ? Date.parse(existing.lastContactedAt) : 0;
  const nextMs = Date.parse(occurredAt);
  const newLastContactedAt = !existing.lastContactedAt || nextMs >= prevMs ? occurredAt : existing.lastContactedAt;

  let nextContactDate = existing.nextContactDate;
  if (existing.nextContactDate || typeof existing.preferredWeekday === 'number') {
    const base = new Date(occurredAt);
    base.setDate(base.getDate() + Math.max(1, existing.cadenceDays));
    nextContactDate = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-${String(base.getDate()).padStart(2, '0')}`;
  }

  const updatedRelative: Relative = {
    ...existing,
    lastContactedAt: newLastContactedAt,
    nextContactDate,
    snoozedUntil: null,
    updatedAt: nowIso
  };

  if (checkin.note) {
    updatedRelative.notes = [
      { id: makeId(), text: checkin.note, createdAt: nowIso },
      ...updatedRelative.notes
    ];
  }

  await relStore.put(updatedRelative);
  await tx.done;

  return { checkin, relative: updatedRelative };
}

export async function undoCheckIn(checkinId: string, relativeId: string): Promise<Relative | null> {
  const db = await getDb();
  const tx = db.transaction(['relatives', 'checkins'], 'readwrite');
  const relStore = tx.objectStore('relatives');
  const checkStore = tx.objectStore('checkins');

  await checkStore.delete(checkinId);

  const existing = await relStore.get(relativeId);
  if (!existing) {
    await tx.done;
    return null;
  }

  const remaining = await checkStore.index('by-relativeId').getAll(IDBKeyRange.only(relativeId));
  let latestIso: string | null = null;
  let latestMs = -1;
  for (const c of remaining) {
    const ms = Date.parse(c.occurredAt);
    if (!Number.isNaN(ms) && ms > latestMs) {
      latestMs = ms;
      latestIso = c.occurredAt;
    }
  }

  const updatedRelative: Relative = {
    ...existing,
    lastContactedAt: latestIso,
    updatedAt: new Date().toISOString()
  };

  await relStore.put(updatedRelative);
  await tx.done;

  return updatedRelative;
}

export async function addNoteToRelative(relativeId: string, text: string, pinAsWhisper = false): Promise<Relative | null> {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const db = await getDb();
  const existing = await db.get('relatives', relativeId);
  if (!existing) return null;
  const nowIso = new Date().toISOString();
  const updated: Relative = {
    ...existing,
    pinnedNote: pinAsWhisper ? trimmed : existing.pinnedNote ?? trimmed,
    notes: [{ id: makeId(), text: trimmed, createdAt: nowIso }, ...existing.notes],
    updatedAt: nowIso
  };
  await db.put('relatives', updated);
  return updated;
}

export async function importBackup(envelope: BackupEnvelope, mode: 'merge' | 'replace'): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['relatives', 'checkins', 'settings'], 'readwrite');
  const relStore = tx.objectStore('relatives');
  const checkStore = tx.objectStore('checkins');
  const setStore = tx.objectStore('settings');

  if (mode === 'replace') {
    await relStore.clear();
    await checkStore.clear();
  }

  for (const r of envelope.data.relatives) {
    await relStore.put(r);
  }
  for (const c of envelope.data.checkins) {
    await checkStore.put(c);
  }

  await setStore.put({
    ...createDefaultSettings(),
    ...envelope.data.settings,
    id: 'app',
    schemaVersion: 1,
    onboardingCompleted: envelope.data.relatives.length > 0 ? true : envelope.data.settings.onboardingCompleted
  });

  await tx.done;
}

export function createNewId(): string {
  return makeId();
}
