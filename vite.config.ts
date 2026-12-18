import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Roblox does not let a web page call its servers directly (a browser rule
// called CORS). In development, Vite forwards these two paths to Roblox for us.
export default defineConfig({
  plugins: [react()],
  // Tests live in /tests and run in a simulated browser (jsdom).
  test: {
    environment: 'jsdom',
    setupFiles: ['tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
  },
  server: {
    proxy: {
      // The site's own server functions don't run under `npm run dev`, so borrow the live site's.
      '/api': {
        target: 'https://fatbear-game-dashboard.vercel.app',
        changeOrigin: true,
      },
      '/rbx-games': {
        target: 'https://games.roblox.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/rbx-games/, ''),
      },
      '/rbx-apis': {
        target: 'https://apis.roblox.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/rbx-apis/, ''),
      },
    },
  },
})
