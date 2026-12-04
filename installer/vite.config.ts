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
  test: { environment: 'jsdom', css: { include: /.+/ }, setupFiles: ['./src/setupTests.ts'] },
})
