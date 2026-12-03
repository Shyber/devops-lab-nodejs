import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/ui/',
  server: {
    host: '127.0.0.1',
    strictPort: true,
    proxy: {
      // Preserve Host so the backend can validate the original setup Origin.
      '/api': { target: process.env.CIRS_API_TARGET || 'http://127.0.0.1:3000', changeOrigin: false }
    }
  }
})
