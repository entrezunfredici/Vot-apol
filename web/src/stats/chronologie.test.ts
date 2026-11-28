import { describe, expect, it } from 'vitest'
import type { LigneGroupe } from '../data'
import { parMois } from './chronologie'

const ligne = (date: string, position: LigneGroupe['position']) => ({ date, position }) as LigneGroupe

describe('parMois', () => {
  it('compte les scrutins par mois et par position', () => {
    const [m] = parMois([ligne('2024-10-08', 'pour'), ligne('2024-10-09', 'aucune'), ligne('2024-10-30', 'pour')])
    expect(m).toEqual({ mois: '2024-10', total: 3, pour: 2, contre: 0, abstention: 0, aucune: 1 })
  })
  it('garde les mois sans scrutin, y compris au passage d’année, dans l’ordre', () => {
    const mois = parMois([ligne('2025-02-03', 'contre'), ligne('2024-11-04', 'pour')])
    expect(mois.map((m) => m.mois)).toEqual(['2024-11', '2024-12', '2025-01', '2025-02'])
    expect(mois[1].total).toBe(0)
  })
  it('ne renvoie rien sans scrutin', () => {
    expect(parMois([])).toEqual([])
  })
})
