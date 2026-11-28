import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  build: { outDir: 'dist', assetsDir: 'assets', sourcemap: false },
  server: { port: 5173 },
  preview: { port: 4173 }
});
