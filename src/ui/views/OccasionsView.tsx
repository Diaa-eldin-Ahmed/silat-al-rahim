import { CalendarHeart, MoonStar, Sparkles, CalendarPlus } from 'lucide-preact';
import type { HijriDateInfo } from '../../domain/hijri';
import { buildFridayRitualIcs } from '../../domain/links';

interface OccasionsViewProps {
  hijri: HijriDateInfo;
  relativeCount: number;
  onExportToast: (msg: string) => void;
}

export function OccasionsView({ hijri, relativeCount, onExportToast }: OccasionsViewProps) {
  const handleAddFriday = () => {
    const ics = buildFridayRitualIcs(window.location.origin);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'silat-friday-ritual.ics';
    a.click();
    URL.revokeObjectURL(url);
    onExportToast('تم تجهيز ملف تذكير الجمعة (.ics)');
  };

  return (
    <div class="page-content">
      <div class="group-card">
        <div class="circle-heading">
          <span>التاريخ الهجري اليوم</span>
          <span class="warmth-pill" data-tier="fresh">
            {hijri.year} هـ
          </span>
        </div>
        <p style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--ink)' }}>{hijri.formattedShort}</p>
        <p class="tabular" style={{ fontSize: '0.875rem', color: 'var(--ink-muted)', marginTop: '-4px' }}>
          {hijri.gregorianFormatted}
        </p>
        <p class="field-hint">
          {hijri.seasonLabel ? hijri.seasonLabel : 'يمكنك ضبط تعديل الهلال (±1 يوم) من شاشة الإعدادات.'}
        </p>
      </div>

      <section class="family-group">
        <h2 class="circle-heading">
          <span>طقس التواصل الأسبوعي</span>
        </h2>
        <div class="occasion-card">
          <div class="occasion-icon">
            <CalendarPlus size={22} strokeWidth={1.85} />
          </div>
          <div class="occasion-main">
            <span class="occasion-title">تذكير الجمعة في التقويم</span>
            <span class="occasion-desc">حدث متكرر كل جمعة بدون إرسال أي أسماء أو ملاحظات شخصية</span>
          </div>
          <button
            type="button"
            class="btn btn-primary"
            style={{ minHeight: '40px', paddingInline: '14px', fontSize: '0.82rem' }}
            onClick={handleAddFriday}
          >
            إضافة
          </button>
        </div>
      </section>

      <section class="family-group">
        <h2 class="circle-heading">
          <span>المواسم القادمة</span>
          <span class="count-badge tabular">3</span>
        </h2>

        <div class="occasion-card">
          <div class="occasion-icon">
            <MoonStar size={22} strokeWidth={1.85} />
          </div>
          <div class="occasion-main">
            <span class="occasion-title">شهر رمضان المبارك</span>
            <span class="occasion-desc">تهنئة دافئة لـ {relativeCount} من أهلك مع مطلع الشهر</span>
          </div>
        </div>

        <div class="occasion-card">
          <div class="occasion-icon">
            <Sparkles size={22} strokeWidth={1.85} />
          </div>
          <div class="occasion-main">
            <span class="occasion-title">عيد الفطر المبارك</span>
            <span class="occasion-desc">تواصل مبكّر مع الوالدين والكبار ليلة العيد</span>
          </div>
        </div>

        <div class="occasion-card">
          <div class="occasion-icon">
            <CalendarHeart size={22} strokeWidth={1.85} />
          </div>
          <div class="occasion-main">
            <span class="occasion-title">عيد الأضحى المبارك</span>
            <span class="occasion-desc">فرصة لطيفة للاتصال بالأعمام والأخوال والأقارب المسافرين</span>
          </div>
        </div>
      </section>
    </div>
  );
}
