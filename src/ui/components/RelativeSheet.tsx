import { useState } from 'preact/hooks';
import { X, Trash2, PauseCircle, Check, Contact } from 'lucide-preact';
import {
  CADENCE_OPTIONS,
  CHANNEL_LABELS,
  CIRCLES,
  RELATION_PRESETS,
  type CheckIn,
  type CircleId,
  type Relative,
  type RelationTag
} from '../../domain/types';
import { createNewId } from '../../storage/repository';
import { isContactPickerAvailable, pickContactsFromDevice } from '../../native/contactPicker';

interface RelativeSheetProps {
  existing: Relative | null;
  checkins: CheckIn[];
  onClose: () => void;
  onSave: (relative: Relative) => void;
  onDelete: (relativeId: string) => void;
}

export function RelativeSheet({ existing, checkins, onClose, onSave, onDelete }: RelativeSheetProps) {
  const [name, setName] = useState(existing?.name ?? '');
  const [relationTag, setRelationTag] = useState<RelationTag>(existing?.relationTag ?? 'aunt_m');
  const [circle, setCircle] = useState<CircleId>(existing?.circle ?? 'elders');
  const [cadenceDays, setCadenceDays] = useState(existing?.cadenceDays ?? 14);
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [pinnedNote, setPinnedNote] = useState(existing?.pinnedNote ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const canPickContacts = isContactPickerAvailable();

  const handleCircleChange = (nextCircle: CircleId) => {
    setCircle(nextCircle);
    if (!existing) {
      const c = CIRCLES.find((item) => item.id === nextCircle);
      if (c) setCadenceDays(c.defaultCadenceDays);
    }
  };

  const handleRelationChange = (tag: RelationTag) => {
    setRelationTag(tag);
    if (!existing) {
      const preset = RELATION_PRESETS.find((p) => p.tag === tag);
      if (preset) {
        setCircle(preset.circle);
        setCadenceDays(preset.cadenceDays);
        if (!name.trim()) setName(preset.label);
      }
    }
  };

  const handlePickFromPhone = async () => {
    const picked = await pickContactsFromDevice();
    const first = picked[0];
    if (!first) return;
    setName(first.name);
    if (first.phone) setPhone(first.phone);
  };

  const handleSubmit = (e: Event) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    const nowIso = new Date().toISOString();
    const updated: Relative = existing
      ? {
          ...existing,
          name: trimmedName,
          relationTag,
          circle,
          cadenceDays,
          phone: phone.trim() || undefined,
          pinnedNote: pinnedNote.trim() || undefined,
          updatedAt: nowIso
        }
      : {
          id: createNewId(),
          name: trimmedName,
          relationTag,
          circle,
          cadenceDays,
          phone: phone.trim() || undefined,
          pinnedNote: pinnedNote.trim() || undefined,
          notes: [],
          occasions: [],
          lastContactedAt: null,
          snoozedUntil: null,
          status: 'active',
          createdAt: nowIso,
          updatedAt: nowIso
        };

    onSave(updated);
    onClose();
  };

  const handleSnoozeWeek = () => {
    if (!existing) return;
    const until = new Date(Date.now() + 7 * 86_400_000).toISOString();
    onSave({ ...existing, snoozedUntil: until });
    onClose();
  };

  const relHistory = existing
    ? checkins
        .filter((c) => c.relativeId === existing.id)
        .sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt))
        .slice(0, 5)
    : [];

  return (
    <div class="sheet-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={existing ? 'تعديل قريب' : 'إضافة قريب'}>
      <form class="sheet" onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()}>
        <div class="sheet-handle" />
        <div class="sheet-header">
          <h2 class="sheet-title">{existing ? `تعديل: ${existing.name}` : 'إضافة قريب جديد'}</h2>
          <button type="button" class="icon-btn" onClick={onClose} aria-label="إغلاق">
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        {!existing && canPickContacts && (
          <button type="button" class="btn btn-outline btn-block" onClick={() => void handlePickFromPhone()}>
            <Contact size={18} strokeWidth={1.85} style={{ color: 'var(--primary)' }} />
            <span>استيراد الاسم والرقم من جهات الاتصال</span>
          </button>
        )}

        <label class="field">
          <span class="field-label">الاسم أو اللقب المحبّب</span>
          <input
            class="input"
            type="text"
            required
            placeholder="مثال: خالتي منى"
            value={name}
            onInput={(e) => setName((e.target as HTMLInputElement).value)}
          />
        </label>

        <div class="field">
          <span class="field-label">دائرة القرابة</span>
          <div class="filter-row" role="radiogroup" aria-label="دائرة القرابة">
            {CIRCLES.map((c) => (
              <button
                key={c.id}
                type="button"
                class={`chip ${circle === c.id ? 'selected' : ''}`}
                onClick={() => handleCircleChange(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div class="field">
          <span class="field-label">وتيرة التواصل</span>
          <div class="cadence-grid" role="radiogroup" aria-label="وتيرة التواصل">
            {CADENCE_OPTIONS.slice(0, 6).map((opt) => {
              const active = cadenceDays === opt.days;
              return (
                <button
                  key={opt.days}
                  type="button"
                  class={`cadence-pill ${active ? 'active' : ''}`}
                  onClick={() => setCadenceDays(opt.days)}
                >
                  {active && <Check size={14} strokeWidth={2.5} />}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {!existing && (
          <div class="field">
            <span class="field-label">صلة القرابة (لتخصيص نبرة التحية)</span>
            <div class="filter-row">
              {RELATION_PRESETS.slice(0, 10).map((p) => (
                <button
                  key={p.tag}
                  type="button"
                  class={`chip ${relationTag === p.tag ? 'chip--soft-selected' : ''}`}
                  style={{ minHeight: '36px', fontSize: '0.8rem' }}
                  onClick={() => handleRelationChange(p.tag)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <label class="field">
          <span class="field-label">رقم الهاتف (اختياري)</span>
          <input
            class="input tabular"
            type="tel"
            dir="ltr"
            style={{ textAlign: 'start' }}
            placeholder="01012345678"
            value={phone}
            onInput={(e) => setPhone((e.target as HTMLInputElement).value)}
          />
          <span class="field-hint">يُحفظ محلياً على جهازك فقط. بدونه يفتح واتساب بمنتقي الأسماء.</span>
        </label>

        <label class="field">
          <span class="field-label">ملاحظة مثبّتة (تظهر على بطاقة اليوم)</span>
          <textarea
            class="textarea"
            style={{ minHeight: '72px' }}
            placeholder="مثال: عمر عنده امتحانات الأسبوع الجاي"
            value={pinnedNote}
            onInput={(e) => setPinnedNote((e.target as HTMLTextAreaElement).value)}
          />
        </label>

        <button type="submit" class="btn btn-primary btn-block">
          {existing ? 'حفظ التعديلات' : 'إضافة إلى العائلة'}
        </button>

        {existing && (
          <>
            <button type="button" class="btn btn-outline btn-block" onClick={handleSnoozeWeek}>
              <PauseCircle size={17} strokeWidth={1.85} />
              <span>تأجيل أسبوع بهدوء</span>
            </button>

            {relHistory.length > 0 && (
              <div class="field">
                <span class="field-label">آخر تواصل مسجّل</span>
                <div class="history-list">
                  {relHistory.map((h) => (
                    <div key={h.id} class="history-item">
                      <span>{CHANNEL_LABELS[h.channel]}</span>
                      <span class="tabular">
                        {new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium' }).format(new Date(h.occurredAt))}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div class="divider" />

            {!confirmDelete ? (
              <button
                type="button"
                class="btn-ghost"
                style={{ color: 'var(--danger)', alignSelf: 'center' }}
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 size={16} strokeWidth={1.85} />
                <span>حذف هذا القريب من القائمة</span>
              </button>
            ) : (
              <button
                type="button"
                class="btn btn-danger btn-block"
                onClick={() => {
                  onDelete(existing.id);
                  onClose();
                }}
              >
                تأكيد حذف {existing.name} نهائياً
              </button>
            )}
          </>
        )}
      </form>
    </div>
  );
}
