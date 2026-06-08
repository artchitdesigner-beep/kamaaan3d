import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        krishna: resolve(__dirname, 'krishna.html'),
        shiva: resolve(__dirname, 'shiva.html'),
        hanuman: resolve(__dirname, 'hanuman.html'),
      },
    },
  },
});
