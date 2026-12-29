import { useState } from 'preact/hooks';
import { X, Trash2, PauseCircle } from 'lucide-preact';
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

  const handleRelationChange = (tag: RelationTag) => {
    setRelationTag(tag);
    if (!existing) {
      const preset = RELATION_PRESETS.find((p) => p.tag === tag);
      if (preset) {
        setCircle(preset.circle);
        setCadenceDays(preset.cadenceDays);
      }
    }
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
          <h2 class="sheet-title">{existing ? existing.name : 'إضافة قريب'}</h2>
          <button type="button" class="icon-btn" onClick={onClose} aria-label="إغلاق">
            <X size={20} strokeWidth={1.75} />
          </button>
        </div>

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

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <label class="field">
            <span class="field-label">صلة القرابة</span>
            <select
              class="select"
              value={relationTag}
              onChange={(e) => handleRelationChange((e.target as HTMLSelectElement).value as RelationTag)}
            >
              {RELATION_PRESETS.map((p) => (
                <option key={p.tag} value={p.tag}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>

          <label class="field">
            <span class="field-label">الدائرة</span>
            <select
              class="select"
              value={circle}
              onChange={(e) => setCircle((e.target as HTMLSelectElement).value as CircleId)}
            >
              {CIRCLES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label class="field">
          <span class="field-label">إيقاع الاطمئنان الهادئ</span>
          <select
            class="select"
            value={cadenceDays}
            onChange={(e) => setCadenceDays(Number((e.target as HTMLSelectElement).value))}
          >
            {CADENCE_OPTIONS.map((opt) => (
              <option key={opt.days} value={opt.days}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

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
          <span class="field-hint">يُحفظ محلياً على جهازك فقط. بدونه يمكنك استخدام واتساب بمنتقي الأسماء.</span>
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
            <button type="button" class="btn btn-secondary btn-block" onClick={handleSnoozeWeek}>
              <PauseCircle size={17} strokeWidth={1.75} />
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
                <Trash2 size={16} strokeWidth={1.75} />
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
