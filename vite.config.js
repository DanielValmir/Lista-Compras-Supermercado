import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Lista de Compras Compartilhada',
        short_name: 'Lista de Compras',
        display: 'standalone',
        start_url: '/',
        background_color: '#1A1C1E',
        theme_color: '#1A1C1E',
        icons: [
          {
            src: 'icone-app-1024.png',
            sizes: '1024x1024',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icone-app-1024.png',
            sizes: '1024x1024',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
})
