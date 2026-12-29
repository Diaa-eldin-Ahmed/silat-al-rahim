import { useState } from 'preact/hooks';
import { Search, Plus, ChevronLeft } from 'lucide-preact';
import { CIRCLES, type Relative } from '../../domain/types';
import { computeWarmth, formatRelativeTimeAr } from '../../domain/queue';

interface FamilyViewProps {
  relatives: Relative[];
  onAdd: () => void;
  onSelect: (relative: Relative) => void;
}

export function FamilyView({ relatives, onAdd, onSelect }: FamilyViewProps) {
  const [query, setQuery] = useState('');
  const normalized = query.trim().toLowerCase();
  const now = new Date();

  const filtered = normalized
    ? relatives.filter(
        (r) =>
          r.name.toLowerCase().includes(normalized) ||
          (r.pinnedNote && r.pinnedNote.toLowerCase().includes(normalized))
      )
    : relatives;

  return (
    <div class="page-content">
      <div class="search-bar">
        <Search size={18} strokeWidth={1.75} />
        <input
          class="input search-input"
          type="search"
          placeholder="ابحث بالاسم أو ملاحظة..."
          value={query}
          onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
          aria-label="بحث في العائلة"
        />
      </div>

      <button type="button" class="btn btn-primary btn-block fab-add" onClick={onAdd}>
        <Plus size={18} strokeWidth={2} />
        <span>إضافة قريب</span>
      </button>

      {filtered.length === 0 ? (
        <div class="peace-state">
          <p class="peace-body">
            {normalized ? 'لا يوجد قريب مطابق لبحثك حالياً.' : 'قائمة العائلة فارغة بعد — ابدأ بإضافة أول اسم.'}
          </p>
        </div>
      ) : (
        CIRCLES.map((circle) => {
          const members = filtered
            .filter((r) => r.circle === circle.id && r.status !== 'deceased')
            .sort((a, b) => a.name.localeCompare(b.name, 'ar'));
          if (members.length === 0) return null;

          return (
            <section key={circle.id} class="family-group">
              <h2 class="circle-heading">
                <span>{circle.label}</span>
                <span class="tabular field-hint">{members.length}</span>
              </h2>
              <div class="family-list">
                {members.map((r) => {
                  const warmth = computeWarmth(r, now);
                  return (
                    <button key={r.id} type="button" class="family-row" onClick={() => onSelect(r)}>
                      <div class="family-row-main">
                        <span class="family-row-name">{r.name}</span>
                        <span class="family-row-sub tabular">
                          {formatRelativeTimeAr(warmth.elapsedDays)} • كل {r.cadenceDays} أيام
                          {r.pinnedNote ? ` • ${r.pinnedNote}` : ''}
                        </span>
                      </div>
                      <ChevronLeft size={18} strokeWidth={1.75} style={{ color: 'var(--ink-soft)', flexShrink: 0 }} />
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
