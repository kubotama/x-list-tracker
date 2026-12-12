import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

import { cloudflare } from '@cloudflare/vite-plugin'

export default defineConfig({
  base: './',
  plugins: [react(), cloudflare()],
  server: {
    port: 5174,
    strictPort: true,
  },
})
