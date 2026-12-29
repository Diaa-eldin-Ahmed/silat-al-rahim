import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { CalendarDays, Users, CalendarHeart, Settings, Plus, X } from 'lucide-preact';
import { getHijriDate } from './domain/hijri';
import { buildTodayQueue } from './domain/queue';
import {
  DEFAULT_MESSAGE_TEMPLATES,
  createDefaultSettings,
  type AppSettings,
  type BackupEnvelope,
  type Channel,
  type CheckIn,
  type MessageTemplate,
  type Relative
} from './domain/types';
import {
  addNoteToRelative,
  addRelativesBulk,
  deleteRelative,
  importBackup,
  loadAllData,
  logCheckIn,
  saveRelative,
  saveSettings,
  undoCheckIn
} from './storage/repository';
import { requestPersistentStorage } from './storage/db';
import { OnboardingView } from './ui/views/OnboardingView';
import { TodayView } from './ui/views/TodayView';
import { FamilyView } from './ui/views/FamilyView';
import { OccasionsView } from './ui/views/OccasionsView';
import { ContactSheet } from './ui/components/ContactSheet';
import { RelativeSheet } from './ui/components/RelativeSheet';
import { SettingsSheet } from './ui/components/SettingsSheet';
import { TemplatesSheet } from './ui/components/TemplatesSheet';
import { syncSystemBars } from './native/systemBars';
import {
  checkReminderPermission,
  isNativeRemindersSupported,
  requestReminderPermission,
  syncScheduledReminders
} from './native/reminders';

type Tab = 'today' | 'family' | 'occasions';

interface ToastState {
  message: string;
  checkinId?: string;
  relativeId?: string;
  relativeName?: string;
}

const PENDING_RETURN_KEY = 'silat-pending-return';

function applyTheme(theme: AppSettings['theme']) {
  const isDark =
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  const meta = document.getElementById('meta-theme-color');
  if (meta) meta.setAttribute('content', isDark ? '#0B1117' : '#F3F7F6');
  syncSystemBars(isDark);
  try {
    localStorage.setItem('silat-theme', theme);
  } catch {
    // ignore
  }
}

const TAB_TITLES: Record<Tab, string> = {
  today: 'اليوم',
  family: 'العائلة',
  occasions: 'المناسبات'
};

