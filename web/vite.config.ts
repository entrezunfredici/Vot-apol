import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

// 404.html = la même application qu'index.html : une adresse inconnue répond avec un vrai code 404
// et le site affiche sa page « introuvable » (voir public/_redirects et wrangler.jsonc).
const page404: Plugin = {
  name: 'page-404',
  enforce: 'post',
  generateBundle(_, fichiers) {
    const index = fichiers['index.html']
    if (index?.type !== 'asset') this.error('index.html absent du build : 404.html ne peut pas être produit')
    else this.emitFile({ type: 'asset', fileName: '404.html', source: index.source })
  },
}

export default defineConfig({
  plugins: [vue(), tailwindcss(), page404],
  // `css` : theme.test.ts lit style.css (vide par défaut sous Vitest).
  test: { environment: 'node', pool: 'vmThreads', css: { include: [/style\.css/] } },
})
