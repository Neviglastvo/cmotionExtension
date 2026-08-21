import { resolve } from 'node:path';
import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  webExt: {
    chromiumProfile: resolve('.wxt/chrome-data'),
    keepProfileChanges: true,
    startUrls: process.env.FORCE_MOTION_START_URL
      ? [process.env.FORCE_MOTION_START_URL]
      : ['chrome://extensions/'],
  },
  manifest: {
    name: 'Force Motion',
    description:
      'Force websites to use animations even when the operating system prefers reduced motion.',
    permissions: ['debugger', 'storage'],
    minimum_chrome_version: '125',
  },
});
