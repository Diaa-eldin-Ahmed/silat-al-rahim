import { useState } from 'preact/hooks';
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
  const [completingId, setCompletingId] = useState<string | null>(null);

  const handleAnimatedDone = (relative: Relative) => {
    if (completingId) return;
    setCompletingId(relative.id);
    window.setTimeout(() => {
      onQuickDone(relative);
      setCompletingId(null);
    }, 240);
  };

  const spotlight = queue.items[0] ?? null;
  const rest = queue.items.slice(1);

  return (
    <div class="page-content view-enter">
      {hijri.seasonLabel && (
        <div class="soft-banner motion-stagger" style={{ '--stagger': 0 } as Record<string, number>}>
          <span>{hijri.seasonLabel}</span>
          <Sparkles size={16} strokeWidth={1.85} />
        </div>
      )}

      {queue.isQuietWeek && (
        <div class="soft-banner soft-banner--amber motion-stagger" style={{ '--stagger': 0 } as Record<string, number>}>
          <span>وضع «أسبوع مزدحم» مفعّل — نعرض الوالدين فقط</span>
          <Moon size={16} strokeWidth={1.85} />
        </div>
      )}

      {pendingReturn && (
        <div class="return-banner motion-stagger" role="status" style={{ '--stagger': 0 } as Record<string, number>}>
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
        <div class="peace-state motion-stagger" style={{ '--stagger': 1 } as Record<string, number>}>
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
      ) : !spotlight ? (
        <div class="peace-state motion-stagger" style={{ '--stagger': 1 } as Record<string, number>}>
          <span class="peace-icon peace-icon--pulse">
            <Check size={26} strokeWidth={2.3} />
          </span>
          <h2 class="peace-title">اطمأننت على قائمة اليوم</h2>
          <p class="peace-body">تقبل الله وصلك، وبارك في وقتك وعائلتك. خذ راحتك حتى الموعد القادم.</p>
        </div>
      ) : (
        <>
          {/* Option B: Compact Spotlight Card */}
          {(() => {
            const { relative, warmth } = spotlight;
            const av = getArabicAvatar(relative.name);
            const isDone = completingId === relative.id;
            const subText = warmth.elapsedDays === null ? CIRCLE_MAP[relative.circle].label : formatRelativeTimeAr(warmth.elapsedDays);
            return (
              <article
                key={relative.id}
                class={`spotlight-card motion-stagger ${isDone ? 'is-completing' : ''}`}
                style={{ '--stagger': 1 } as Record<string, number>}
              >
                <div class="spotlight-top-row">
                  <span class="spotlight-badge">
                    <span class="spotlight-pulse" aria-hidden="true" />
                    <span>بطاقة اليوم</span>
                  </span>
                  <span class="warmth-pill" data-tier={warmth.tier}>
                    {warmth.label}
                  </span>
                </div>

                <div class="spotlight-main">
                  <div class="avatar" style={{ backgroundColor: av.bg, color: av.fg }}>
                    {av.letter}
                  </div>
                  <div class="spotlight-identity">
                    <h2 class="spotlight-name">{relative.name}</h2>
                    <span class="spotlight-meta tabular">{subText}</span>
                    <div class="warmth-track warmth-track--slim" aria-hidden="true">
                      {[1, 2, 3, 4].map((seg) => (
                        <span
                          key={seg}
                          class={`warmth-seg ${seg <= warmth.segmentsFilled ? 'active' : ''}`}
                          data-tier={warmth.tier}
                          style={{ '--seg-idx': seg } as Record<string, number>}
                        />
                      ))}
                    </div>
                  </div>
                  <div class="spotlight-actions">
                    <button
                      type="button"
                      class="btn-pill-sm"
                      onClick={() => onOpenContact(relative)}
                    >
                      <MessageCircle size={15} strokeWidth={2.1} />
                      <span>تواصل</span>
                    </button>
                    <button
                      type="button"
                      class={`circle-check-btn ${isDone ? 'checked' : ''}`}
                      onClick={() => handleAnimatedDone(relative)}
                      aria-label={`تم التواصل مع ${relative.name}`}
                    >
                      <Check size={17} strokeWidth={2.4} />
                    </button>
                  </div>
                </div>

                {relative.pinnedNote && (
                  <div class="whisper whisper--compact">
                    <Lightbulb size={14} strokeWidth={1.9} />
                    <span>{relative.pinnedNote}</span>
                  </div>
                )}
              </article>
            );
          })()}

          {/* Option B: Single Grouped List Card for Remaining Relatives */}
          {rest.length > 0 && (
            <div class="grouped-today-card motion-stagger" style={{ '--stagger': 2 } as Record<string, number>}>
              {rest.map(({ relative, warmth }, idx) => {
                const av = getArabicAvatar(relative.name);
                const isDone = completingId === relative.id;
                const badgeLabel = warmth.tier === 'first' ? 'أول اطمئنان' : warmth.label;
                return (
                  <div
                    key={relative.id}
                    class={`today-row ${isDone ? 'is-completing' : ''}`}
                    style={{ '--stagger': idx + 2 } as Record<string, number>}
                  >
                    <div class="avatar avatar--sm" style={{ backgroundColor: av.bg, color: av.fg }}>
                      {av.letter}
                    </div>
                    <div class="today-row-main">
                      <span class="today-row-name">{relative.name}</span>
                      <div class="today-row-meta">
                        <span class="warmth-pill warmth-pill--xs" data-tier={warmth.tier}>
                          {badgeLabel}
                        </span>
                        {warmth.elapsedDays !== null && (
                          <span class="today-row-time tabular">{formatRelativeTimeAr(warmth.elapsedDays)}</span>
                        )}
                      </div>
                    </div>
                    <div class="today-row-actions">
                      <button
                        type="button"
                        class="circle-contact-btn"
                        onClick={() => onOpenContact(relative)}
                        aria-label={`تواصل مع ${relative.name}`}
                      >
                        <MessageCircle size={17} strokeWidth={2} />
                      </button>
                      <button
                        type="button"
                        class={`circle-check-btn ${isDone ? 'checked' : ''}`}
                        onClick={() => handleAnimatedDone(relative)}
                        aria-label={`تم التواصل مع ${relative.name}`}
                      >
                        <Check size={17} strokeWidth={2.4} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {queue.waitingCount > 0 && (
            <div class="waiting-note motion-stagger" style={{ '--stagger': 3 } as Record<string, number>}>
              <p class="tabular">وعندك {queue.waitingCount} آخرون في الأيام القادمة</p>
              <button type="button" class="btn-ghost" onClick={onShowMore} style={{ minHeight: '34px', paddingBlock: 0 }}>
                اعرض شخصاً إضافياً
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
