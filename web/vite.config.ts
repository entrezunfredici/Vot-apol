import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  // `css` : theme.test.ts lit style.css (vide par défaut sous Vitest).
  test: { environment: 'node', pool: 'vmThreads', css: { include: [/style\.css/] } },
})
