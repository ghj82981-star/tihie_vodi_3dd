import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.quietwaters.game',
  appName: 'Тихие Воды',
  webDir: 'dist',
  backgroundColor: '#0e151d',
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#0e151d',
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
