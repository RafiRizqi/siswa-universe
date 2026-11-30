import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `vite build` = PWA biasa. `vite build --mode artifact` = satu file HTML (untuk pratinjau/berbagi).
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), ...(mode === 'artifact' ? [viteSingleFile()] : [])],
  build: mode === 'artifact' ? { outDir: 'dist-artifact', copyPublicDir: false } : {},
  // simulasi satu angkatan penuh butuh beberapa detik per tes
  test: { testTimeout: 120_000 },
}));
