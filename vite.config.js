import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],

  resolve: {
    alias: {
      '@': new URL('./src', import.meta.url).pathname,
    },
  },

  server: {
    port: 5173,
    open: false,
  },

  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('@uiw/react-codemirror') || id.includes('@codemirror')) {
            return 'codemirror';
          }
          if (id.includes('react-markdown') || id.includes('remark-gfm') || id.includes('rehype')) {
            return 'markdown';
          }
        },
      },
    },
  },

  // Don't pre-bundle pyodide — it's loaded in the worker via importScripts
  optimizeDeps: {
    exclude: ['pyodide'],
  },

  worker: {
    format: 'iife',   // Classic worker so importScripts() is available for Pyodide CDN
  },
});
