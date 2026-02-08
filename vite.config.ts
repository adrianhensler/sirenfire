import { defineConfig } from 'vite';

// https://vitejs.dev/config/
export default defineConfig({
  base: '/sirenfire/', // Change this to match your GitHub repo name
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
  },
});
