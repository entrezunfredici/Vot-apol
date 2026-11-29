import { describe, expect, it } from 'vitest'
import coquille from '../index.html?raw'
import redirections from '../public/_redirects?raw'
import routeur from '../src/router.ts?raw'
import { composer, fichierDe, PAGES_FIXES } from './prerendre.mjs'

const page = {
  titre: 'Titre "A" & <B> $&',
  description: 'Une description',
  canonical: 'https://exemple.test/groupes',
  contenu: '<main><h1>Montant : 5 $& $1</h1></main>',
}

describe('pré-rendu', () => {
  it('composer - document du build - insère contenu, titre et adresse sans les interpréter', () => {
    const html = composer(coquille, page)
    expect(html).toContain('<title>Titre &quot;A&quot; &amp; &lt;B&gt; $&amp;</title>')
    expect(html).toContain('<div id="prerendu"><main><h1>Montant : 5 $& $1</h1></main></div>')
    expect(html).toContain('<div id="app" hidden></div>')
    expect(html).toContain('<link rel="canonical" href="https://exemple.test/groupes" />')
    expect(html.match(/name="description"/g)).toHaveLength(1)
  })

  it('composer - sans adresse de référence - n’écrit pas de canonical', () => {
    expect(composer(coquille, { ...page, canonical: null })).not.toContain('rel="canonical"')
  })

  it('composer - document inattendu - refuse', () => {
    expect(() => composer('<html></html>', page)).toThrow(/absent/)
  })

  it('fichierDe - adresse - nomme le fichier servi par Cloudflare', () => {
    expect(fichierDe('/')).toBe('index.html')
    expect(fichierDe('/textes/t1')).toBe('textes/t1.html')
  })

  it('chaque route - pré-rendue ou réécrite, jamais les deux', () => {
    const regles = redirections.split('\n').filter((l) => l.startsWith('/')).map((l) => l.split(/\s+/)[0])
    const routes = [...routeur.matchAll(/path: '([^']+)'/g)].map((m) => m[1]).filter((c) => !c.includes('(.*)'))
    // Les fiches de groupe et de texte sont pré-rendues d'après les données.
    const parLesDonnees = ['/groupes/:id', '/textes/:id']
    for (const route of routes) {
      const rendue = PAGES_FIXES.includes(route) || parLesDonnees.includes(route)
      const reecrite = regles.includes(route.replace(/:\w+/, '*'))
      expect(rendue !== reecrite, route).toBe(true)
    }
  })
})
