export type CircleId = 'parents' | 'immediate' | 'elders' | 'extended';

export type RelationTag =
  | 'mother'
  | 'father'
  | 'brother'
  | 'sister'
  | 'grandparent_m'
  | 'grandparent_f'
  | 'uncle_p'
  | 'aunt_p'
  | 'uncle_m'
  | 'aunt_m'
  | 'cousin_m'
  | 'cousin_f'
  | 'in_law'
  | 'other';

export type Channel = 'call' | 'whatsapp' | 'visit' | 'voice_note' | 'gift' | 'dua';

export interface RelativeNote {
  id: string;
  text: string;
  createdAt: string;
  followUpOn?: string;
}

export interface Occasion {
  id: string;
  title: string;
  calendar: 'gregorian' | 'hijri';
  month: number;
  day: number;
  recurring: boolean;
}

export interface MessageTemplate {
  id: string;
  title: string;
  text: string;
}

export interface Relative {
  id: string;
  name: string;
  relationTag: RelationTag;
  circle: CircleId;
  cadenceDays: number;
  preferredWeekday?: number; // 0 (Sunday) .. 6 (Saturday)
  nextContactDate?: string;  // YYYY-MM-DD
  reminderTime?: string;     // HH:MM optional per-relative daily/weekday reminder
  phone?: string;
  preferredChannel?: Channel;
  pinnedNote?: string;
  notes: RelativeNote[];
  occasions: Occasion[];
  householdId?: string;
  lastContactedAt: string | null;
  snoozedUntil: string | null;
  status: 'active' | 'paused' | 'deceased';
  createdAt: string;
  updatedAt: string;
}

export interface CheckIn {
  id: string;
  relativeId: string;
  channel: Channel;
  occurredAt: string;
  note?: string;
}

export interface AppSettings {
  id: 'app';
  schemaVersion: 1;
  dailyBatchSize: number;
  ritualDay: number;
  defaultCountryCode: string;
  hijriOffsetDays: -1 | 0 | 1;
  theme: 'system' | 'light' | 'dark';
  quietWeekUntil: string | null;
  lastBackupAt: string | null;
  onboardingCompleted: boolean;
  messageTemplates?: MessageTemplate[];
  reminderEnabled?: boolean;
  reminderTime?: string; // HH:MM global daily reminder
}

export interface BackupEnvelope {
  app: 'silat-al-rahim';
  schemaVersion: 1;
  exportedAt: string;
  checksum: string;
  data: {
    relatives: Relative[];
    checkins: CheckIn[];
    settings: AppSettings;
  };
}

export interface CircleMeta {
  id: CircleId;
  label: string;
  defaultCadenceDays: number;
  weight: number;
}

export const CIRCLES: readonly CircleMeta[] = [
  { id: 'parents', label: 'الوالدان', defaultCadenceDays: 3, weight: 1.5 },
  { id: 'immediate', label: 'الإخوة', defaultCadenceDays: 7, weight: 1.2 },
  { id: 'elders', label: 'الكبار والأعمام', defaultCadenceDays: 14, weight: 1.15 },
  { id: 'extended', label: 'العائلة الممتدة', defaultCadenceDays: 30, weight: 1.0 }
] as const;

export const CIRCLE_MAP: Record<CircleId, CircleMeta> = {
  parents: CIRCLES[0]!,
  immediate: CIRCLES[1]!,
  elders: CIRCLES[2]!,
  extended: CIRCLES[3]!
};

export interface RelationPreset {
  tag: RelationTag;
  label: string;
  circle: CircleId;
  cadenceDays: number;
  gender: 'm' | 'f';
  senior: boolean;
}

