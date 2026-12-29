import { CIRCLE_MAP, type AppSettings, type Occasion, type Relative } from './types';

export type WarmthTier = 'fresh' | 'soon' | 'ready' | 'long' | 'first';

export interface WarmthInfo {
  tier: WarmthTier;
  segmentsFilled: 1 | 2 | 3 | 4;
  label: string;
  elapsedDays: number | null;
  driftRatio: number;
}

export interface QueueItem {
  relative: Relative;
  warmth: WarmthInfo;
  score: number;
  upcomingOccasion: Occasion | null;
}

export interface TodayQueueResult {
  items: QueueItem[];
  waitingCount: number;
  totalActiveCount: number;
  isQuietWeek: boolean;
}

const MS_PER_DAY = 86_400_000;

export function daysBetween(isoStart: string, now: Date): number {
  const startMs = Date.parse(isoStart);
  if (Number.isNaN(startMs)) return 0;
  return Math.max(0, (now.getTime() - startMs) / MS_PER_DAY);
}

export function isSnoozed(relative: Relative, now: Date): boolean {
  if (!relative.snoozedUntil) return false;
  const untilMs = Date.parse(relative.snoozedUntil);
  return !Number.isNaN(untilMs) && untilMs > now.getTime();
}

export function isQuietWeekActive(settings: AppSettings, now: Date): boolean {
  if (!settings.quietWeekUntil) return false;
  const untilMs = Date.parse(settings.quietWeekUntil);
  return !Number.isNaN(untilMs) && untilMs > now.getTime();
}

export function formatRelativeTimeAr(elapsedDays: number | null): string {
  if (elapsedDays === null) return 'جاهز لأول اطمئنان';
  const d = Math.floor(elapsedDays);
  if (d <= 0) return 'اليوم';
  if (d === 1) return 'أمس';
  if (d === 2) return 'منذ يومين';
  if (d >= 3 && d <= 10) return `منذ ${d} أيام`;
  if (d < 30) return `منذ ${d} يوماً`;
  const months = Math.floor(d / 30);
  if (months === 1) return 'منذ شهر';
  if (months === 2) return 'منذ شهرين';
  return `منذ ${months} أشهر`;
}

export function computeWarmth(relative: Relative, now: Date): WarmthInfo {
  if (!relative.lastContactedAt) {
    return {
      tier: 'first',
      segmentsFilled: 2,
      label: 'جاهز لأول اطمئنان',
      elapsedDays: null,
      driftRatio: 1.0
    };
  }

  const elapsedDays = daysBetween(relative.lastContactedAt, now);
  const cadence = Math.max(1, relative.cadenceDays);
  const driftRatio = elapsedDays / cadence;

  if (driftRatio < 0.75) {
    return {
      tier: 'fresh',
      segmentsFilled: 1,
      label: 'مرتاحين مؤخراً',
      elapsedDays,
      driftRatio
    };
  }
  if (driftRatio < 1.0) {
    return {
      tier: 'soon',
      segmentsFilled: 2,
      label: 'قريب موعده',
      elapsedDays,
      driftRatio
    };
  }
  if (driftRatio <= 1.6) {
    return {
      tier: 'ready',
      segmentsFilled: 3,
      label: 'وقت سؤال لطيف',
      elapsedDays,
      driftRatio
    };
  }
  return {
    tier: 'long',
    segmentsFilled: 4,
    label: 'طال الغياب — رسالة قصيرة تكفي',
    elapsedDays,
    driftRatio
  };
}

function findUpcomingGregorianOccasion(relative: Relative, now: Date): Occasion | null {
  for (const occ of relative.occasions) {
    if (occ.calendar !== 'gregorian') continue;
    const candidate = new Date(now.getFullYear(), occ.month - 1, occ.day);
    let diffDays = Math.round((candidate.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / MS_PER_DAY);
    if (diffDays < 0 && occ.recurring) {
      const nextYear = new Date(now.getFullYear() + 1, occ.month - 1, occ.day);
      diffDays = Math.round((nextYear.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / MS_PER_DAY);
    }
    if (diffDays >= 0 && diffDays <= 7) {
      return occ;
    }
  }
  return null;
}

export function buildTodayQueue(
  relatives: readonly Relative[],
  settings: AppSettings,
  now: Date = new Date(),
  extraCount = 0
): TodayQueueResult {
  const quiet = isQuietWeekActive(settings, now);
  const active = relatives.filter((r) => r.status === 'active');
  const candidates: QueueItem[] = [];

  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const todayWeekday = now.getDay();

  for (const relative of active) {
    if (isSnoozed(relative, now)) continue;
    if (quiet && relative.circle !== 'parents') continue;

    const warmth = computeWarmth(relative, now);
    const upcomingOccasion = findUpcomingGregorianOccasion(relative, now);

    // Respect explicit future scheduled date unless there is an upcoming occasion
    const hasScheduledDate = Boolean(relative.nextContactDate);
    const isScheduledDue = hasScheduledDate && relative.nextContactDate! <= todayIso;
    const isScheduledFuture = hasScheduledDate && relative.nextContactDate! > todayIso;

    if (isScheduledFuture && !upcomingOccasion) continue;

    // Hide freshly contacted relatives unless explicitly due by date or occasion
    if (warmth.tier === 'fresh' && !upcomingOccasion && !isScheduledDue) continue;

    const weight = CIRCLE_MAP[relative.circle].weight;
    const occasionBoost = upcomingOccasion ? 2.0 : 0;
    const scheduledBoost = isScheduledDue ? 1.4 : 0;
    const weekdayBoost =
      typeof relative.preferredWeekday === 'number' && relative.preferredWeekday === todayWeekday ? 0.65 : 0;
    const baseRatio = warmth.tier === 'first' ? 1.0 : Math.min(warmth.driftRatio, 2.5);
    const score = baseRatio * weight + occasionBoost + scheduledBoost + weekdayBoost;

    candidates.push({
      relative,
      warmth,
      score,
      upcomingOccasion
    });
  }

  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.relative.name.localeCompare(b.relative.name, 'ar');
  });

  const limit = Math.max(1, settings.dailyBatchSize) + Math.max(0, extraCount);
  const items = candidates.slice(0, limit);
  const waitingCount = Math.max(0, candidates.length - items.length);

  return {
    items,
    waitingCount,
    totalActiveCount: active.length,
    isQuietWeek: quiet
  };
}
