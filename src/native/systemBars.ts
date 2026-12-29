import { Capacitor, registerPlugin } from '@capacitor/core';

interface SystemBarsPlugin {
  setDarkMode(options: { isDark: boolean; color: string }): Promise<void>;
}

const SystemBarsTheme = registerPlugin<SystemBarsPlugin>('SystemBarsTheme');

export function syncSystemBars(isDark: boolean): void {
  const color = isDark ? '#0B1117' : '#F3F7F6';
  if (!Capacitor.isNativePlatform()) return;
  void SystemBarsTheme.setDarkMode({ isDark, color }).catch(() => {
    // ignore on unsupported environments
  });
}
