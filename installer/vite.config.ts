/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Puerto fijo para `tauri dev`. En el build final no hay servidor: Tauri incrusta `dist/`.
export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: { port: 1420, strictPort: true },
  build: { target: 'es2022', outDir: 'dist', sourcemap: false },
  test: { environment: 'jsdom' },
})
