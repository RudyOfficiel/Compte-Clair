import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'fr.compteclair.app',
  appName: 'Compte Clair',
  webDir: 'dist',
  backgroundColor: '#F4F7FB',
  android: {
    allowMixedContent: false,
    backgroundColor: '#F4F7FB',
  },
};

export default config;
