import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.silatalrahim.organizer',
  appName: 'صلة الرحم',
  webDir: 'dist',
  backgroundColor: '#F6F4EF',
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false
  }
};

export default config;
