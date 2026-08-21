import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: {
    emptyOutDir: true,
    outDir: '.output/ui-preview',
    rollupOptions: {
      input: 'preview/index.html',
    },
  },
});
