import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  root: fileURLToPath(new URL('./src/red-cliffs/', import.meta.url)),
  base: './',
  publicDir: fileURLToPath(new URL('./src/red-cliffs/public/', import.meta.url)),
  server: { port: 5176, strictPort: true, watch: { ignored: ['**/artifacts/**', '**/test-results/**'] } },
  preview: { port: 4321, strictPort: true },
  build: {
    outDir: fileURLToPath(new URL('./dist/red-cliffs/', import.meta.url)),
    emptyOutDir: true,
    chunkSizeWarningLimit: 1600,
  },
})
