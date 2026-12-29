export interface HijriDateInfo {
  day: number;
  month: number;
  year: number;
  monthName: string;
  weekdayName: string;
  formattedShort: string;
  gregorianFormatted: string;
  seasonLabel: string | null;
}

const HIJRI_MONTHS_AR: readonly string[] = [
  'محرم',
  'صفر',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة'
] as const;

export function getHijriDate(now: Date = new Date(), offsetDays: -1 | 0 | 1 = 0): HijriDateInfo {
  const adjusted = new Date(now.getTime() + offsetDays * 86_400_000);

  const weekdayName = new Intl.DateTimeFormat('ar-EG', {
    weekday: 'long'
  }).format(adjusted);

  const gregorianFormatted = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(now);

  let day = 1;
  let month = 1;
  let year = 1448;

  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric'
    }).formatToParts(adjusted);

    const d = Number(parts.find((p) => p.type === 'day')?.value);
    const m = Number(parts.find((p) => p.type === 'month')?.value);
    const y = Number(parts.find((p) => p.type === 'year')?.value);

    if (!Number.isNaN(d) && d >= 1 && d <= 30) day = d;
    if (!Number.isNaN(m) && m >= 1 && m <= 12) month = m;
    if (!Number.isNaN(y) && y >= 1300) year = y;
  } catch {
    // Fallback if runtime lacks islamic-umalqura calendar
  }

  const monthName = HIJRI_MONTHS_AR[month - 1] ?? '';

  let seasonLabel: string | null = null;
  if (month === 9) seasonLabel = 'أجواء رمضان المباركة';
  else if (month === 10 && day <= 4) seasonLabel = 'عيد الفطر المبارك';
  else if (month === 12 && day >= 9 && day <= 13) seasonLabel = 'أيام عيد الأضحى المباركة';

  return {
    day,
    month,
    year,
    monthName,
    weekdayName,
    formattedShort: `${weekdayName} • ${day} ${monthName}`,
    gregorianFormatted,
    seasonLabel
  };
}
