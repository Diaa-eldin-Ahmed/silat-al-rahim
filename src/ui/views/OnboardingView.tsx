import { useState } from 'preact/hooks';
import { Check, Plus, X, Users, ArrowLeft, Contact } from 'lucide-preact';
import { CIRCLES, RELATION_PRESETS, type CircleId, type Relative, type RelationTag } from '../../domain/types';
import { createNewId } from '../../storage/repository';
import { isContactPickerAvailable, pickContactsFromDevice } from '../../native/contactPicker';

interface OnboardingViewProps {
  onComplete: (relatives: Relative[]) => void;
}

interface DraftItem {
  key: string;
  tag: RelationTag;
  label: string;
  circle: CircleId;
  cadenceDays: number;
  phone?: string;
}

export function OnboardingView({ onComplete }: OnboardingViewProps) {
  const [selectedKeys, setSelectedKeys] = useState<string[]>(['mother', 'father']);
  const [customList, setCustomList] = useState<DraftItem[]>([]);
  const [customName, setCustomName] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const canPickContacts = isContactPickerAvailable();

  const togglePreset = (tag: RelationTag) => {
    setSelectedKeys((prev) =>
      prev.includes(tag) ? prev.filter((k) => k !== tag) : [...prev, tag]
    );
  };

  const handleAddCustom = () => {
    const trimmed = customName.trim();
    if (!trimmed) return;
    setCustomList((prev) => [
      ...prev,
      {
        key: createNewId(),
        tag: 'other',
        label: trimmed,
        circle: 'elders',
        cadenceDays: 14
      }
    ]);
    setCustomName('');
    setFeedback(`تمت إضافة «${trimmed}»`);
    setTimeout(() => setFeedback(null), 2200);
  };

  const handleRemoveCustom = (key: string) => {
    setCustomList((prev) => prev.filter((item) => item.key !== key));
  };

  const handlePickContacts = async () => {
    const picked = await pickContactsFromDevice();
    if (picked.length === 0) return;
    const mapped: DraftItem[] = picked.map((c) => ({
      key: createNewId(),
      tag: 'other',
      label: c.name,
      circle: 'elders',
      cadenceDays: 14,
      phone: c.phone
    }));
    setCustomList((prev) => [...prev, ...mapped]);
    setFeedback(`تم استيراد ${mapped.length === 1 ? `«${mapped[0]!.label}»` : `${mapped.length} أسماء`} بنجاح`);
    setTimeout(() => setFeedback(null), 2600);
  };

  const handleStart = () => {
    const nowIso = new Date().toISOString();
    const fromPresets: Relative[] = RELATION_PRESETS.filter((p) => selectedKeys.includes(p.tag)).map((p) => ({
      id: createNewId(),
      name: p.label,
      relationTag: p.tag,
      circle: p.circle,
      cadenceDays: p.cadenceDays,
      notes: [],
      occasions: [],
      lastContactedAt: null,
      snoozedUntil: null,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso
    }));

    const fromCustom: Relative[] = customList.map((d) => ({
      id: createNewId(),
      name: d.label,
      relationTag: d.tag,
      circle: d.circle,
      cadenceDays: d.cadenceDays,
      phone: d.phone,
      notes: [],
      occasions: [],
      lastContactedAt: null,
      snoozedUntil: null,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso
    }));

    onComplete([...fromPresets, ...fromCustom]);
  };

  const totalCount = selectedKeys.length + customList.length;

  return (
    <main class="onboarding">
      <div class="onboarding-top">
        <img src="./icons/logo.png" alt="صلة الرحم" class="onboarding-logo" />
        <span class="field-hint">الخصوصية 100% على جهازك</span>
      </div>

      <div class="onboarding-intro">
        <h1 class="onboarding-title">عائلتك في مكان واحد هادئ</h1>
        <p class="onboarding-sub">اختر أقرب الناس إليك الآن، ويمكنك تعديل الإيقاع والملاحظات في أي وقت.</p>
      </div>

      {CIRCLES.slice(0, 3).map((circle) => {
        const presets = RELATION_PRESETS.filter((p) => p.circle === circle.id && p.tag !== 'in_law');
        return (
          <section key={circle.id} class="group-card">
            <h2 class="circle-heading">
              <span class="circle-heading-muted">
                <Users size={16} strokeWidth={1.85} style={{ color: 'var(--primary)' }} />
                <span>{circle.label}</span>
              </span>
              <span class="field-hint tabular">كل {circle.defaultCadenceDays} أيام</span>
            </h2>
            <div class="chip-grid">
              {presets.map((p) => {
                const isSelected = selectedKeys.includes(p.tag);
                return (
                  <button
                    key={p.tag}
                    type="button"
                    class={`chip ${isSelected ? 'selected' : ''}`}
                    onClick={() => togglePreset(p.tag)}
                  >
                    {isSelected ? <Check size={15} strokeWidth={2.3} /> : <Plus size={14} strokeWidth={2} />}
                    <span>{p.label}</span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}

      <section class="group-card">
        <h2 class="circle-heading">
          <span>أضف اسماً مباشرة</span>
          {feedback && (
            <span style={{ fontSize: '0.75rem', color: 'var(--primary)', fontWeight: 600 }}>{feedback}</span>
          )}
        </h2>

        <div class="quick-add-bar">
          <input
            class="quick-add-input"
            type="text"
            enterKeyHint="done"
            placeholder="اكتب اسم قريب (مثال: خالتي منى)"
            value={customName}
            onInput={(e) => setCustomName((e.target as HTMLInputElement).value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustom();
              }
            }}
          />
          <button
            type="button"
            class="quick-add-btn"
            disabled={!customName.trim()}
            onClick={handleAddCustom}
            aria-label="إضافة الاسم"
          >
            <Plus size={20} strokeWidth={2.3} />
          </button>
        </div>

        {customList.length > 0 && (
          <div class="chip-grid">
            {customList.map((d) => (
              <span key={d.key} class="chip selected" style={{ minHeight: '36px', paddingInlineEnd: '8px' }}>
                <span>{d.label}</span>
                <button
                  type="button"
                  class="chip-remove"
                  onClick={() => handleRemoveCustom(d.key)}
                  aria-label={`إزالة ${d.label}`}
                >
                  <X size={13} strokeWidth={2.5} />
                </button>
              </span>
            ))}
          </div>
        )}

        {canPickContacts && (
          <button type="button" class="btn btn-outline btn-block" onClick={() => void handlePickContacts()}>
            <Contact size={18} strokeWidth={1.85} style={{ color: 'var(--primary)' }} />
            <span>استيراد من جهات الاتصال</span>
          </button>
        )}
      </section>

      <div class="onboarding-footer">
        <button type="button" class="btn btn-primary btn-block" onClick={handleStart}>
          <span>{totalCount > 0 ? `ابدأ مع ${totalCount} من أهلك` : 'ابدأ الآن'}</span>
          <ArrowLeft size={18} strokeWidth={2.1} />
        </button>
      </div>
    </main>
  );
}
