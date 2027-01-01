import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, URL } from 'node:url'

const appHost = 'app.eduvia.name.ng'
const certificatePath = resolve('certs', `${appHost}.pem`)
const privateKeyPath = resolve('certs', `${appHost}-key.pem`)

export default defineConfig({
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    exclude: ['@olamidotun/eduvia-board-engine'],
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: [appHost, 'localhost', '127.0.0.1'],
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'credentialless',
    },
    https:
      existsSync(certificatePath) && existsSync(privateKeyPath)
        ? {
            cert: readFileSync(certificatePath),
            key: readFileSync(privateKeyPath),
          }
        : undefined,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    strictPort: true,
    allowedHosts: [appHost, 'localhost', '127.0.0.1'],
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'credentialless',
    },
  },
})
