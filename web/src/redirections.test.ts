import { describe, expect, it } from 'vitest'
import redirections from '../public/_redirects?raw'
import robots from '../public/robots.txt?raw'
import { URL_SITE } from './config'
import routeur from './router.ts?raw'
import { raccourcir, titreComplet, urlCanonique } from './seo'

const regles = new Set(
  redirections
    .split('\n')
    .filter((l) => l && !l.startsWith('#'))
    .map((l) => l.trim().split(/\s+/)[0]),
)
const routes = [...routeur.matchAll(/path: '([^']+)'/g)].map((m) => m[1]).filter((c) => c !== '/' && !c.includes('(.*)'))

describe('référencement', () => {
  it('redirections - chaque route de l’application - répond 200', () => {
    expect(routes.length).toBeGreaterThan(8)
    for (const route of routes) expect(regles, route).toContain(route.replace(/:\w+/, '*'))
  })

  it('robots.txt - sitemap - sur le domaine de référence', () => {
    expect(robots).toContain(`Sitemap: ${URL_SITE}/sitemap.xml`)
  })

  it('urlCanonique - paramètres, ancre et barre finale - les retire', () => {
    expect(urlCanonique('/')).toBe(`${URL_SITE}/`)
    expect(urlCanonique('/scrutins/?q=budget&page=2')).toBe(`${URL_SITE}/scrutins`)
    expect(urlCanonique('/methodologie#cas')).toBe(`${URL_SITE}/methodologie`)
  })

  it('urlCanonique - page seule d’une liste - la conserve, sauf la première', () => {
    expect(urlCanonique('/scrutins?page=3')).toBe(`${URL_SITE}/scrutins?page=3`)
    expect(urlCanonique('/scrutins?page=1')).toBe(`${URL_SITE}/scrutins`)
    expect(urlCanonique('/scrutins?page=abc')).toBe(`${URL_SITE}/scrutins`)
  })

  it('raccourcir - titre long - coupe entre deux mots', () => {
    expect(raccourcir('court', 10)).toBe('court')
    expect(raccourcir('un deux trois quatre', 12)).toBe('un deux…')
    expect(raccourcir('un deux, trois', 8)).toBe('un deux…')
    expect(raccourcir('abcdefghijkl', 5)).toBe('abcde…')
    expect(titreComplet('mot '.repeat(60)).length).toBeLessThanOrEqual(82)
  })
})
