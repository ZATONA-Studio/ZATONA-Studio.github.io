import { defineConfig } from 'vite';

// base './' keeps every asset path relative, so the same build works at a site
// root (locally) and from a subfolder such as zatona-studio.github.io/tayar-el-hetta/.
export default defineConfig({
  base: './',
  build: {
    target: 'es2019',
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
  },
  server: { host: true, port: 5173 },
});
