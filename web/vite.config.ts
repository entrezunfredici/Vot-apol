import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

// 404.html et app.html = l'application vide, copiée d'index.html avant son pré-rendu :
// 404.html répond aux adresses inconnues avec un vrai code 404, app.html aux fiches de scrutin
// (voir public/_redirects, wrangler.jsonc et scripts/prerendre.mjs).
const page404: Plugin = {
  name: 'page-404',
  enforce: 'post',
  generateBundle(_, fichiers) {
    const index = fichiers['index.html']
    if (index?.type !== 'asset') this.error('index.html absent du build : 404.html ne peut pas être produit')
    else for (const fileName of ['404.html', 'app.html']) this.emitFile({ type: 'asset', fileName, source: index.source })
  },
}

export default defineConfig({
  plugins: [vue(), tailwindcss(), page404],
  // `css` : theme.test.ts lit style.css (vide par défaut sous Vitest).
  test: { environment: 'node', pool: 'vmThreads', css: { include: [/style\.css/] } },
})