export function App() {
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('today');
  const [relatives, setRelatives] = useState<Relative[]>([]);
  const [checkins, setCheckins] = useState<CheckIn[]>([]);
  const [settings, setSettings] = useState<AppSettings>({ ...createDefaultSettings(), theme: 'light' });
  const [extraCount, setExtraCount] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  const [contactTarget, setContactTarget] = useState<Relative | null>(null);
  const [editTarget, setEditTarget] = useState<Relative | null | 'new'>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [noteTarget, setNoteTarget] = useState<{ id: string; name: string } | null>(null);
  const [noteText, setNoteText] = useState('');
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<number | null>(null);

  const [pendingReturn, setPendingReturn] = useState<{ relative: Relative; channel: Channel } | null>(null);
  const [notifGranted, setNotifGranted] = useState(true);
  const [dismissedNotifBanner, setDismissedNotifBanner] = useState(false);

  const navStateRef = useRef({
    tab,
    hasNote: false,
    hasTemplates: false,
    hasSettings: false,
    hasEdit: false,
    hasContact: false
  });
  navStateRef.current = {
    tab,
    hasNote: Boolean(noteTarget),
    hasTemplates: showTemplates,
    hasSettings: showSettings,
    hasEdit: Boolean(editTarget),
    hasContact: Boolean(contactTarget)
  };

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let handle: { remove: () => Promise<void> } | null = null;
    void CapApp.addListener('backButton', () => {
      const s = navStateRef.current;
      if (s.hasNote) {
        setNoteTarget(null);
      } else if (s.hasTemplates) {
        setShowTemplates(false);
      } else if (s.hasSettings) {
        setShowSettings(false);
      } else if (s.hasEdit) {
        setEditTarget(null);
      } else if (s.hasContact) {
        setContactTarget(null);
      } else if (s.tab !== 'today') {
        setTab('today');
      } else {
        void CapApp.exitApp();
      }
    }).then((h) => {
      handle = h;
    });
    return () => {
      if (handle) void handle.remove();
    };
  }, []);

  useEffect(() => {
    if (!isNativeRemindersSupported()) return;
    const refreshPerm = () => {
      void checkReminderPermission().then((ok) => setNotifGranted(ok));
    };
    refreshPerm();
    document.addEventListener('visibilitychange', refreshPerm);
    return () => document.removeEventListener('visibilitychange', refreshPerm);
  }, []);

  useEffect(() => {
    if (loading) return;
    void syncScheduledReminders(settings, relatives);
  }, [loading, settings.reminderEnabled, settings.reminderTime, relatives]);

  const refreshData = async () => {
    const data = await loadAllData();
    const resolvedTheme = data.settings.onboardingCompleted ? data.settings.theme : 'light';
    const nextSettings = { ...data.settings, theme: resolvedTheme };
    setRelatives(data.relatives);
    setCheckins(data.checkins);
    setSettings(nextSettings);
    applyTheme(resolvedTheme);
  };

  useEffect(() => {
    refreshData().finally(() => {
      setLoading(false);
      void requestPersistentStorage();
    });

    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const checkPendingReturn = () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const raw = sessionStorage.getItem(PENDING_RETURN_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as { relativeId: string; channel: Channel; startedAt: number };
        if (Date.now() - parsed.startedAt > 2 * 60 * 60 * 1000) {
          sessionStorage.removeItem(PENDING_RETURN_KEY);
          return;
        }
        const rel = relatives.find((r) => r.id === parsed.relativeId);
        if (rel) setPendingReturn({ relative: rel, channel: parsed.channel });
      } catch {
        // ignore
      }
    };
    document.addEventListener('visibilitychange', checkPendingReturn);
    return () => document.removeEventListener('visibilitychange', checkPendingReturn);
  }, [relatives]);

  const showToast = (next: ToastState) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast(next);
    toastTimer.current = window.setTimeout(() => setToast(null), 5000);
  };

  const hijri = useMemo(() => getHijriDate(new Date(), settings.hijriOffsetDays), [settings.hijriOffsetDays]);
  const queue = useMemo(
    () => buildTodayQueue(relatives, settings, new Date(), extraCount),
    [relatives, settings, extraCount]
  );

  const handleOnboardingComplete = async (initialRelatives: Relative[]) => {
    await addRelativesBulk(initialRelatives);
    let granted = false;
    if (isNativeRemindersSupported()) {
      granted = await requestReminderPermission();
      setNotifGranted(granted);
    }
    const nextSettings: AppSettings = {
      ...settings,
      onboardingCompleted: true,
      theme: 'light',
      reminderEnabled: granted,
      reminderTime: settings.reminderTime || '20:00'
    };
    await saveSettings(nextSettings);
    await refreshData();
  };

  const handleEnableReminders = async () => {
    const granted = await requestReminderPermission();
    setNotifGranted(granted);
    if (granted) {
      const next: AppSettings = {
        ...settings,
        reminderEnabled: true,
        reminderTime: settings.reminderTime || '20:00'
      };
      await saveSettings(next);
      setSettings(next);
      setDismissedNotifBanner(true);
      showToast({ message: `تم تفعيل التذكير اليومي الساعة ${next.reminderTime}` });
    } else {
      showToast({ message: 'يرجى السماح بالإشعارات من إعدادات الهاتف' });
    }
  };

  const handleQuickLog = async (relativeId: string, channel: Channel, occurredAt?: string) => {
    const { checkin, relative } = await logCheckIn({ relativeId, channel, occurredAt });
    setRelatives((prev) => prev.map((r) => (r.id === relative.id ? relative : r)));
    setCheckins((prev) => [checkin, ...prev]);
    sessionStorage.removeItem(PENDING_RETURN_KEY);
    setPendingReturn(null);
    showToast({
      message: `سُجِّل الاطمئنان على ${relative.name}`,
      checkinId: checkin.id,
      relativeId: relative.id,
      relativeName: relative.name
    });
  };

  const handleUndo = async () => {
    if (!toast?.checkinId || !toast.relativeId) return;
    const restored = await undoCheckIn(toast.checkinId, toast.relativeId);
    if (restored) {
      setRelatives((prev) => prev.map((r) => (r.id === restored.id ? restored : r)));
      setCheckins((prev) => prev.filter((c) => c.id !== toast.checkinId));
    }
    setToast(null);
  };

  const handleLaunchExternal = (relativeId: string, channel: Channel) => {
    try {
      sessionStorage.setItem(
        PENDING_RETURN_KEY,
        JSON.stringify({ relativeId, channel, startedAt: Date.now() })
      );
    } catch {
      // ignore
    }
  };

  const handleSaveRelative = async (rel: Relative) => {
    const saved = await saveRelative(rel);
    setRelatives((prev) => {
      const exists = prev.some((r) => r.id === saved.id);
      return exists ? prev.map((r) => (r.id === saved.id ? saved : r)) : [saved, ...prev];
    });
    showToast({ message: `تم حفظ ${saved.name}` });
  };

  const handleDeleteRelative = async (relativeId: string) => {
    await deleteRelative(relativeId);
    setRelatives((prev) => prev.filter((r) => r.id !== relativeId));
    setCheckins((prev) => prev.filter((c) => c.relativeId !== relativeId));
    showToast({ message: 'تم حذف القريب' });
  };

  const handleUpdateSettings = async (next: AppSettings) => {
    await saveSettings(next);
    setSettings(next);
    applyTheme(next.theme);
  };

  const handleImportBackup = async (envelope: BackupEnvelope, mode: 'merge' | 'replace') => {
    await importBackup(envelope, mode);
    await refreshData();
    showToast({ message: mode === 'merge' ? 'تم دمج النسخة الاحتياطية' : 'تمت استعادة النسخة الاحتياطية' });
  };

  const handleSaveQuickNote = async (e: Event) => {
    e.preventDefault();
    if (!noteTarget || !noteText.trim()) return;
    const updated = await addNoteToRelative(noteTarget.id, noteText, true);
    if (updated) {
      setRelatives((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    }
    setNoteText('');
    setNoteTarget(null);
    showToast({ message: 'حُفظت الملاحظة للمرة القادمة' });
  };

  if (loading) {
    return (
      <div class="app-shell" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <img src="./icons/logo.png" alt="صلة الرحم" style={{ width: '56px', height: '56px', borderRadius: '16px', marginBottom: '12px' }} />
        <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem' }}>جارٍ فتح دفتر العائلة...</p>
      </div>
    );
  }

  if (!settings.onboardingCompleted) {
    return <OnboardingView onComplete={handleOnboardingComplete} />;
  }

  return (
    <div class="app-shell">
      <header class={`app-header ${scrolled ? 'scrolled' : ''}`}>
        <div class="header-title-group">
          <h1 class="header-title">{tab === 'today' ? 'ود' : TAB_TITLES[tab]}</h1>
          {tab === 'today' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
              <span class="header-date tabular">{hijri.formattedShort}</span>
              <span class="tabular" style={{ fontSize: '0.75rem', color: 'var(--ink-soft)' }}>
                {hijri.gregorianFormatted}
              </span>
            </div>
          )}
        </div>
        {tab === 'family' ? (
          <button
            type="button"
            class="header-action-btn header-action-btn--primary"
            onClick={() => setEditTarget('new')}
            aria-label="إضافة قريب"
          >
            <Plus size={22} strokeWidth={2.2} />
          </button>
        ) : (
          <button type="button" class="header-action-btn" onClick={() => setShowSettings(true)} aria-label="الإعدادات">
            <Settings size={20} strokeWidth={1.85} />
          </button>
        )}
      </header>

      <main key={tab} class="view-enter">
        {tab === 'today' && (
          <TodayView
            queue={queue}
            hijri={hijri}
            showReminderBanner={
              isNativeRemindersSupported() &&
              !dismissedNotifBanner &&
              (!notifGranted || !settings.reminderEnabled)
            }
            onEnableReminders={() => void handleEnableReminders()}
            onDismissReminderBanner={() => setDismissedNotifBanner(true)}
            pendingReturn={pendingReturn}
            onDismissReturn={() => {
              sessionStorage.removeItem(PENDING_RETURN_KEY);
              setPendingReturn(null);
            }}
            onConfirmReturn={(id, ch) => void handleQuickLog(id, ch)}
            onOpenContact={(r) => setContactTarget(r)}
            onQuickDone={(r) => void handleQuickLog(r.id, r.preferredChannel ?? 'call')}
            onShowMore={() => setExtraCount((c) => c + 1)}
            onAddRelative={() => setEditTarget('new')}
          />
        )}
        {tab === 'family' && (
          <FamilyView relatives={relatives} onSelect={(r) => setEditTarget(r)} />
        )}
        {tab === 'occasions' && (
          <OccasionsView
            hijri={hijri}
            relativeCount={relatives.filter((r) => r.status === 'active').length}
            onExportToast={(msg) => showToast({ message: msg })}
          />
        )}
      </main>

      <div class="floating-dock-wrap">
        <nav class="floating-dock" aria-label="التنقل الرئيسي">
          <button
            type="button"
            class={`dock-tab ${tab === 'today' ? 'active' : ''}`}
            onClick={() => setTab('today')}
          >
            <CalendarDays size={20} strokeWidth={tab === 'today' ? 2.2 : 1.75} />
            <span>اليوم</span>
          </button>
          <button
            type="button"
            class={`dock-tab ${tab === 'family' ? 'active' : ''}`}
            onClick={() => setTab('family')}
          >
            <Users size={20} strokeWidth={tab === 'family' ? 2.2 : 1.75} />
            <span>العائلة</span>
          </button>
          <button
            type="button"
            class={`dock-tab ${tab === 'occasions' ? 'active' : ''}`}
            onClick={() => setTab('occasions')}
          >
            <CalendarHeart size={20} strokeWidth={tab === 'occasions' ? 2.2 : 1.75} />
            <span>المناسبات</span>
          </button>
        </nav>
      </div>

      {toast && (
        <div class="toast" role="status" aria-live="polite">
          <span>{toast.message}</span>
          <div class="toast-actions">
            {toast.relativeId && toast.relativeName && (
              <button
                type="button"
                class="toast-btn"
                onClick={() => {
                  setNoteTarget({ id: toast.relativeId!, name: toast.relativeName! });
                  setToast(null);
                }}
              >
                + ملاحظة
              </button>
            )}
            {toast.checkinId && (
              <button type="button" class="toast-btn" onClick={() => void handleUndo()}>
                تراجع
              </button>
            )}
          </div>
        </div>
      )}

      {contactTarget && (
        <ContactSheet
          relative={contactTarget}
          defaultCountryCode={settings.defaultCountryCode}
          customTemplates={settings.messageTemplates}
          onClose={() => setContactTarget(null)}
          onOpenTemplates={() => setShowTemplates(true)}
          onLaunchExternal={handleLaunchExternal}
          onQuickLog={(id, ch, at) => void handleQuickLog(id, ch, at)}
          onEditPhone={(r) => {
            setContactTarget(null);
            setEditTarget(r);
          }}
        />
      )}

      {editTarget && (
        <RelativeSheet
          existing={editTarget === 'new' ? null : editTarget}
          checkins={checkins}
          onClose={() => setEditTarget(null)}
          onSave={(r) => void handleSaveRelative(r)}
          onDelete={(id) => void handleDeleteRelative(id)}
        />
      )}

      {showSettings && (
        <SettingsSheet
          settings={settings}
          relatives={relatives}
          checkins={checkins}
          onClose={() => setShowSettings(false)}
          onOpenTemplates={() => setShowTemplates(true)}
          onUpdateSettings={(next) => void handleUpdateSettings(next)}
          onImportBackup={(env, mode) => void handleImportBackup(env, mode)}
        />
      )}

      {showTemplates && (
        <TemplatesSheet
          templates={
            settings.messageTemplates && settings.messageTemplates.length > 0
              ? settings.messageTemplates
              : DEFAULT_MESSAGE_TEMPLATES.map((t) => ({ ...t }))
          }
          onClose={() => setShowTemplates(false)}
          onSave={(next: MessageTemplate[]) => {
            void handleUpdateSettings({ ...settings, messageTemplates: next });
            showToast({ message: 'تم حفظ رسائل التواصل' });
          }}
        />
      )}

      {noteTarget && (
        <div class="sheet-backdrop" onClick={() => setNoteTarget(null)} role="dialog" aria-modal="true">
          <form class="sheet" onSubmit={handleSaveQuickNote} onClick={(e) => e.stopPropagation()}>
            <div class="sheet-handle" />
            <div class="sheet-header">
              <h2 class="sheet-title">ملاحظة سريعة لـ {noteTarget.name}</h2>
              <button type="button" class="icon-btn" onClick={() => setNoteTarget(null)} aria-label="إغلاق">
                <X size={18} strokeWidth={2} />
              </button>
            </div>
            <textarea
              class="textarea"
              placeholder="مثال: بنتها بدأت امتحانات، أو موعد تحاليل الأسبوع الجاي..."
              value={noteText}
              onInput={(e) => setNoteText((e.target as HTMLTextAreaElement).value)}
              autoFocus
            />
            <button type="submit" class="btn btn-primary btn-block">
              حفظ على بطاقة اليوم
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
