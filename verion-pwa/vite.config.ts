import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['verion.svg'],
      manifest: {
        name: 'VÉRION',
        short_name: 'VERION',
        description: 'Your progress. Your system.',
        theme_color: '#171512',
        background_color: '#171512',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: '/verion.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      }
    })
  ]
})
