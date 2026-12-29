import { createDefaultSettings, type AppSettings, type BackupEnvelope, type CheckIn, type Relative } from './types';

function simpleHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function createBackupEnvelope(
  relatives: Relative[],
  checkins: CheckIn[],
  settings: AppSettings
): BackupEnvelope {
  const payload = { relatives, checkins, settings };
  const serialized = JSON.stringify(payload);
  return {
    app: 'silat-al-rahim',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    checksum: simpleHash(serialized),
    data: payload
  };
}

export interface ParsedBackupResult {
  ok: true;
  envelope: BackupEnvelope;
  relativeCount: number;
  checkinCount: number;
}

export interface ParsedBackupError {
  ok: false;
  message: string;
}

export function parseAndValidateBackup(rawJson: string): ParsedBackupResult | ParsedBackupError {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, message: 'الملف ليس بصيغة JSON صالحة.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, message: 'بنية ملف النسخة الاحتياطية غير صحيحة.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj['app'] !== 'silat-al-rahim' || obj['schemaVersion'] !== 1) {
    return { ok: false, message: 'هذا الملف لا يخص تطبيق صلة الرحم أو إصداره غير مدعوم.' };
  }

  const data = obj['data'] as Record<string, unknown> | undefined;
  if (!data || !Array.isArray(data['relatives']) || !Array.isArray(data['checkins'])) {
    return { ok: false, message: 'بيانات الأقارب أو سجل التواصل مفقودة داخل الملف.' };
  }

  const relatives = data['relatives'] as Relative[];
  const checkins = data['checkins'] as CheckIn[];
  const settings = (data['settings'] as AppSettings | undefined) ?? createDefaultSettings();

  const envelope: BackupEnvelope = {
    app: 'silat-al-rahim',
    schemaVersion: 1,
    exportedAt: typeof obj['exportedAt'] === 'string' ? obj['exportedAt'] : new Date().toISOString(),
    checksum: typeof obj['checksum'] === 'string' ? obj['checksum'] : simpleHash(JSON.stringify({ relatives, checkins, settings })),
    data: {
      relatives,
      checkins,
      settings: { ...createDefaultSettings(), ...settings, id: 'app', schemaVersion: 1 }
    }
  };

  return {
    ok: true,
    envelope,
    relativeCount: relatives.length,
    checkinCount: checkins.length
  };
}
