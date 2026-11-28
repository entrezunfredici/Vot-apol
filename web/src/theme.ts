// Thème clair ou sombre. Sans choix du visiteur, celui du système s'applique (CSS `color-scheme`) ;
// un choix est mémorisé dans ce navigateur seulement.
import { ref } from 'vue'

export type Theme = 'light' | 'dark'

const CLE = 'voteapol-theme'

function lire(): Theme | null {
  try {
    const v = localStorage.getItem(CLE)
    return v === 'light' || v === 'dark' ? v : null
  } catch {
    return null // stockage bloqué : on suit le système
  }
}

export const theme = ref<Theme>('light')

export function initialiserTheme(): void {
  const choix = lire()
  const systeme = window.matchMedia('(prefers-color-scheme: dark)')
  theme.value = choix ?? (systeme.matches ? 'dark' : 'light')
  if (choix) document.documentElement.dataset.theme = choix
  systeme.addEventListener('change', (e) => {
    if (!document.documentElement.dataset.theme) theme.value = e.matches ? 'dark' : 'light'
  })
}

export function basculerTheme(): void {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
  document.documentElement.dataset.theme = theme.value
  try {
    localStorage.setItem(CLE, theme.value)
  } catch {
    // le choix vaut pour cette visite
  }
}
