import { useRef, useState } from 'preact/hooks';
import { X, Download, Upload, CalendarPlus, ShieldCheck, Moon } from 'lucide-preact';
import { createBackupEnvelope, parseAndValidateBackup } from '../../domain/backup';
import { buildFridayRitualIcs } from '../../domain/links';
import type { AppSettings, BackupEnvelope, CheckIn, Relative } from '../../domain/types';

interface SettingsSheetProps {
  settings: AppSettings;
  relatives: Relative[];
  checkins: CheckIn[];
  onClose: () => void;
  onUpdateSettings: (next: AppSettings) => void;
  onImportBackup: (envelope: BackupEnvelope, mode: 'merge' | 'replace') => void;
}

export function SettingsSheet({
  settings,
  relatives,
  checkins,
  onClose,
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

  const handleTheme = (theme: AppSettings['theme']) => {
    onUpdateSettings({ ...settings, theme });
  };

  return (
    <div class="sheet-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="الإعدادات">
      <div class="sheet" onClick={(e) => e.stopPropagation()}>
        <div class="sheet-handle" />
        <div class="sheet-header">
          <h2 class="sheet-title">الإعدادات والخصوصية</h2>
          <button type="button" class="icon-btn" onClick={onClose} aria-label="إغلاق">
            <X size={20} strokeWidth={1.75} />
          </button>
        </div>

        <div class="field">
          <span class="field-label">المظهر</span>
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
                onClick={() => handleTheme(val)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <label class="field">
            <span class="field-label">عدد اقتراحات اليوم</span>
            <select
              class="select tabular"
              value={settings.dailyBatchSize}
              onChange={(e) =>
                onUpdateSettings({ ...settings, dailyBatchSize: Number((e.target as HTMLSelectElement).value) })
              }
            >
              {[2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} أشخاص
                </option>
              ))}
            </select>
          </label>

          <label class="field">
            <span class="field-label">تعديل الهلال الهجري</span>
            <select
              class="select"
              value={settings.hijriOffsetDays}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  hijriOffsetDays: Number((e.target as HTMLSelectElement).value) as -1 | 0 | 1
                })
              }
            >
              <option value={-1}>-1 يوم</option>
              <option value={0}>تلقائي</option>
              <option value={1}>+1 يوم</option>
            </select>
          </label>
        </div>

        <button
          type="button"
          class={`btn ${isQuietWeek ? 'btn-primary' : 'btn-secondary'} btn-block`}
          onClick={toggleQuietWeek}
        >
          <Moon size={18} strokeWidth={1.75} />
          <span>{isQuietWeek ? 'أسبوع مزدحم مفعّل (إيقاف التهدئة)' : 'تفعيل وضع «أسبوع مزدحم»'}</span>
        </button>

        <div class="divider" />

        <div class="field">
          <span class="field-label">تذكير أسبوعي موثوق (بدون خادم)</span>
          <button type="button" class="btn btn-secondary btn-block" onClick={handleExportFridayIcs}>
            <CalendarPlus size={18} strokeWidth={1.75} />
            <span>إضافة تذكير الجمعة لتقويم الهاتف (.ics)</span>
          </button>
          <span class="field-hint">لا تُرسل أي أسماء أو ملاحظات إلى التقويم — فقط تذكير محايد: «دقيقتان لصلة الرحم».</span>
        </div>

        <div class="field">
          <span class="field-label">النسخ الاحتياطي المحلي (JSON)</span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <button type="button" class="btn btn-secondary" onClick={handleExportJson}>
              <Download size={17} strokeWidth={1.75} />
              <span>تصدير نسخة</span>
            </button>
            <button type="button" class="btn btn-secondary" onClick={() => fileRef.current?.click()}>
              <Upload size={17} strokeWidth={1.75} />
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
                معاينة الملف: {pendingBackup.relativeCount} قريباً • {pendingBackup.checkinCount} تواصلاً
              </span>
              <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                <button
                  type="button"
                  class="btn btn-primary"
                  style={{ flex: 1, minHeight: '42px', fontSize: '0.875rem' }}
                  onClick={() => {
                    onImportBackup(pendingBackup.envelope, 'merge');
                    setPendingBackup(null);
                    onClose();
                  }}
                >
                  دمج مع الحالي
                </button>
                <button
                  type="button"
                  class="btn btn-danger"
                  style={{ flex: 1, minHeight: '42px', fontSize: '0.875rem' }}
                  onClick={() => {
                    onImportBackup(pendingBackup.envelope, 'replace');
                    setPendingBackup(null);
                    onClose();
                  }}
                >
                  استبدال كامل
                </button>
              </div>
            </div>
          )}
        </div>

        <div class="whisper">
          <ShieldCheck size={16} strokeWidth={1.75} />
          <span>كل بياناتك محفوظة محلياً داخل هذا الهاتف فقط — بلا حسابات، بلا خوادم، بلا تتبّع.</span>
        </div>
      </div>
    </div>
  );
}
