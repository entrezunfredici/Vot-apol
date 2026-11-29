// Regroupement et choix par texte : fonctions pures, testées. Le rattachement lui-même est fait par
// l'ETL (ALG-15) ; ici on ne devine jamais le texte d'un scrutin.
import type { LigneIndex, TexteListe } from '../data'
import type { TypeComparaison } from './comparaison'

export function filtrerParTexte(lignes: LigneIndex[], texteId: string): LigneIndex[] {
  return lignes.filter((l) => l.texte_id === texteId)
}

/** Thème « Autres » : aucun thème connu, ou scrutin ne nommant aucun texte. */
export const THEME_AUTRES = 'autres'

/**
 * Les scrutins d'un thème, d'après le thème de leur texte (ALG-16). Un scrutin sans texte connu est
 * dans « Autres ». Un texte à plusieurs thèmes figure sous chacun.
 */
export function filtrerParTheme(lignes: LigneIndex[], textes: TexteListe[], themeId: string): LigneIndex[] {
  const themes = new Map(textes.map((t) => [t.id, (t.themes ?? []).map((th) => th.id)]))
  return lignes.filter((l) => (themes.get(l.texte_id ?? '') ?? [THEME_AUTRES]).includes(themeId))
}

function simplifier(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/’/g, "'").toLowerCase().trim()
}

/** Le texte dont le libellé est exactement la saisie (accents et casse indifférents). */
export function trouverTexte(textes: TexteListe[], saisie: string): TexteListe | undefined {
  const voulu = simplifier(saisie)
  return voulu ? textes.find((t) => simplifier(t.libelle) === voulu) : undefined
}

/** Les textes dont le libellé contient tous les mots saisis, dans l'ordre d'origine. */
export function chercherTextes(textes: TexteListe[], saisie: string): TexteListe[] {
  const mots = simplifier(saisie).split(/\s+/).filter(Boolean)
  return textes.filter((t) => {
    const libelle = simplifier(t.libelle)
    return mots.every((m) => libelle.includes(m))
  })
}

export interface ComparaisonTexte {
  /** nul : scrutins « hors texte » */
  texte: TexteListe | null
  total: number
  meme: number
  differente: number
  sans: number
}

/**
 * Décompte, texte par texte, des scrutins communs comparés. L'ordre est celui de la liste des
 * textes (date du dernier scrutin), jamais celui d'un résultat ; « hors texte » vient en dernier.
 */
export function grouperParTexte(
  comparees: { scrutin_id: string; type: TypeComparaison }[],
  index: Map<string, LigneIndex>,
  textes: TexteListe[],
): ComparaisonTexte[] {
  const comptes = new Map<string, Omit<ComparaisonTexte, 'texte'>>()
  const connus = new Set(textes.map((t) => t.id))
  for (const c of comparees) {
    const id = index.get(c.scrutin_id)?.texte_id
    const cle = id && connus.has(id) ? id : ''
    const compte = comptes.get(cle) ?? { total: 0, meme: 0, differente: 0, sans: 0 }
    compte.total++
    compte[c.type]++
    comptes.set(cle, compte)
  }
  const lignes: ComparaisonTexte[] = []
  for (const texte of textes) {
    const compte = comptes.get(texte.id)
    if (compte) lignes.push({ texte, ...compte })
  }
  const horsTexte = comptes.get('')
  if (horsTexte) lignes.push({ texte: null, ...horsTexte })
  return lignes
}
