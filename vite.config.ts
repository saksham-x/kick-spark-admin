import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
  server: { port: 3001, strictPort: true },
  preview: { port: 3001, strictPort: true },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          editor: ['@tiptap/react', '@tiptap/starter-kit'],
          ui: ['radix-ui', 'sonner', 'lucide-react'],
          data: ['@tanstack/react-query', 'axios', 'react-hook-form', '@hookform/resolvers', 'zod'],
        },
      },
    },
  },
});
