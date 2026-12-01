<script setup lang="ts">
import { ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { URL_CODE_SOURCE } from '../config'
import { L } from '../lexique'
import { basculerTheme } from '../theme'

const route = useRoute()
const router = useRouter()
const menuOuvert = ref(false)
const recherche = ref('')

const liens = [
  { to: '/', label: L.nav.accueil },
  { to: '/scrutins', label: L.nav.scrutins },
  { to: '/groupes', label: L.nav.groupes },
  { to: '/textes', label: L.textes.nav },
  { to: '/comparateur', label: L.nav.comparateur },
  { to: '/statistiques', label: L.nav.statistiques },
  { to: '/methodologie', label: L.nav.methodologie },
]

// Le menu se referme à chaque navigation.
watch(
  () => route.fullPath,
  () => (menuOuvert.value = false),
)

function lancerRecherche(): void {
  const q = recherche.value.trim()
  void router.push({ path: '/scrutins', query: q ? { q } : {} })
  recherche.value = ''
}

function actif(to: string): boolean {
  return to === '/' ? route.path === '/' : route.path === to || route.path.startsWith(`${to}/`)
}
</script>

<template>
  <header class="top-0 z-50 bg-surface md:sticky">
    <a
      href="#contenu"
      class="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded focus:bg-surface focus:p-2"
    >
      {{ L.nav.allerAuContenu }}
    </a>
    <div class="mx-auto flex max-w-[1360px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 md:px-10">
      <RouterLink
        to="/"
        class="flex shrink-0 items-center gap-2.5 text-ink no-underline hover:no-underline"
      >
        <svg
          width="32"
          height="32"
          viewBox="0 0 32 32"
          fill="none"
          stroke="currentColor"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
          class="text-accent"
          aria-hidden="true"
        >
          <rect
            x="4"
            y="4"
            width="24"
            height="24"
            rx="7"
          />
          <path d="m11 16 4 4 7-8" />
        </svg>
        <span class="text-xl font-extrabold tracking-tight">{{ L.marque }}</span>
      </RouterLink>

      <!-- Les deux libellés sont dans la page et le CSS choisit : le HTML pré-rendu, produit en thème
           clair, reste juste chez un visiteur en thème sombre. -->
      <button
        type="button"
        class="btn ml-auto rounded-full"
        @click="basculerTheme"
      >
        <span class="contents sombre:hidden">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
          </svg>
          <span class="sr-only sm:not-sr-only">{{ L.nav.themeSombre }}</span>
        </span>
        <span class="hidden sombre:contents">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <circle
              cx="12"
              cy="12"
              r="4"
            />
            <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5" />
          </svg>
          <span class="sr-only sm:not-sr-only">{{ L.nav.themeClair }}</span>
        </span>
      </button>

      <button
        type="button"
        class="btn px-3 xl:hidden"
        :aria-expanded="menuOuvert"
        aria-controls="navigation"
        :aria-label="menuOuvert ? L.nav.fermerMenu : L.nav.ouvrirMenu"
        @click="menuOuvert = !menuOuvert"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <template v-if="menuOuvert">
            <line
              x1="18"
              y1="6"
              x2="6"
              y2="18"
            />
            <line
              x1="6"
              y1="6"
              x2="18"
              y2="18"
            />
          </template>
          <template v-else>
            <line
              x1="3"
              y1="6"
              x2="21"
              y2="6"
            />
            <line
              x1="3"
              y1="12"
              x2="21"
              y2="12"
            />
            <line
              x1="3"
              y1="18"
              x2="21"
              y2="18"
            />
          </template>
        </svg>
      </button>

      <div
        id="navigation"
        class="w-full flex-col gap-3 xl:flex xl:flex-row-reverse xl:flex-wrap-reverse xl:items-center xl:justify-between"
        :class="menuOuvert ? 'flex' : 'hidden'"
      >
        <nav
          :aria-label="L.nav.principale"
          class="flex flex-col gap-1 xl:order-last xl:flex-row xl:flex-wrap xl:items-center"
        >
          <RouterLink
            v-for="lien in liens"
            :key="lien.to"
            :to="lien.to"
            class="flex min-h-11 items-center rounded-full px-3.5 text-sm font-semibold whitespace-nowrap no-underline hover:bg-surface-alt hover:no-underline"
            :class="actif(lien.to) ? 'bg-surface-alt text-accent-600' : 'text-accent'"
            :aria-current="actif(lien.to) ? 'page' : undefined"
          >
            {{ lien.label }}
          </RouterLink>
        </nav>
        <div class="flex flex-wrap items-center gap-4 xl:min-w-0 xl:flex-nowrap">
          <form
            role="search"
            class="flex min-w-[260px] items-center gap-2 xl:min-w-0 rounded-md border border-line bg-bg px-3 py-2 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent"
            @submit.prevent="lancerRecherche"
          >
            <label
              for="recherche-globale"
              class="sr-only"
            >{{ L.scrutins.recherche }}</label>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              class="shrink-0 text-ink-3"
              aria-hidden="true"
            >
              <circle
                cx="11"
                cy="11"
                r="7"
              />
              <line
                x1="21"
                y1="21"
                x2="16.65"
                y2="16.65"
              />
            </svg>
            <input
              id="recherche-globale"
              v-model="recherche"
              type="search"
              :placeholder="L.scrutins.recherchePlaceholder"
              class="w-full bg-transparent text-sm outline-none"
            >
          </form>
          <a
            :href="URL_CODE_SOURCE"
            class="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-ink-2"
            rel="noopener"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <polyline points="16 18 22 12 16 6" />
              <polyline points="8 6 2 12 8 18" />
            </svg>
            {{ L.nav.codeSource }}
          </a>
        </div>
      </div>
    </div>
  </header>
</template>
