export interface AvatarStyle {
  letter: string;
  bg: string;
  fg: string;
}

const PALETTE: readonly { bg: string; fg: string }[] = [
  { bg: 'var(--av-sage-bg)', fg: 'var(--av-sage-fg)' },
  { bg: 'var(--av-rose-bg)', fg: 'var(--av-rose-fg)' },
  { bg: 'var(--av-amber-bg)', fg: 'var(--av-amber-fg)' },
  { bg: 'var(--av-sky-bg)', fg: 'var(--av-sky-fg)' },
  { bg: 'var(--av-lilac-bg)', fg: 'var(--av-lilac-fg)' }
] as const;

const SMART_MAP: Record<string, string> = {
  أمي: 'أم',
  أبي: 'أب',
  أخي: 'أخ',
  أختي: 'أخت',
  جدي: 'جد',
  جدتي: 'جدة',
  عمي: 'عم',
  عمتي: 'عمة',
  خالي: 'خال',
  خالتي: 'خالة'
};

export function getArabicAvatar(name: string): AvatarStyle {
  const trimmed = name.trim();
  const exact = SMART_MAP[trimmed];

  let letter: string;
  if (exact) {
    letter = exact;
  } else {
    const cleaned = trimmed
      .replace(/^(خالتي|خالي|عمتي|عمي|جدتي|جدي|أختي|أخي|ابن|بنت)\s+/u, '')
      .trim();
    letter = (cleaned || trimmed || '؟').slice(0, 1);
  }

  let hash = 0;
  for (let i = 0; i < trimmed.length; i++) {
    hash = (hash * 31 + trimmed.charCodeAt(i)) >>> 0;
  }
  const color = PALETTE[hash % PALETTE.length]!;
  return { letter, bg: color.bg, fg: color.fg };
}
