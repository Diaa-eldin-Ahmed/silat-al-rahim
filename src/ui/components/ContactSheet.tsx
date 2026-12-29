import { useState } from 'preact/hooks';
import { Phone, MessageCircle, Copy, Check, Share2, X, StickyNote, Clock } from 'lucide-preact';
import { getGreetingsForRelative } from '../../domain/greetings';
import { buildTelUrl, buildWhatsAppUrl } from '../../domain/links';
import { formatRelativeTimeAr, daysBetween } from '../../domain/queue';
import type { Channel, Relative } from '../../domain/types';

interface ContactSheetProps {
  relative: Relative;
  defaultCountryCode: string;
  onClose: () => void;
  onLaunchExternal: (relativeId: string, channel: Channel) => void;
  onQuickLog: (relativeId: string, channel: Channel, occurredAt?: string) => void;
  onEditPhone: (relative: Relative) => void;
}

export function ContactSheet({
  relative,
  defaultCountryCode,
  onClose,
  onLaunchExternal,
  onQuickLog,
  onEditPhone
}: ContactSheetProps) {
  const templates = getGreetingsForRelative(relative);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [message, setMessage] = useState(templates[0]?.text ?? '');
  const [copied, setCopied] = useState(false);

  const telUrl = relative.phone ? buildTelUrl(relative.phone, defaultCountryCode) : null;
  const waUrl = buildWhatsAppUrl(relative.phone, message, defaultCountryCode);
  const lastText = relative.lastContactedAt
    ? formatRelativeTimeAr(daysBetween(relative.lastContactedAt, new Date()))
    : 'لم يُسجّل تواصل بعد';

  const handleSelectTemplate = (idx: number) => {
    setSelectedIdx(idx);
    setMessage(templates[idx]?.text ?? '');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored on restricted WebView
    }
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ text: message });
        onLaunchExternal(relative.id, 'whatsapp');
      } catch {
        // User canceled share
      }
    }
  };

  return (
    <div class="sheet-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={`تواصل مع ${relative.name}`}>
      <div class="sheet" onClick={(e) => e.stopPropagation()}>
        <div class="sheet-handle" />
        <div class="sheet-header">
          <div>
            <h2 class="sheet-title">تواصل مع {relative.name}</h2>
            <p class="field-hint">آخر تواصل: {lastText}</p>
          </div>
          <button type="button" class="icon-btn" onClick={onClose} aria-label="إغلاق">
            <X size={20} strokeWidth={1.75} />
          </button>
        </div>

        {relative.pinnedNote && (
          <div class="whisper">
            <StickyNote size={16} strokeWidth={1.75} />
            <span>{relative.pinnedNote}</span>
          </div>
        )}

        <div class="field">
          <span class="field-label">اختر رسالة دافئة (قابلة للتعديل)</span>
          <div class="chip-grid">
            {templates.map((tpl, idx) => (
              <button
                key={tpl.id}
                type="button"
                class={`chip ${selectedIdx === idx ? 'selected' : ''}`}
                style={{ minHeight: '36px', fontSize: '0.8rem', paddingInline: '12px' }}
                onClick={() => handleSelectTemplate(idx)}
              >
                {tpl.title}
              </button>
            ))}
          </div>
          <textarea
            class="textarea"
            value={message}
            onInput={(e) => setMessage((e.target as HTMLTextAreaElement).value)}
            aria-label="نص الرسالة"
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: telUrl ? '1fr 1fr' : '1fr', gap: '10px' }}>
          {telUrl && (
            <a
              href={telUrl}
              class="btn btn-primary"
              onClick={() => onLaunchExternal(relative.id, 'call')}
            >
              <Phone size={18} strokeWidth={1.75} />
              <span>اتصال</span>
            </a>
          )}
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            class={`btn ${telUrl ? 'btn-secondary' : 'btn-primary'}`}
            onClick={() => onLaunchExternal(relative.id, 'whatsapp')}
          >
            <MessageCircle size={18} strokeWidth={1.75} />
            <span>{relative.phone ? 'واتساب' : 'فتح واتساب بالرسالة'}</span>
          </a>
        </div>

        {!relative.phone && (
          <button
            type="button"
            class="btn-ghost"
            style={{ alignSelf: 'center', fontSize: '0.8rem' }}
            onClick={() => onEditPhone(relative)}
          >
            أضف رقمه للوصول المباشر لاحقاً (اختياري)
          </button>
        )}

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" class="btn btn-secondary" style={{ flex: 1 }} onClick={handleCopy}>
            {copied ? <Check size={17} strokeWidth={1.75} /> : <Copy size={17} strokeWidth={1.75} />}
            <span>{copied ? 'تم النسخ' : 'نسخ الرسالة'}</span>
          </button>
          {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
            <button type="button" class="btn btn-secondary" style={{ flex: 1 }} onClick={handleShare}>
              <Share2 size={17} strokeWidth={1.75} />
              <span>مشاركة</span>
            </button>
          )}
        </div>

        <div class="divider" />

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            class="btn btn-secondary"
            style={{ flex: 1, fontSize: '0.875rem' }}
            onClick={() => {
              onQuickLog(relative.id, 'call');
              onClose();
            }}
          >
            <Check size={16} strokeWidth={1.75} />
            <span>سجّل تواصل اليوم</span>
          </button>
          <button
            type="button"
            class="btn btn-secondary"
            style={{ flex: 1, fontSize: '0.875rem' }}
            onClick={() => {
              const yesterday = new Date(Date.now() - 86_400_000).toISOString();
              onQuickLog(relative.id, 'call', yesterday);
              onClose();
            }}
          >
            <Clock size={16} strokeWidth={1.75} />
            <span>تواصلت أمس</span>
          </button>
        </div>
      </div>
    </div>
  );
}
