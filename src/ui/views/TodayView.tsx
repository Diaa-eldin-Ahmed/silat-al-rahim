import { Check, MessageCircle, Lightbulb, Sparkles, Plus, Moon } from 'lucide-preact';
import { CIRCLE_MAP, type Channel, type Relative } from '../../domain/types';
import { formatRelativeTimeAr, type TodayQueueResult } from '../../domain/queue';
import type { HijriDateInfo } from '../../domain/hijri';
import { getArabicAvatar } from '../utils/avatar';

interface TodayViewProps {
  queue: TodayQueueResult;
  hijri: HijriDateInfo;
  pendingReturn: { relative: Relative; channel: Channel } | null;
  onDismissReturn: () => void;
  onConfirmReturn: (relativeId: string, channel: Channel) => void;
  onOpenContact: (relative: Relative) => void;
  onQuickDone: (relative: Relative) => void;
  onShowMore: () => void;
  onAddRelative: () => void;
}

export function TodayView({
  queue,
  hijri,
  pendingReturn,
  onDismissReturn,
  onConfirmReturn,
  onOpenContact,
  onQuickDone,
  onShowMore,
  onAddRelative
}: TodayViewProps) {
  return (
    <div class="page-content">
      {hijri.seasonLabel && (
        <div class="soft-banner">
          <span>{hijri.seasonLabel}</span>
          <Sparkles size={16} strokeWidth={1.85} />
        </div>
      )}

      {queue.isQuietWeek && (
        <div class="soft-banner soft-banner--amber">
          <span>وضع «أسبوع مزدحم» مفعّل — نعرض الوالدين فقط</span>
          <Moon size={16} strokeWidth={1.85} />
        </div>
      )}

      {pendingReturn && (
        <div class="return-banner" role="status">
          <p style={{ fontSize: '0.92rem', fontWeight: 700 }}>
            هل تم التواصل مع {pendingReturn.relative.name}؟
          </p>
          <div class="return-banner-actions">
            <button
              type="button"
              class="btn btn-primary"
              style={{ minHeight: '42px', fontSize: '0.875rem' }}
              onClick={() => onConfirmReturn(pendingReturn.relative.id, pendingReturn.channel)}
            >
              <Check size={16} strokeWidth={2.2} />
              <span>نعم، سجّلها</span>
            </button>
            <button
              type="button"
              class="btn btn-outline"
              style={{ minHeight: '42px', fontSize: '0.875rem' }}
              onClick={onDismissReturn}
            >
              لاحقاً
            </button>
          </div>
        </div>
      )}

      {queue.totalActiveCount === 0 ? (
        <div class="peace-state">
          <span class="peace-icon">
            <Plus size={26} strokeWidth={1.9} />
          </span>
          <h2 class="peace-title">دفترك جاهز لأول اسم</h2>
          <p class="peace-body">أضف والديك أو شخصاً تحب الاطمئنان عليه لتظهر لك قائمة هادئة كل أسبوع.</p>
          <button type="button" class="btn btn-primary" onClick={onAddRelative}>
            <Plus size={18} strokeWidth={2} />
            <span>إضافة قريب</span>
          </button>
        </div>
      ) : queue.items.length === 0 ? (
        <div class="peace-state">
          <span class="peace-icon">
            <Check size={26} strokeWidth={2.2} />
          </span>
          <h2 class="peace-title">اطمأننت على قائمة اليوم</h2>
          <p class="peace-body">تقبل الله وصلك، وبارك في وقتك وعائلتك. خذ راحتك حتى الموعد القادم.</p>
        </div>
      ) : (
        <>
          {queue.items.map(({ relative, warmth }) => {
            const av = getArabicAvatar(relative.name);
            return (
              <article key={relative.id} class="suggestion-card">
                <div class="card-header-row">
                  <div class="avatar" style={{ backgroundColor: av.bg, color: av.fg }}>
                    {av.letter}
                  </div>
                  <div class="card-identity">
                    <h2 class="card-name">{relative.name}</h2>
                    <p class="card-meta tabular">
                      {CIRCLE_MAP[relative.circle].label} • {formatRelativeTimeAr(warmth.elapsedDays)}
                    </p>
                  </div>
                </div>

                <div class="warmth-row" aria-label={`حالة التواصل: ${warmth.label}`}>
                  <span class="warmth-pill" data-tier={warmth.tier}>
                    {warmth.label}
                  </span>
                  <div class="warmth-track" aria-hidden="true">
                    {[1, 2, 3, 4].map((seg) => (
                      <span
                        key={seg}
                        class={`warmth-seg ${seg <= warmth.segmentsFilled ? 'active' : ''}`}
                        data-tier={warmth.tier}
                      />
                    ))}
                  </div>
                </div>

                {relative.pinnedNote && (
                  <div class="whisper">
                    <Lightbulb size={16} strokeWidth={1.85} />
                    <span>{relative.pinnedNote}</span>
                  </div>
                )}

                <div class="card-actions">
                  <button type="button" class="btn btn-primary" onClick={() => onOpenContact(relative)}>
                    <MessageCircle size={18} strokeWidth={1.9} />
                    <span>تواصل</span>
                  </button>
                  <button type="button" class="btn btn-outline" onClick={() => onQuickDone(relative)}>
                    <Check size={18} strokeWidth={2} />
                    <span>تم</span>
                  </button>
                </div>
              </article>
            );
          })}

          {queue.waitingCount > 0 && (
            <div class="waiting-note">
              <p class="tabular">وعندك {queue.waitingCount} آخرون ينتظرون دورهم في الأيام القادمة</p>
              <button type="button" class="btn-ghost" onClick={onShowMore} style={{ marginBlockStart: '2px' }}>
                اعرض شخصاً إضافياً
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
