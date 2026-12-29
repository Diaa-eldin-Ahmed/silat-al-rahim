import { describe, expect, it } from 'vitest';
import { buildTodayQueue, computeWarmth } from '../src/domain/queue';
import { buildTelUrl, buildWhatsAppUrl, normalizePhoneForWhatsApp, buildFridayRitualIcs } from '../src/domain/links';
import { getHijriDate } from '../src/domain/hijri';
import { getGreetingsForRelative } from '../src/domain/greetings';
import { createBackupEnvelope, parseAndValidateBackup } from '../src/domain/backup';
import { createDefaultSettings, type Relative } from '../src/domain/types';

function makeRel(overrides: Partial<Relative> = {}): Relative {
  const now = '2026-12-20T10:00:00.000Z';
  return {
    id: overrides.id ?? 'r1',
    name: overrides.name ?? 'خالتي منى',
    relationTag: overrides.relationTag ?? 'aunt_m',
    circle: overrides.circle ?? 'elders',
    cadenceDays: overrides.cadenceDays ?? 14,
    notes: [],
    occasions: [],
    lastContactedAt: null,
    snoozedUntil: null,
    status: 'active',
    createdAt: now,
    updatedAt: now,
    ...overrides
  };
}

describe('domain/queue', () => {
  it('caps Today queue at dailyBatchSize (3) and reports waiting count gently', () => {
    const now = new Date('2026-12-29T10:00:00.000Z');
    const old = '2026-11-01T10:00:00.000Z';
    const rels = [
      makeRel({ id: '1', name: 'أمي', relationTag: 'mother', circle: 'parents', cadenceDays: 2, lastContactedAt: old }),
      makeRel({ id: '2', name: 'أبي', relationTag: 'father', circle: 'parents', cadenceDays: 2, lastContactedAt: old }),
      makeRel({ id: '3', name: 'أخي أحمد', relationTag: 'brother', circle: 'immediate', cadenceDays: 7, lastContactedAt: old }),
      makeRel({ id: '4', name: 'عمي سالم', relationTag: 'uncle_p', circle: 'elders', cadenceDays: 14, lastContactedAt: old }),
      makeRel({ id: '5', name: 'خالتي منى', relationTag: 'aunt_m', circle: 'elders', cadenceDays: 14, lastContactedAt: old })
    ];

    const result = buildTodayQueue(rels, createDefaultSettings(), now);
    expect(result.items).toHaveLength(3);
    expect(result.waitingCount).toBe(2);
    expect(result.items[0]?.relative.circle).toBe('parents');
  });

  it('hides freshly contacted relatives and snoozed relatives', () => {
    const now = new Date('2026-12-29T10:00:00.000Z');
    const fresh = makeRel({ id: '1', cadenceDays: 14, lastContactedAt: '2026-12-27T10:00:00.000Z' });
    const snoozed = makeRel({ id: '2', cadenceDays: 7, lastContactedAt: '2026-11-01T10:00:00.000Z', snoozedUntil: '2027-01-05T10:00:00.000Z' });
    expect(computeWarmth(fresh, now).tier).toBe('fresh');
    expect(buildTodayQueue([fresh, snoozed], createDefaultSettings(), now).items).toHaveLength(0);
  });

  it('quiet week keeps only parents visible', () => {
    const now = new Date('2026-12-29T10:00:00.000Z');
    const settings = { ...createDefaultSettings(), quietWeekUntil: '2027-01-05T10:00:00.000Z' };
    const parent = makeRel({ id: '1', name: 'أمي', circle: 'parents', lastContactedAt: '2026-11-01T10:00:00.000Z' });
    const cousin = makeRel({ id: '2', name: 'ابن عمي', circle: 'extended', lastContactedAt: '2026-11-01T10:00:00.000Z' });
    const result = buildTodayQueue([parent, cousin], settings, now);
    expect(result.isQuietWeek).toBe(true);
    expect(result.items.map((i) => i.relative.id)).toEqual(['1']);
  });
});

describe('domain/links', () => {
  it('normalizes Egyptian local numbers to international format', () => {
    expect(normalizePhoneForWhatsApp('01012345678', '+20')).toBe('201012345678');
    expect(normalizePhoneForWhatsApp('+20 100 555 1234', '+20')).toBe('201005551234');
    expect(buildTelUrl('01012345678', '+20')).toBe('tel:+201012345678');
  });

  it('supports phone-free WhatsApp links', () => {
    const url = buildWhatsAppUrl(undefined, 'السلام عليكم');
    expect(url).toBe('https://wa.me/?text=%D8%A7%D9%84%D8%B3%D9%84%D8%A7%D9%85%20%D8%B9%D9%84%D9%8A%D9%83%D9%85');
  });

  it('builds a valid weekly Friday .ics calendar anchor without personal data', () => {
    const ics = buildFridayRitualIcs('https://example.app');
    expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=FR');
    expect(ics).toContain('SUMMARY:دقيقتان لصلة الرحم');
  });
});

describe('domain/hijri & greetings & backup', () => {
  it('formats Hijri date cleanly', () => {
    const info = getHijriDate(new Date('2026-12-29T10:00:00.000Z'), 0);
    expect(info.monthName.length).toBeGreaterThan(0);
    expect(info.formattedShort).toContain('•');
  });

  it('returns gender/seniority appropriate greetings', () => {
    const mom = makeRel({ name: 'أمي', relationTag: 'mother', circle: 'parents' });
    const templates = getGreetingsForRelative(mom);
    expect(templates.length).toBeGreaterThanOrEqual(3);
    expect(templates[0]?.text).toContain('أمي');
  });

  it('round-trips backup JSON envelope', () => {
    const env = createBackupEnvelope([makeRel()], [], createDefaultSettings());
    const parsed = parseAndValidateBackup(JSON.stringify(env));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.relativeCount).toBe(1);
    }
  });
});
