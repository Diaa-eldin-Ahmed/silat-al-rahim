import { useState } from 'preact/hooks';
import { Search, ChevronLeft } from 'lucide-preact';
import { CIRCLES, type CircleId, type Relative } from '../../domain/types';
import { computeWarmth, formatRelativeTimeAr } from '../../domain/queue';
import { getArabicAvatar } from '../utils/avatar';

interface FamilyViewProps {
  relatives: Relative[];
  onSelect: (relative: Relative) => void;
}

export function FamilyView({ relatives, onSelect }: FamilyViewProps) {
  const [query, setQuery] = useState('');
  const [activeCircle, setActiveCircle] = useState<CircleId | 'all'>('all');
  const normalized = query.trim().toLowerCase();
  const now = new Date();

  const filtered = relatives.filter((r) => {
    if (r.status === 'deceased') return false;
    if (activeCircle !== 'all' && r.circle !== activeCircle) return false;
    if (!normalized) return true;
    return (
      r.name.toLowerCase().includes(normalized) ||
      (r.pinnedNote && r.pinnedNote.toLowerCase().includes(normalized))
    );
  });

  const visibleCircles = activeCircle === 'all' ? CIRCLES : CIRCLES.filter((c) => c.id === activeCircle);

  return (
    <div class="page-content">
      <div class="search-bar">
        <Search size={18} strokeWidth={1.85} />
        <input
          class="input search-input"
          type="search"
          placeholder="ابحث بالاسم أو ملاحظة..."
          value={query}
          onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
          aria-label="بحث في العائلة"
        />
      </div>

      <div class="filter-row" role="tablist" aria-label="تصفية حسب الدائرة">
        <button
          type="button"
          class={`chip ${activeCircle === 'all' ? 'selected' : ''}`}
          onClick={() => setActiveCircle('all')}
        >
          الكل
        </button>
        {CIRCLES.map((c) => (
          <button
            key={c.id}
            type="button"
            class={`chip ${activeCircle === c.id ? 'selected' : ''}`}
            onClick={() => setActiveCircle(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div class="peace-state">
          <p class="peace-body">
            {normalized ? 'لا يوجد قريب مطابق لبحثك حالياً.' : 'لا توجد أسماء في هذه الدائرة بعد.'}
          </p>
        </div>
      ) : (
        visibleCircles.map((circle) => {
          const members = filtered
            .filter((r) => r.circle === circle.id)
            .sort((a, b) => a.name.localeCompare(b.name, 'ar'));
          if (members.length === 0) return null;

          return (
            <section key={circle.id} class="family-group">
              <h2 class="circle-heading">
                <span>{circle.label}</span>
                <span class="count-badge tabular">{members.length}</span>
              </h2>
              <div class="family-list">
                {members.map((r) => {
                  const warmth = computeWarmth(r, now);
                  const av = getArabicAvatar(r.name);
                  return (
                    <button key={r.id} type="button" class="family-row" onClick={() => onSelect(r)}>
                      <div class="avatar avatar--sm" style={{ backgroundColor: av.bg, color: av.fg }}>
                        {av.letter}
                      </div>
                      <div class="family-row-main">
                        <span class="family-row-name">{r.name}</span>
                        <span class="family-row-sub tabular">
                          <span class="warmth-dot" data-tier={warmth.tier} aria-hidden="true" />
                          <span>
                            {formatRelativeTimeAr(warmth.elapsedDays)} • كل {r.cadenceDays} أيام
                          </span>
                        </span>
                      </div>
                      <ChevronLeft size={18} strokeWidth={1.85} style={{ color: 'var(--ink-soft)', flexShrink: 0 }} />
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
