import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      // The Omensa Invoice API (INVOICES_BACKEND/omensa_invoice) listens on 3000 by default.
      // Set OMENSA_API_PROXY_TARGET in .env.local to develop against another server.
      '/api': {
        target: loadEnv(mode, import.meta.dirname, '').OMENSA_API_PROXY_TARGET?.trim() || 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
}))
