// Les pages pré-rendues (scripts/prerendre.mjs) montrent leur contenu tout de suite. L'application se
// monte à côté, masquée, et ne le remplace qu'une fois ses données affichées : pas de clignotement.
const DELAI_MAX_MS = 8000

/** Remplace le contenu figé par l'application, dès qu'elle est prête ou tout de suite si `immediat`. */
export function remplacerPrerendu(fige: HTMLElement, racine: HTMLElement, immediat: boolean): void {
  function montrer(): void {
    fige.remove()
    racine.hidden = false
  }
  // Avec des paramètres (filtres, page 3), le contenu figé ne correspond pas à l'adresse demandée.
  if (immediat) return montrer()

  const observateur = new MutationObserver(() => {
    if (racine.querySelector('main h1, main [role="alert"]') && !racine.querySelector('.skeleton')) terminer()
  })
  const minuteur = setTimeout(terminer, DELAI_MAX_MS)
  function terminer(): void {
    observateur.disconnect()
    clearTimeout(minuteur)
    montrer()
  }
  observateur.observe(racine, { childList: true, subtree: true })
}
