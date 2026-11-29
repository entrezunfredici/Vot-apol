import { describe, expect, it } from 'vitest'
import css from './style.css?raw'

// Les deux valeurs de chaque couleur sont lues dans style.css : le test porte sur ce qui est servi.
const jetons = new Map(
  [...css.matchAll(/--color-([\w-]+):\s*light-dark\((#[0-9a-f]{6}),\s*(#[0-9a-f]{6})\)/gi)].map((m) => [
    m[1],
    [m[2], m[3]],
  ]),
)

function luminance(hex: string): number {
  const [r, v, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * v + 0.0722 * b
}

function contraste(a: string, b: string): number {
  const [haut, bas] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (haut + 0.05) / (bas + 0.05)
}

const PAIRES: [string, string][] = [
  ['ink', 'bg'],
  ['ink', 'surface'],
  ['ink', 'surface-alt'],
  ['ink-2', 'bg'],
  ['ink-2', 'surface'],
  ['ink-2', 'surface-alt'],
  ['ink-3', 'surface'],
  ['ink-3', 'bg'],
  ['ink-3', 'surface-alt'],
  ['ink-3', 'accent-50'],
  ['accent', 'bg'],
  ['accent', 'surface'],
  ['on-accent', 'accent'],
  ['on-accent', 'accent-600'],
  ['pour', 'pour-bg'],
  ['contre', 'contre-bg'],
  ['abstention', 'abstention-bg'],
  ['nonvotant', 'nonvotant-bg'],
  ['pour', 'surface'],
  ['contre', 'surface'],
  ['abstention', 'surface'],
  ['nonvotant', 'surface'],
]

describe.each([
  ['clair', 0],
  ['sombre', 1],
])('contraste du texte, thème %s', (_, i) => {
  it.each(PAIRES)('%s sur %s : au moins 4,5:1', (texte, fond) => {
    const t = jetons.get(texte)
    const f = jetons.get(fond)
    expect(t, texte).toBeDefined()
    expect(f, fond).toBeDefined()
    expect(contraste(t![i], f![i])).toBeGreaterThanOrEqual(4.5)
  })
})
