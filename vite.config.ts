import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    target: 'es2022',
    // O jogo, o jogo na TV e a página do celular. VITE_SOLO=1 gera só o jogo, num arquivo de código
    rollupOptions: { input: process.env.VITE_SOLO ? 'index.html' : ['index.html', 'tv.html', 'cel.html'] },
  },
});
