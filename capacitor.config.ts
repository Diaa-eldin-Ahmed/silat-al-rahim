import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.silatalrahim.organizer',
  appName: 'ود',
  webDir: 'dist',
  backgroundColor: '#F3F7F6',
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false
  }
};

export default config;
