/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Puerto fijo para `tauri dev`. En el build final no hay servidor: Tauri incrusta `dist/`.
export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: { port: 1420, strictPort: true },
  // assetsInlineLimit 0: ningún recurso (fuentes incluidas) como `data:`, que la CSP de tauri.conf.json no admite.
  build: { target: 'es2022', outDir: 'dist', sourcemap: false, assetsInlineLimit: 0 },
  test: {
    environment: 'jsdom',
    // Sin esto vitest devuelve vacío al leer un CSS con `?raw` (lo usa marca.test.ts) y los tests de marca pasarían en falso.
    css: { include: /.+/ },
    setupFiles: ['./src/setupTests.ts'],
  },
})
