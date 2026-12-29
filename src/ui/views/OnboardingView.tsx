import { useState } from 'preact/hooks';
import { Check, Plus, X, Users, ArrowLeft, Contact, Phone, ChevronDown } from 'lucide-preact';
import {
  CADENCE_OPTIONS,
  CIRCLES,
  RELATION_PRESETS,
  type CircleId,
  type Relative,
  type RelationTag
} from '../../domain/types';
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

function cadenceLabel(days: number): string {
  return CADENCE_OPTIONS.find((o) => o.days === days)?.label ?? `كل ${days} أيام`;
}

export function OnboardingView({ onComplete }: OnboardingViewProps) {
  const [selectedKeys, setSelectedKeys] = useState<string[]>(['mother', 'father']);
  const [circleCadence, setCircleCadence] = useState<Record<CircleId, number>>({
    parents: 3,
    immediate: 7,
    elders: 14,
    extended: 30
  });
  const [openCadenceCircle, setOpenCadenceCircle] = useState<CircleId | null>(null);
  const [presetPhones, setPresetPhones] = useState<Record<string, string>>({});
  const [customList, setCustomList] = useState<DraftItem[]>([]);
  const [customName, setCustomName] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const canPickContacts = isContactPickerAvailable();

  const togglePreset = (tag: RelationTag) => {
    setSelectedKeys((prev) =>
      prev.includes(tag) ? prev.filter((k) => k !== tag) : [...prev, tag]
    );
  };

  const handleSetCircleCadence = (circleId: CircleId, days: number) => {
    setCircleCadence((prev) => ({ ...prev, [circleId]: days }));
    setOpenCadenceCircle(null);
  };

  const handlePickPhoneForPreset = async (tag: RelationTag) => {
    const picked = await pickContactsFromDevice();
    const first = picked[0];
    if (first?.phone) {
      setPresetPhones((prev) => ({ ...prev, [tag]: first.phone! }));
    }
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
        cadenceDays: circleCadence.elders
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
      cadenceDays: circleCadence.elders,
      phone: c.phone
    }));
    setCustomList((prev) => [...prev, ...mapped]);
    setFeedback(`تم استيراد ${mapped.length === 1 ? `«${mapped[0]!.label}»` : `${mapped.length} أسماء`}`);
    setTimeout(() => setFeedback(null), 2600);
  };

  const handleStart = () => {
    const nowIso = new Date().toISOString();
    const fromPresets: Relative[] = RELATION_PRESETS.filter((p) => selectedKeys.includes(p.tag)).map((p) => ({
      id: createNewId(),
      name: p.label,
      relationTag: p.tag,
      circle: p.circle,
      cadenceDays: circleCadence[p.circle],
      phone: presetPhones[p.tag]?.trim() || undefined,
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
  const selectedParents = (['mother', 'father'] as const).filter((tag) => selectedKeys.includes(tag));

  return (
    <main class="onboarding">
      <div class="onboarding-header">
        <img src="./icons/logo.png" alt="ود" class="onboarding-logo" />
        <div class="onboarding-intro">
          <h1 class="onboarding-title">ود — أهلك في مكان واحد</h1>
          <p class="onboarding-sub">حدّد من تود التواصل معهم وجدول تذكيراتك بسهولة</p>
        </div>
      </div>

      {CIRCLES.slice(0, 3).map((circle) => {
        const presets = RELATION_PRESETS.filter((p) => p.circle === circle.id && p.tag !== 'in_law');
        const isEditingCadence = openCadenceCircle === circle.id;

        return (
          <section key={circle.id} class="group-card">
            <h2 class="circle-heading">
              <span class="circle-heading-muted">
                <Users size={15} strokeWidth={1.9} style={{ color: 'var(--primary)' }} />
                <span>{circle.label}</span>
              </span>
              <button
                type="button"
                class="cadence-toggle-pill tabular"
                onClick={() => setOpenCadenceCircle(isEditingCadence ? null : circle.id)}
                aria-expanded={isEditingCadence}
              >
                <span>{cadenceLabel(circleCadence[circle.id])}</span>
                <ChevronDown size={13} strokeWidth={2.2} style={{ color: 'var(--accent-gold)' }} />
              </button>
            </h2>

            {isEditingCadence && (
              <div class="cadence-inline-row" role="radiogroup" aria-label={`مدة التواصل لدائرة ${circle.label}`}>
                {CADENCE_OPTIONS.slice(0, 6).map((opt) => (
                  <button
                    key={opt.days}
                    type="button"
                    class={`cadence-inline-chip ${circleCadence[circle.id] === opt.days ? 'active' : ''}`}
                    onClick={() => handleSetCircleCadence(circle.id, opt.days)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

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
                    {isSelected ? <Check size={14} strokeWidth={2.4} /> : <Plus size={13} strokeWidth={2.1} />}
                    <span>{p.label}</span>
                  </button>
                );
              })}
            </div>

            {circle.id === 'parents' && selectedParents.length > 0 && (
              <div class="parent-phones">
                {selectedParents.map((tag) => {
                  const label = tag === 'mother' ? 'أمي' : 'أبي';
                  return (
                    <div key={tag} class="parent-phone-row">
                      <span class="parent-phone-label">
                        <Phone size={13} strokeWidth={2} />
                        <span>{label}</span>
                      </span>
                      <div class="parent-phone-input-wrap">
                        <input
                          class="parent-phone-input tabular"
                          type="tel"
                          dir="ltr"
                          style={{ textAlign: 'start' }}
                          placeholder="أضف الرقم (اختياري)..."
                          value={presetPhones[tag] ?? ''}
                          onInput={(e) =>
                            setPresetPhones((prev) => ({
                              ...prev,
                              [tag]: (e.target as HTMLInputElement).value
                            }))
                          }
                        />
                        {canPickContacts && (
                          <button
                            type="button"
                            class="parent-phone-pick"
                            onClick={() => void handlePickPhoneForPreset(tag)}
                            aria-label={`اختر رقم ${label} من جهات الاتصال`}
                          >
                            <Contact size={15} strokeWidth={1.9} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}

      <section class="group-card">
        <h2 class="circle-heading">
          <span>أضف اسماً مباشرة</span>
          {feedback && (
            <span style={{ fontSize: '0.73rem', color: 'var(--primary)', fontWeight: 600 }}>{feedback}</span>
          )}
        </h2>

        <div class="quick-add-bar">
          <input
            class="quick-add-input"
            type="text"
            enterKeyHint="done"
            placeholder="اكتب اسم قريب..."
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
            <Plus size={18} strokeWidth={2.4} />
          </button>
        </div>

        {customList.length > 0 && (
          <div class="chip-grid">
            {customList.map((d) => (
              <span key={d.key} class="chip selected" style={{ minHeight: '32px', paddingInlineEnd: '7px' }}>
                <span>{d.label}</span>
                <button
                  type="button"
                  class="chip-remove"
                  onClick={() => handleRemoveCustom(d.key)}
                  aria-label={`إزالة ${d.label}`}
                >
                  <X size={12} strokeWidth={2.5} />
                </button>
              </span>
            ))}
          </div>
        )}

        {canPickContacts && (
          <button
            type="button"
            class="cadence-toggle-pill"
            style={{ minHeight: '38px', justifyContent: 'center', fontSize: '0.82rem', alignSelf: 'stretch' }}
            onClick={() => void handlePickContacts()}
          >
            <Contact size={16} strokeWidth={1.9} />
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
