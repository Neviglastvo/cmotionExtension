import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'Force Motion',
    description:
      'Force websites to use animations even when the operating system prefers reduced motion.',
    permissions: ['debugger', 'storage'],
    minimum_chrome_version: '125',
  },
});
