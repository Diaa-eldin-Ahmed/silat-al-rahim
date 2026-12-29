import { useState } from 'preact/hooks';
import { X, Plus, Pencil, Trash2, RotateCcw, Check } from 'lucide-preact';
import { DEFAULT_MESSAGE_TEMPLATES, type MessageTemplate } from '../../domain/types';
import { createNewId } from '../../storage/repository';

interface TemplatesSheetProps {
  templates: MessageTemplate[];
  onClose: () => void;
  onSave: (next: MessageTemplate[]) => void;
}

export function TemplatesSheet({ templates, onClose, onSave }: TemplatesSheetProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftText, setDraftText] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const startAdd = () => {
    setIsAdding(true);
    setEditingId(null);
    setDraftTitle('');
    setDraftText('السلام عليكم يا {الاسم}، ');
  };

  const startEdit = (tpl: MessageTemplate) => {
    setIsAdding(false);
    setEditingId(tpl.id);
    setDraftTitle(tpl.title);
    setDraftText(tpl.text);
  };

  const cancelDraft = () => {
    setIsAdding(false);
    setEditingId(null);
    setDraftTitle('');
    setDraftText('');
  };

  const commitDraft = (e: Event) => {
    e.preventDefault();
    const title = draftTitle.trim();
    const text = draftText.trim();
    if (!title || !text) return;

    if (isAdding) {
      onSave([...templates, { id: createNewId(), title, text }]);
    } else if (editingId) {
      onSave(templates.map((t) => (t.id === editingId ? { ...t, title, text } : t)));
    }
    cancelDraft();
  };

  const handleDelete = (id: string) => {
    onSave(templates.filter((t) => t.id !== id));
    if (editingId === id) cancelDraft();
  };

  const handleReset = () => {
    onSave(DEFAULT_MESSAGE_TEMPLATES.map((t) => ({ ...t })));
    cancelDraft();
  };

  return (
    <div class="sheet-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="إدارة رسائل التواصل">
      <div class="sheet" onClick={(e) => e.stopPropagation()}>
        <div class="sheet-handle" />
        <div class="sheet-header">
          <div>
            <h2 class="sheet-title">رسائل التواصل</h2>
            <p class="field-hint">استخدم <strong dir="ltr">{'{الاسم}'}</strong> ليظهر اسم القريب تلقائياً</p>
          </div>
          <button type="button" class="icon-btn" onClick={onClose} aria-label="إغلاق">
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        {(isAdding || editingId) ? (
          <form onSubmit={commitDraft} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <label class="field">
              <span class="field-label">عنوان الرسالة (مثال: تواصل واطمئنان، صلة رحم، اطمئنان على مريض)</span>
              <input
                class="input"
                type="text"
                required
                placeholder="عنوان القالب..."
                value={draftTitle}
                onInput={(e) => setDraftTitle((e.target as HTMLInputElement).value)}
                autoFocus
              />
            </label>

            <label class="field">
              <span class="field-label">نص الرسالة</span>
              <textarea
                class="textarea"
                required
                placeholder="السلام عليكم يا {الاسم}..."
                value={draftText}
                onInput={(e) => setDraftText((e.target as HTMLTextAreaElement).value)}
              />
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button type="submit" class="btn btn-primary" style={{ minHeight: '44px' }}>
                <Check size={16} strokeWidth={2.2} />
                <span>{isAdding ? 'إضافة الرسالة' : 'حفظ التعديل'}</span>
              </button>
              <button type="button" class="btn btn-outline" style={{ minHeight: '44px' }} onClick={cancelDraft}>
                إلغاء
              </button>
            </div>
          </form>
        ) : (
          <>
            <button type="button" class="btn btn-primary btn-block" onClick={startAdd}>
              <Plus size={18} strokeWidth={2.1} />
              <span>إضافة رسالة جديدة</span>
            </button>

            <div class="family-list" style={{ maxHeight: '46dvh', overflowY: 'auto' }}>
              {templates.map((tpl) => (
                <div
                  key={tpl.id}
                  style={{
                    padding: '12px 14px',
                    borderBlockEnd: '1px solid var(--border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <span style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--ink)' }}>{tpl.title}</span>
                    <div style={{ display: 'inline-flex', gap: '4px' }}>
                      <button
                        type="button"
                        class="icon-btn"
                        style={{ width: '34px', height: '34px' }}
                        onClick={() => startEdit(tpl)}
                        aria-label={`تعديل ${tpl.title}`}
                      >
                        <Pencil size={15} strokeWidth={1.9} />
                      </button>
                      <button
                        type="button"
                        class="icon-btn"
                        style={{ width: '34px', height: '34px', color: 'var(--danger)' }}
                        onClick={() => handleDelete(tpl.id)}
                        aria-label={`حذف ${tpl.title}`}
                      >
                        <Trash2 size={15} strokeWidth={1.9} />
                      </button>
                    </div>
                  </div>
                  <p style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', lineHeight: 1.5 }}>{tpl.text}</p>
                </div>
              ))}
            </div>

            <button type="button" class="btn-ghost" onClick={handleReset} style={{ alignSelf: 'center' }}>
              <RotateCcw size={15} strokeWidth={1.9} />
              <span>استعادة الرسائل الافتراضية</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
