/**
 * Normalize phone numbers to digits suitable for wa.me links.
 * Converts local Egyptian numbers (e.g. 01012345678) using defaultCountryCode (+20).
 */
export function normalizePhoneForWhatsApp(raw: string, defaultCountryCode = '+20'): string {
  const cleaned = raw.replace(/[^\d+]/g, '');
  if (!cleaned) return '';

  const ccDigits = defaultCountryCode.replace(/\D/g, '') || '20';

  if (cleaned.startsWith('+')) {
    return cleaned.slice(1).replace(/\D/g, '');
  }
  if (cleaned.startsWith('00')) {
    return cleaned.slice(2).replace(/\D/g, '');
  }
  if (cleaned.startsWith('0') && cleaned.length >= 10) {
    return ccDigits + cleaned.slice(1);
  }
  return cleaned.replace(/\D/g, '');
}

export function buildTelUrl(rawPhone: string, defaultCountryCode = '+20'): string | null {
  const digits = normalizePhoneForWhatsApp(rawPhone, defaultCountryCode);
  if (!digits) return null;
  return `tel:+${digits}`;
}

export function buildWhatsAppUrl(
  rawPhone: string | undefined,
  message: string,
  defaultCountryCode = '+20'
): string {
  const encodedText = encodeURIComponent(message.trim());
  const digits = rawPhone ? normalizePhoneForWhatsApp(rawPhone, defaultCountryCode) : '';
  if (digits) {
    return `https://wa.me/${digits}?text=${encodedText}`;
  }
  return `https://wa.me/?text=${encodedText}`;
}

export function buildFridayRitualIcs(appUrl = 'https://silat-al-rahim.app'): string {
  const uid = `silat-friday-${Date.now()}@local`;
  const now = new Date();
  const dtstamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  // Next Friday at 15:00 local time
  const nextFriday = new Date(now);
  const diff = (5 - now.getDay() + 7) % 7 || 7;
  nextFriday.setDate(now.getDate() + diff);
  const yyyy = nextFriday.getFullYear();
  const mm = String(nextFriday.getMonth() + 1).padStart(2, '0');
  const dd = String(nextFriday.getDate()).padStart(2, '0');
  const dtstart = `${yyyy}${mm}${dd}T150000`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Silat Al-Rahim//Local Organizer//AR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART:${dtstart}`,
    'DURATION:PT15M',
    'RRULE:FREQ=WEEKLY;BYDAY=FR',
    'SUMMARY:دقيقتان لصلة الرحم',
    `DESCRIPTION:افتح تطبيق صلة الرحم للاطمئنان على 2-3 من أحبابك.\\n${appUrl}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:دقيقتان لصلة الرحم',
    'TRIGGER:-PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
}
