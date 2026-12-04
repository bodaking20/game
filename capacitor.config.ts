import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // قابل للتعديل قبل النشر الرسمي على المتجر
  appId: 'com.boda.qahwetelmoallem',
  appName: 'قهوة المعلم',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#1b120c',
    allowMixedContent: false,
  },
};

export default config;
