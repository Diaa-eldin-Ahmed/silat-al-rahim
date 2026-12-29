import { Capacitor, registerPlugin } from '@capacitor/core';
import type { AppSettings, Relative } from '../domain/types';

interface ReminderItemPayload {
  hour: number;
  minute: number;
  weekday: number; // -1 daily, 0=Sun..6=Sat
  title: string;
  body: string;
}

interface WiddRemindersPlugin {
  checkPermission(): Promise<{ granted: boolean }>;
  requestPermission(): Promise<{ granted: boolean }>;
  scheduleAll(options: { items: ReminderItemPayload[] }): Promise<{ scheduled: number }>;
  sendTest(): Promise<void>;
}

const WiddReminders = registerPlugin<WiddRemindersPlugin>('WiddReminders');

function parseHourMinute(hhmm: string | undefined): { hour: number; minute: number } | null {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm)) return null;
  const parts = hhmm.split(':');
  const hour = Number(parts[0]);
  const minute = Number(parts[1]);
  if (Number.isNaN(hour) || Number.isNaN(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }
  return { hour, minute };
}

export function isNativeRemindersSupported(): boolean {
  return Capacitor.isNativePlatform();
}

export async function checkReminderPermission(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return true;
  try {
    const res = await WiddReminders.checkPermission();
    return res.granted;
  } catch {
    return false;
  }
}

export async function requestReminderPermission(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await WiddReminders.requestPermission();
    return res.granted;
  } catch {
    return false;
  }
}

export async function syncScheduledReminders(
  settings: AppSettings,
  relatives: readonly Relative[]
): Promise<number> {
  if (!Capacitor.isNativePlatform()) return 0;

  const items: ReminderItemPayload[] = [];
  const active = relatives.filter((r) => r.status === 'active');

  // 1. Global daily app reminder
  if (settings.reminderEnabled) {
    const hm = parseHourMinute(settings.reminderTime) ?? { hour: 20, minute: 0 };
    items.push({
      hour: hm.hour,
      minute: hm.minute,
      weekday: -1,
      title: 'ود • وقت الاطمئنان',
      body:
        active.length > 0
          ? 'دقيقتان للاطمئنان على أهلك اليوم — افتح ود وشاهد من ينتظرك.'
          : 'افتح تطبيق ود للاطمئنان على أحبابك.'
    });
  }

  // 2. Per-relative custom reminder times
  for (const rel of active) {
    if (!rel.reminderTime) continue;
    const hm = parseHourMinute(rel.reminderTime);
    if (!hm) continue;
    items.push({
      hour: hm.hour,
      minute: hm.minute,
      weekday: typeof rel.preferredWeekday === 'number' ? rel.preferredWeekday : -1,
      title: `ود • تذكير بـ ${rel.name}`,
      body: rel.pinnedNote
        ? `ملاحظة: ${rel.pinnedNote}`
        : `وقت لطيف للاطمئنان على ${rel.name}.`
    });
  }

  try {
    const res = await WiddReminders.scheduleAll({ items });
    return res.scheduled;
  } catch {
    return 0;
  }
}

export async function sendTestReminder(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const granted = await requestReminderPermission();
    if (!granted) return false;
    await WiddReminders.sendTest();
    return true;
  } catch {
    return false;
  }
}
