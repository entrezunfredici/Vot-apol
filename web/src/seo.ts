// Titre, description et adresse de référence de la page affichée, lus par les moteurs de recherche.
import { URL_SITE } from './config'
import { L } from './lexique'

export interface Page {
  /** Titre sans le nom du site. */
  titre: string
  description: string
  /** Chemin de référence, sans paramètres (`/scrutins/VTANR5L17V1`). */
  chemin: string
  /** `false` pour une adresse qui ne correspond à rien : elle ne doit pas être indexée. */
  indexable?: boolean
}

/** Adresse absolue de référence : sans paramètres, sans ancre, sans barre finale. */
export function urlCanonique(chemin: string): string {
  const net = chemin.split(/[?#]/)[0].replace(/\/+$/, '')
  return `${URL_SITE}${net || '/'}`
}

export function titreComplet(titre: string): string {
  return titre ? `${titre} — ${L.marque}` : L.marque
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
