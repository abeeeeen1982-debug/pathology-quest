import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

const p = (f: string) => fileURLToPath(new URL(f, import.meta.url))

// TOP(index.html)・病理学(pathology/)・運動学(undogaku/)の3ページ構成
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      input: {
        main: p('./index.html'),
        pathology: p('./pathology/index.html'),
        undogaku: p('./undogaku/index.html'),
        rinsho: p('./rinsho/index.html'),
        rec: p('./rec/index.html'),
        miss: p('./miss/index.html'),
        kokushi: p('./kokushi/index.html'),
        kanri: p('./kanri/index.html'),
        sample: p('./sample/index.html'),
        gakushu: p('./gakushu/index.html'),
      },
    },
  },
})
