import { describe, expect, it } from 'vitest'
import type { LigneIndex, TexteListe } from '../data'
import { chercherTextes, filtrerParTexte, filtrerParTheme, grouperParTexte, trouverTexte } from './textes'

const texte = (id: string, libelle: string): TexteListe => ({
  id,
  libelle,
  nombre_scrutins: 1,
  premiere_date: '2026-01-01',
  derniere_date: '2026-01-01',
})
const TEXTES = [texte('tb', "Projet de loi d'urgence agricole"), texte('ta', 'Proposition de loi énergie')]
const ligne = (id: string, texte_id: string | null) => ({ id, texte_id }) as LigneIndex
const LIGNES = [ligne('1', 'ta'), ligne('2', 'tb'), ligne('3', null), ligne('4', 'ta')]

describe('textes', () => {
  it('filtre les scrutins d’un texte', () => {
    expect(filtrerParTexte(LIGNES, 'ta').map((l) => l.id)).toEqual(['1', '4'])
  })

  it('filtre par thème ; un scrutin sans texte est dans « Autres »', () => {
    const avec = (t: TexteListe, ...ids: string[]) => ({
      ...t,
      themes: ids.map((id) => ({ id, origine: 'senat' as const, motif: null })),
    })
    const textes = [avec(TEXTES[0], 'agriculture', 'societe'), avec(TEXTES[1], 'energie')]
    expect(filtrerParTheme(LIGNES, textes, 'societe').map((l) => l.id)).toEqual(['2'])
    expect(filtrerParTheme(LIGNES, textes, 'energie').map((l) => l.id)).toEqual(['1', '4'])
    expect(filtrerParTheme(LIGNES, textes, 'autres').map((l) => l.id)).toEqual(['3'])
  })

  it('reconnaît un libellé saisi, accents et apostrophe indifférents', () => {
    expect(trouverTexte(TEXTES, 'PROPOSITION DE LOI ENERGIE ')?.id).toBe('ta')
    expect(trouverTexte(TEXTES, 'Projet de loi d’urgence agricole')?.id).toBe('tb')
    expect(trouverTexte(TEXTES, 'Proposition')).toBeUndefined()
    expect(trouverTexte(TEXTES, '')).toBeUndefined()
  })

  it('cherche par mots sans changer l’ordre', () => {
    expect(chercherTextes(TEXTES, 'loi').map((t) => t.id)).toEqual(['tb', 'ta'])
    expect(chercherTextes(TEXTES, 'agricole urgence').map((t) => t.id)).toEqual(['tb'])
  })

  it('groupe une comparaison dans l’ordre des textes, hors texte à la fin', () => {
    const comparees = [
      { scrutin_id: '1', type: 'meme' as const },
      { scrutin_id: '2', type: 'differente' as const },
      { scrutin_id: '3', type: 'sans' as const },
      { scrutin_id: '4', type: 'differente' as const },
    ]
    const g = grouperParTexte(comparees, new Map(LIGNES.map((l) => [l.id, l])), TEXTES)
    expect(g.map((x) => [x.texte?.id ?? null, x.total, x.meme, x.differente, x.sans])).toEqual([
      ['tb', 1, 0, 1, 0],
      ['ta', 2, 1, 1, 0],
      [null, 1, 0, 0, 1],
    ])
  })
})
