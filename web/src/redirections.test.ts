import { describe, expect, it } from 'vitest'
import robots from '../public/robots.txt?raw'
import { URL_SITE } from './config'
import { raccourcir, titreComplet, urlCanonique } from './seo'

describe('référencement', () => {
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
