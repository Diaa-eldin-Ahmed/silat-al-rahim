import { useState } from 'preact/hooks';
import { Check, UserPlus, Users } from 'lucide-preact';
import { CIRCLES, RELATION_PRESETS, type CircleId, type Relative, type RelationTag } from '../../domain/types';
import { createNewId } from '../../storage/repository';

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

const CONTACT_PICKER_SUPPORTED =
  typeof navigator !== 'undefined' &&
  'contacts' in navigator &&
  typeof (navigator as unknown as { contacts?: { select?: unknown } }).contacts?.select === 'function';

export function OnboardingView({ onComplete }: OnboardingViewProps) {
  const [selectedKeys, setSelectedKeys] = useState<string[]>(['mother', 'father']);
  const [imported, setImported] = useState<DraftItem[]>([]);
  const [customName, setCustomName] = useState('');

  const togglePreset = (tag: RelationTag) => {
    setSelectedKeys((prev) =>
      prev.includes(tag) ? prev.filter((k) => k !== tag) : [...prev, tag]
    );
  };

  const handleAddCustom = () => {
    const trimmed = customName.trim();
    if (!trimmed) return;
    setImported((prev) => [
      ...prev,
      {
        key: createNewId(),
        tag: 'other',
        label: trimmed,
        circle: 'extended',
        cadenceDays: 30
      }
    ]);
    setCustomName('');
  };

  const handlePickContacts = async () => {
    try {
      const contactsApi = (navigator as unknown as {
        contacts: { select: (props: string[], opts: { multiple: boolean }) => Promise<Array<{ name?: string[]; tel?: string[] }>> };
      }).contacts;
      const picked = await contactsApi.select(['name', 'tel'], { multiple: true });
      const mapped: DraftItem[] = picked
        .filter((c) => c.name && c.name[0])
        .map((c) => ({
          key: createNewId(),
          tag: 'other',
          label: c.name![0]!,
          circle: 'elders',
          cadenceDays: 14,
          phone: c.tel?.[0]
        }));
      if (mapped.length > 0) {
        setImported((prev) => [...prev, ...mapped]);
      }
    } catch {
      // User canceled picker
    }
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

    const fromImported: Relative[] = imported.map((d) => ({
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

    onComplete([...fromPresets, ...fromImported]);
  };

  const totalCount = selectedKeys.length + imported.length;

  return (
    <main class="onboarding">
      <div class="onboarding-intro">
        <h1 class="onboarding-title">أهلاً بك في مُنظّم صلة الرحم</h1>
        <p class="onboarding-sub">
          اختر أقاربك الأقرب الآن — كل شيء يُحفظ على جهازك فقط، وتقدر تعدّل الأسماء والإيقاع لاحقاً بسهولة.
        </p>
      </div>

      {CIRCLES.slice(0, 3).map((circle) => {
        const presets = RELATION_PRESETS.filter((p) => p.circle === circle.id && p.tag !== 'in_law');
        return (
          <section key={circle.id} class="circle-section">
            <h2 class="circle-heading">
              <span>{circle.label}</span>
              <span class="field-hint">كل {circle.defaultCadenceDays} أيام</span>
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
                    {isSelected && <Check size={15} strokeWidth={2.25} />}
                    <span>{p.label}</span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}

      <section class="circle-section">
        <h2 class="circle-heading">
          <span>أضف اسماً مباشرة (اختياري)</span>
        </h2>
        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            class="input"
            type="text"
            placeholder="مثال: خالتي منى"
            value={customName}
            onInput={(e) => setCustomName((e.target as HTMLInputElement).value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustom();
              }
            }}
          />
          <button type="button" class="btn btn-secondary" onClick={handleAddCustom} aria-label="إضافة">
            <UserPlus size={18} strokeWidth={1.75} />
          </button>
        </div>

        {imported.length > 0 && (
          <div class="chip-grid">
            {imported.map((d) => (
              <span key={d.key} class="chip selected" style={{ minHeight: '36px', fontSize: '0.8rem' }}>
                {d.label}
              </span>
            ))}
          </div>
        )}

        {CONTACT_PICKER_SUPPORTED && (
          <button type="button" class="btn btn-secondary btn-block" onClick={handlePickContacts}>
            <Users size={18} strokeWidth={1.75} />
            <span>اختيار سريع من جهات الاتصال</span>
          </button>
        )}
      </section>

      <div class="onboarding-footer">
        <button type="button" class="btn btn-primary btn-block" onClick={handleStart}>
          {totalCount > 0 ? `ابدأ مع ${totalCount} من أهلك` : 'تخطّ والبدء الآن'}
        </button>
      </div>
    </main>
  );
}
