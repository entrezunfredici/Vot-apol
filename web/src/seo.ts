// Titre, description et adresse de référence de la page affichée, lus par les moteurs de recherche.
import { URL_SITE } from './config'
import { L } from './lexique'

export interface Page {
  /** Titre sans le nom du site. */
  titre: string
  description: string
  /** Chemin de référence (`/scrutins/VTANR5L17V1`, `/scrutins?page=2`). */
  chemin: string
  /** `false` pour une adresse qui ne correspond à rien : elle ne doit pas être indexée. */
  indexable?: boolean
}

// Au-delà, les moteurs de recherche coupent le titre ; le titre affiché sur la page reste entier.
export const LONGUEUR_TITRE = 70

/** Coupe entre deux mots et ajoute « … » ; un texte assez court est rendu tel quel. */
export function raccourcir(texte: string, max = LONGUEUR_TITRE): string {
  if (texte.length <= max) return texte
  const debut = texte.slice(0, max)
  const espace = texte[max] === ' ' ? max : debut.lastIndexOf(' ')
  return `${debut.slice(0, espace > 0 ? espace : max).replace(/[\s,;:.]+$/, '')}…`
}

/** Numéro de page d'une adresse dont c'est le seul paramètre (2 ou plus), sinon 1. */
export function pageDeListe(chemin: string): number {
  const m = /^[^?#]*\?page=([1-9]\d*)(?:#.*)?$/.exec(chemin)
  return m ? Number(m[1]) : 1
}

/** Adresse absolue de référence : sans ancre, sans barre finale, sans paramètres sauf la page seule. */
export function urlCanonique(chemin: string): string {
  const net = chemin.split(/[?#]/)[0].replace(/\/+$/, '')
  const page = pageDeListe(chemin)
  return `${URL_SITE}${net || '/'}${page > 1 ? `?page=${page}` : ''}`
}

export function titreComplet(titre: string): string {
  // Sans titre : la page d'accueil, qui porte l'intitulé du site.
  return titre ? `${raccourcir(titre)} — ${L.marque}` : L.seo.titreAccueil
}

function balise(selecteur: string, nom: 'meta' | 'link', attributs: Record<string, string> | null): void {
  const existante = document.head.querySelector(selecteur)
  if (!attributs) {
    existante?.remove()
    return
  }
  const element = existante ?? document.head.appendChild(document.createElement(nom))
  for (const [cle, valeur] of Object.entries(attributs)) element.setAttribute(cle, valeur)
}

/** Écrit le titre et les balises de l'en-tête pour la page affichée. */
export function definirPage({ titre, description, chemin, indexable = true }: Page): void {
  const complet = titreComplet(titre)
  const url = urlCanonique(chemin)
  document.title = complet
  balise('meta[name="description"]', 'meta', { name: 'description', content: description })
  balise('meta[property="og:title"]', 'meta', { property: 'og:title', content: complet })
  balise('meta[property="og:description"]', 'meta', { property: 'og:description', content: description })
  balise('meta[property="og:url"]', 'meta', indexable ? { property: 'og:url', content: url } : null)
  balise('link[rel="canonical"]', 'link', indexable ? { rel: 'canonical', href: url } : null)
  balise('meta[name="robots"]', 'meta', indexable ? null : { name: 'robots', content: 'noindex' })
}
