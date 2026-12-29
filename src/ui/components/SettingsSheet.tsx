import { useRef, useState } from 'preact/hooks';
import {
  X,
  Download,
  Upload,
  CalendarPlus,
  ShieldCheck,
  Sun,
  SlidersHorizontal,
  Clock,
  HardDrive,
  Minus,
  Plus,
  MessageSquareText,
  Bell
} from 'lucide-preact';
import { createBackupEnvelope, parseAndValidateBackup } from '../../domain/backup';
import { buildFridayRitualIcs } from '../../domain/links';
import type { AppSettings, BackupEnvelope, CheckIn, Relative } from '../../domain/types';
import { requestReminderPermission, sendTestReminder } from '../../native/reminders';

interface SettingsSheetProps {
  settings: AppSettings;
  relatives: Relative[];
  checkins: CheckIn[];
  onClose: () => void;
  onOpenTemplates: () => void;
  onUpdateSettings: (next: AppSettings) => void;
  onImportBackup: (envelope: BackupEnvelope, mode: 'merge' | 'replace') => void;
}

export function SettingsSheet({
  settings,
  relatives,
  checkins,
  onClose,
  onOpenTemplates,
  onUpdateSettings,
  onImportBackup
}: SettingsSheetProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [pendingBackup, setPendingBackup] = useState<{
    envelope: BackupEnvelope;
    relativeCount: number;
    checkinCount: number;
  } | null>(null);

  const isQuietWeek =
    settings.quietWeekUntil !== null && Date.parse(settings.quietWeekUntil) > Date.now();

  const toggleQuietWeek = () => {
    const nextUntil = isQuietWeek ? null : new Date(Date.now() + 7 * 86_400_000).toISOString();
    onUpdateSettings({ ...settings, quietWeekUntil: nextUntil });
  };

  const adjustBatchSize = (delta: number) => {
    const next = Math.min(5, Math.max(2, settings.dailyBatchSize + delta));
    onUpdateSettings({ ...settings, dailyBatchSize: next });
  };

  const handleExportJson = () => {
    const envelope = createBackupEnvelope(relatives, checkins, {
      ...settings,
      lastBackupAt: new Date().toISOString()
    });
    const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `silat-al-rahim-backup-${dateStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onUpdateSettings({ ...settings, lastBackupAt: envelope.exportedAt });
  };

  const handleExportFridayIcs = () => {
    const ics = buildFridayRitualIcs(window.location.origin);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'silat-friday-ritual.ics';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: Event) => {
    setImportError(null);
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const text = await file.text();
    const result = parseAndValidateBackup(text);
    if (!result.ok) {
      setImportError(result.message);
      setPendingBackup(null);
      return;
    }
    setPendingBackup({
      envelope: result.envelope,
      relativeCount: result.relativeCount,
      checkinCount: result.checkinCount
    });
  };

  return (
    <div class="sheet-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="الإعدادات">
      <div class="sheet" style={{ backgroundColor: 'var(--bg)' }} onClick={(e) => e.stopPropagation()}>
        <div class="sheet-handle" />
        <div class="sheet-header">
          <h2 class="sheet-title" style={{ fontSize: '1.35rem' }}>الإعدادات</h2>
          <button type="button" class="icon-btn" onClick={onClose} aria-label="إغلاق">
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        {/* Appearance Card */}
        <section class="settings-card">
          <div class="settings-card-head">
            <Sun size={18} strokeWidth={1.9} />
            <span>المظهر</span>
          </div>
          <div class="segmented" role="group" aria-label="اختيار المظهر">
            {([
              ['system', 'تلقائي'],
              ['light', 'فاتح'],
              ['dark', 'داكن']
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                class={`seg-btn ${settings.theme === val ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ ...settings, theme: val })}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        {/* Rhythm Card */}
        <section class="settings-card">
          <div class="settings-card-head">
            <SlidersHorizontal size={18} strokeWidth={1.9} />
            <span>الإيقاع</span>
          </div>

          <div class="settings-row">
            <span class="settings-row-title">الاقتراحات اليومية</span>
            <div class="stepper">
              <button type="button" class="stepper-btn" onClick={() => adjustBatchSize(-1)} aria-label="تقليل">
                <Minus size={16} strokeWidth={2.2} />
              </button>
              <span class="stepper-val tabular">{settings.dailyBatchSize} أشخاص</span>
              <button type="button" class="stepper-btn" onClick={() => adjustBatchSize(1)} aria-label="زيادة">
                <Plus size={16} strokeWidth={2.2} />
              </button>
            </div>
          </div>

          <div class="divider" />

          <div class="settings-row">
            <span class="settings-row-title">تعديل الهلال</span>
            <div class="segmented" style={{ width: '176px' }}>
              {([
                [-1, '-1'],
                [0, 'تلقائي'],
                [1, '+1']
              ] as const).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  class={`seg-btn tabular ${settings.hijriOffsetDays === val ? 'active' : ''}`}
                  style={{ minHeight: '34px', fontSize: '0.78rem' }}
                  onClick={() => onUpdateSettings({ ...settings, hijriOffsetDays: val })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Quiet Week Toggle Card */}
        <section class="settings-card">
          <div class="settings-row">
            <div class="settings-row-text">
              <span class="settings-card-head" style={{ fontSize: '0.95rem' }}>
                <Clock size={17} strokeWidth={1.9} />
                <span>وضع «أسبوع مزدحم»</span>
              </span>
              <span class="settings-row-desc">تقليل الاقتراحات لعرض الوالدين فقط مؤقتاً</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isQuietWeek}
              aria-label="تفعيل وضع أسبوع مزدحم"
              class={`toggle-switch ${isQuietWeek ? 'on' : ''}`}
              onClick={toggleQuietWeek}
            >
              <span class="toggle-knob" />
            </button>
          </div>
        </section>

        {/* Daily Reminders Card */}
        <section class="settings-card">
          <div class="settings-row">
            <div class="settings-row-text">
              <span class="settings-card-head" style={{ fontSize: '0.95rem' }}>
                <Bell size={17} strokeWidth={1.9} />
                <span>التذكيرات اليومية</span>
              </span>
              <span class="settings-row-desc">إشعار محلي يومي بدون إنترنت أو خوادم</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(settings.reminderEnabled)}
              aria-label="تفعيل التذكيرات اليومية"
              class={`toggle-switch ${settings.reminderEnabled ? 'on' : ''}`}
              onClick={async () => {
                const next = !settings.reminderEnabled;
                if (next) {
                  const granted = await requestReminderPermission();
                  if (!granted) {
                    setImportError('يرجى السماح بإرسال الإشعارات من إعدادات الهاتف أولاً.');
                    return;
                  }
                  setImportError(null);
                }
                onUpdateSettings({
                  ...settings,
                  reminderEnabled: next,
                  reminderTime: settings.reminderTime || '20:00'
                });
              }}
            >
              <span class="toggle-knob" />
            </button>
          </div>

          <div class="settings-row" style={{ marginTop: '4px' }}>
            <span class="settings-row-title">الوقت الموحّد للتطبيق</span>
            <input
              class="input tabular"
              type="time"
              dir="ltr"
              style={{ width: '132px', minHeight: '40px', paddingInline: '10px', fontSize: '0.9rem' }}
              value={settings.reminderTime || '20:00'}
              onInput={(e) =>
                onUpdateSettings({
                  ...settings,
                  reminderTime: (e.target as HTMLInputElement).value || '20:00'
                })
              }
            />
          </div>

          <button
            type="button"
            class="btn btn-outline btn-block"
            style={{ minHeight: '40px', fontSize: '0.82rem' }}
            onClick={() => void sendTestReminder()}
          >
            <Bell size={15} strokeWidth={2} />
            <span>جرّب الإشعار الآن</span>
          </button>
        </section>

        {/* Communication Messages Card */}
        <section class="settings-card">
          <div class="settings-row">
            <div class="settings-row-text">
              <span class="settings-card-head" style={{ fontSize: '0.95rem' }}>
                <MessageSquareText size={17} strokeWidth={1.9} />
                <span>رسائل التواصل</span>
              </span>
              <span class="settings-row-desc">
                تعديل وإضافة عناوين ونصوص الرسائل ({settings.messageTemplates?.length ?? 5})
              </span>
            </div>
            <button
              type="button"
              class="btn btn-outline"
              style={{ minHeight: '38px', paddingInline: '14px', fontSize: '0.8rem' }}
              onClick={onOpenTemplates}
            >
              إدارة
            </button>
          </div>
        </section>

        {/* Friday Calendar Anchor Card */}
        <section class="settings-card">
          <div class="settings-row">
            <div class="settings-row-text">
              <span class="settings-card-head" style={{ fontSize: '0.95rem' }}>
                <CalendarPlus size={17} strokeWidth={1.9} />
                <span>تذكير الجمعة للتقويم</span>
              </span>
              <span class="settings-row-desc">بدون إرسال أي أسماء إلى التقويم</span>
            </div>
            <button
              type="button"
              class="btn btn-outline"
              style={{ minHeight: '38px', paddingInline: '14px', fontSize: '0.8rem' }}
              onClick={handleExportFridayIcs}
            >
              إضافة
            </button>
          </div>
        </section>

        {/* Local Backup Card */}
        <section class="settings-card">
          <div class="settings-card-head">
            <HardDrive size={18} strokeWidth={1.9} />
            <span>النسخ الاحتياطي المحلي</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <button type="button" class="btn btn-primary" style={{ minHeight: '44px', fontSize: '0.875rem' }} onClick={handleExportJson}>
              <Download size={16} strokeWidth={2} />
              <span>تصدير نسخة</span>
            </button>
            <button
              type="button"
              class="btn btn-outline"
              style={{ minHeight: '44px', fontSize: '0.875rem' }}
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={16} strokeWidth={2} />
              <span>استيراد نسخة</span>
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
          {importError && (
            <p class="field-hint" style={{ color: 'var(--danger)' }}>
              {importError}
            </p>
          )}
          {pendingBackup && (
            <div class="whisper" style={{ flexDirection: 'column', gap: '8px' }}>
              <span>
                معاينة: {pendingBackup.relativeCount} قريباً • {pendingBackup.checkinCount} تواصلاً
              </span>
              <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                <button
                  type="button"
                  class="btn btn-primary"
                  style={{ flex: 1, minHeight: '40px', fontSize: '0.82rem' }}
                  onClick={() => {
                    onImportBackup(pendingBackup.envelope, 'merge');
                    setPendingBackup(null);
                    onClose();
                  }}
                >
                  دمج
                </button>
                <button
                  type="button"
                  class="btn btn-danger"
                  style={{ flex: 1, minHeight: '40px', fontSize: '0.82rem' }}
                  onClick={() => {
                    onImportBackup(pendingBackup.envelope, 'replace');
                    setPendingBackup(null);
                    onClose();
                  }}
                >
                  استبدال
                </button>
              </div>
            </div>
          )}
        </section>

        <div class="whisper" style={{ justifyContent: 'center', borderRadius: 'var(--radius-pill)' }}>
          <ShieldCheck size={16} strokeWidth={1.9} />
          <span>بياناتك محفوظة محلياً على جهازك فقط</span>
        </div>
      </div>
    </div>
  );
}
