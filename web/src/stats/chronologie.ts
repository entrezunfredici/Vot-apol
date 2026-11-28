// Évolution mensuelle de la position majoritaire d'un groupe : des décomptes de scrutins, sans
// moyenne ni lissage. Pur : testé sans réseau.
import type { LigneGroupe } from '../data'

export interface MoisGroupe {
  /** « AAAA-MM » */
  mois: string
  total: number
  pour: number
  contre: number
  abstention: number
  /** égalité entre positions, ou aucun vote exprimé */
  aucune: number
}

function moisSuivant(mois: string): string {
  const [a, m] = mois.split('-').map(Number)
  return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`
}

/**
 * Un élément par mois civil, du premier au dernier scrutin. Les mois sans scrutin sont présents
 * avec des zéros : l'axe du temps ne saute jamais de période.
 */
export function parMois(lignes: LigneGroupe[]): MoisGroupe[] {
  if (!lignes.length) return []
  const vide = (mois: string): MoisGroupe => ({ mois, total: 0, pour: 0, contre: 0, abstention: 0, aucune: 0 })
  const comptes = new Map<string, MoisGroupe>()
  for (const l of lignes) {
    const mois = l.date.slice(0, 7)
    const c = comptes.get(mois) ?? vide(mois)
    c.total++
    c[l.position]++
    comptes.set(mois, c)
  }
  const presents = [...comptes.keys()].sort((a, b) => a.localeCompare(b))
  const dernier = presents[presents.length - 1]
  const resultat: MoisGroupe[] = []
  for (let mois = presents[0]; mois <= dernier; mois = moisSuivant(mois)) {
    resultat.push(comptes.get(mois) ?? vide(mois))
  }
  return resultat
}