export const RELATION_PRESETS: readonly RelationPreset[] = [
  { tag: 'mother', label: 'أمي', circle: 'parents', cadenceDays: 2, gender: 'f', senior: true },
  { tag: 'father', label: 'أبي', circle: 'parents', cadenceDays: 2, gender: 'm', senior: true },
  { tag: 'brother', label: 'أخي', circle: 'immediate', cadenceDays: 7, gender: 'm', senior: false },
  { tag: 'sister', label: 'أختي', circle: 'immediate', cadenceDays: 7, gender: 'f', senior: false },
  { tag: 'grandparent_m', label: 'جدي', circle: 'elders', cadenceDays: 7, gender: 'm', senior: true },
  { tag: 'grandparent_f', label: 'جدتي', circle: 'elders', cadenceDays: 7, gender: 'f', senior: true },
  { tag: 'uncle_p', label: 'عمي', circle: 'elders', cadenceDays: 14, gender: 'm', senior: true },
  { tag: 'aunt_p', label: 'عمتي', circle: 'elders', cadenceDays: 14, gender: 'f', senior: true },
  { tag: 'uncle_m', label: 'خالي', circle: 'elders', cadenceDays: 14, gender: 'm', senior: true },
  { tag: 'aunt_m', label: 'خالتي', circle: 'elders', cadenceDays: 14, gender: 'f', senior: true },
  { tag: 'cousin_m', label: 'ابن العم / الخال', circle: 'extended', cadenceDays: 30, gender: 'm', senior: false },
  { tag: 'cousin_f', label: 'بنت العم / الخال', circle: 'extended', cadenceDays: 30, gender: 'f', senior: false },
  { tag: 'in_law', label: 'أهل الزوج / الزوجة', circle: 'elders', cadenceDays: 14, gender: 'm', senior: true },
  { tag: 'other', label: 'قريب آخر', circle: 'extended', cadenceDays: 30, gender: 'm', senior: false }
] as const;

export const CHANNEL_LABELS: Record<Channel, string> = {
  call: 'مكالمة',
  whatsapp: 'واتساب',
  visit: 'زيارة',
  voice_note: 'رسالة صوتية',
  gift: 'هدية',
  dua: 'دعاء'
};

export const CADENCE_OPTIONS: readonly { days: number; label: string }[] = [
  { days: 1, label: 'يومياً' },
  { days: 2, label: 'كل يومين' },
  { days: 3, label: 'كل 3 أيام' },
  { days: 7, label: 'أسبوعياً' },
  { days: 14, label: 'كل أسبوعين' },
  { days: 30, label: 'شهرياً' },
  { days: 90, label: 'كل 3 شهور' }
] as const;

export const WEEKDAYS_AR: readonly { value: number; short: string; label: string }[] = [
  { value: 6, short: 'سبت', label: 'السبت' },
  { value: 0, short: 'أحد', label: 'الأحد' },
  { value: 1, short: 'إثنين', label: 'الإثنين' },
  { value: 2, short: 'ثلاثاء', label: 'الثلاثاء' },
  { value: 3, short: 'أربعاء', label: 'الأربعاء' },
  { value: 4, short: 'خميس', label: 'الخميس' },
  { value: 5, short: 'جمعة', label: 'الجمعة' }
] as const;

export const DEFAULT_MESSAGE_TEMPLATES: readonly MessageTemplate[] = [
  {
    id: 'tpl-check',
    title: 'تواصل واطمئنان',
    text: 'السلام عليكم يا {الاسم}، يا رب تكون بألف خير وصحة. حبيت أطمن عليك وأسلم.'
  },
  {
    id: 'tpl-birr',
    title: 'برّ الوالدين',
    text: 'السلام عليكم يا {الاسم}، طمني عليك أخبارك إيه النهارده؟ ربنا يبارك في صحتك وعمرك.'
  },
  {
    id: 'tpl-kinship',
    title: 'صلة رحم',
    text: 'يا {الاسم}، عذراً على الانشغال، والله في البال دايماً. طمني عليك وعلى البيت.'
  },
  {
    id: 'tpl-sick',
    title: 'اطمئنان على مريض',
    text: 'سلامتك يا {الاسم}، طهور إن شاء الله. ربنا يشفيك ويعافيك ويطمن قلوبنا عليك.'
  },
  {
    id: 'tpl-friday',
    title: 'جمعة مباركة',
    text: 'جمعة مباركة يا {الاسم}، ربنا يرزقك الخير وراحة البال دايماً.'
  }
] as const;

export function createDefaultSettings(): AppSettings {
  return {
    id: 'app',
    schemaVersion: 1,
    dailyBatchSize: 3,
    ritualDay: 5,
    defaultCountryCode: '+20',
    hijriOffsetDays: 0,
    theme: 'light',
    quietWeekUntil: null,
    lastBackupAt: null,
    onboardingCompleted: false,
    messageTemplates: DEFAULT_MESSAGE_TEMPLATES.map((t) => ({ ...t })),
    reminderEnabled: false,
    reminderTime: '20:00'
  };
}
