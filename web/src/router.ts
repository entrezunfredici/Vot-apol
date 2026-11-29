import { nextTick } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import { L } from './lexique'
import { definirPage, pageDeListe } from './seo'

// Les pages sont chargées à la demande : le premier chargement reste léger sur mobile.
export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: () => import('./pages/AccueilPage.vue'), meta: { titre: L.nav.accueil, description: L.seo.accueil } },
    { path: '/scrutins', component: () => import('./pages/ScrutinsPage.vue'), meta: { titre: L.nav.scrutins, description: L.seo.scrutins } },
    { path: '/scrutins/:id', component: () => import('./pages/ScrutinDetailPage.vue'), meta: { titre: L.nav.scrutins, description: L.seo.scrutins } },
    { path: '/groupes', component: () => import('./pages/GroupesPage.vue'), meta: { titre: L.nav.groupes, description: L.seo.groupes } },
    { path: '/groupes/:id', component: () => import('./pages/GroupeDetailPage.vue'), meta: { titre: L.nav.groupes, description: L.seo.groupes } },
    { path: '/textes', component: () => import('./pages/TextesPage.vue'), meta: { titre: L.textes.nav, description: L.seo.textes } },
    { path: '/textes/:id', component: () => import('./pages/TextePage.vue'), meta: { titre: L.textes.nav, description: L.seo.textes } },
    { path: '/comparateur', component: () => import('./pages/ComparateurPage.vue'), meta: { titre: L.nav.comparateur, description: L.seo.comparateur } },
    { path: '/statistiques', component: () => import('./pages/StatistiquesPage.vue'), meta: { titre: L.nav.statistiques, description: L.seo.statistiques } },
    { path: '/methodologie', component: () => import('./pages/MethodologiePage.vue'), meta: { titre: L.nav.methodologie, description: L.seo.methodologie } },
    { path: '/qualite', component: () => import('./pages/QualitePage.vue'), meta: { titre: L.nav.qualite, description: L.seo.qualite } },
    { path: '/accessibilite', component: () => import('./pages/AccessibilitePage.vue'), meta: { titre: L.accessibilite.titre, description: L.seo.accessibilite } },
    { path: '/:autre(.*)*', component: () => import('./pages/IntrouvablePage.vue'), meta: { titre: L.etat.introuvableTitre, description: L.etat.introuvableAide, indexable: false } },
  ],
  scrollBehavior: (to, from, saved) => saved ?? (to.path === from.path ? false : { top: 0 }),
})

router.afterEach((to, from) => {
  const premiere = from.matched.length === 0
  const memePage = !premiere && to.path === from.path
  // La liste des scrutins a une adresse de référence par page ; ailleurs, les paramètres (filtres,
  // pagination, ancre) ne changent pas de page.
  const liste = to.path === '/scrutins'
  if (memePage && !liste) return
  const page = liste ? pageDeListe(to.fullPath) : 1
  const titre = String(to.meta.titre ?? '')
  // Les pages de détail précisent ensuite titre et description d'après les données chargées.
  definirPage({
    titre: page > 1 ? L.seo.titrePage(titre, page) : titre,
    description: String(to.meta.description ?? ''),
    chemin: liste ? to.fullPath : to.path,
    indexable: to.meta.indexable !== false,
  })
  // Navigation sans rechargement : le focus revient au contenu, comme après un chargement de page.
  if (!premiere && !memePage) void nextTick(() => document.getElementById('contenu')?.focus({ preventScroll: true }))
})
