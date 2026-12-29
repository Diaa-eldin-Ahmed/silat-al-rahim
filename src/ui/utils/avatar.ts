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

export function getArabicAvatar(name: string): AvatarStyle {
  const cleaned = name
    .trim()
    .replace(/^(خالتي|خالي|عمتي|عمي|جدتي|جدي|أختي|أخي|ابن|بنت)\s+/u, '')
    .trim();
  const letter = (cleaned || name.trim() || '؟').slice(0, 1);

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  const color = PALETTE[hash % PALETTE.length]!;
  return { letter, bg: color.bg, fg: color.fg };
}
