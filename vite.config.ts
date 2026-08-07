import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Dev: http://localhost:5173/
// Canlı: https://ibrahim9095.github.io/maliyye-kalendar/
export default defineConfig(({ command }) => {
  const base = command === 'serve' ? '/' : '/maliyye-kalendar/'
  return {
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'icons/icon-192.png', 'icons/icon-512.png'],
        manifest: {
          name: 'Ledger — Maliyyə Kalendarı',
          short_name: 'Ledger',
          description: 'Şəxsi və şirkət maliyyə + tapşırıq kalendarı',
          theme_color: '#0b6b5f',
          background_color: '#eef5f1',
          display: 'standalone',
          orientation: 'portrait',
          start_url: base,
          scope: base,
          lang: 'az',
          icons: [
            {
              src: 'icons/icon-192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'icons/icon-512.png',
              sizes: '512x512',
              type: 'image/png',
            },
            {
              src: 'icons/icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          navigateFallback: `${base}index.html`,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        },
      }),
    ],
    base,
  }
})
