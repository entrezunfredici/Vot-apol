<script setup lang="ts">
import { RouterLink, useRoute, type RouteLocationRaw } from 'vue-router'
import { L } from '../lexique'
import { numerosDePage } from '../search'

// De vrais liens (les moteurs de recherche les suivent) ; le numéro de page vit dans l'adresse.
defineProps<{ page: number; pages: number }>()
const route = useRoute()

// La page 1 n'a pas de paramètre : une seule adresse pour la même liste.
function vers(n: number): RouteLocationRaw {
  return { path: route.path, query: { ...route.query, page: n > 1 ? String(n) : undefined } }
}
</script>

<template>
  <nav
    v-if="pages > 1"
    :aria-label="L.scrutins.pagination"
    class="flex flex-wrap items-center gap-1.5"
  >
    <!-- aria-current est toujours fourni : RouterLink marquerait sinon tous les liens (il ignore ?page). -->
    <RouterLink
      v-if="page > 1"
      :to="vers(page - 1)"
      replace
      rel="prev"
      class="btn px-2.5 no-underline hover:no-underline"
      :aria-current="undefined"
      :aria-label="L.scrutins.precedent"
    >
      ‹
    </RouterLink>
    <span
      v-else
      class="btn cursor-default px-2.5 opacity-50"
      aria-hidden="true"
    >‹</span>

    <template
      v-for="(n, i) in numerosDePage(page, pages)"
      :key="i"
    >
      <span
        v-if="n === null"
        class="px-1 text-ink-3"
        aria-hidden="true"
      >…</span>
      <RouterLink
        v-else
        :to="vers(n)"
        replace
        class="btn min-w-9 justify-center px-2.5 no-underline hover:no-underline"
        :class="n === page ? 'btn-primary' : ''"
        :aria-current="n === page ? 'page' : undefined"
        :aria-label="L.scrutins.page(n)"
      >
        {{ n }}
      </RouterLink>
    </template>

    <RouterLink
      v-if="page < pages"
      :to="vers(page + 1)"
      replace
      rel="next"
      class="btn px-2.5 no-underline hover:no-underline"
      :aria-current="undefined"
      :aria-label="L.scrutins.suivant"
    >
      ›
    </RouterLink>
    <span
      v-else
      class="btn cursor-default px-2.5 opacity-50"
      aria-hidden="true"
    >›</span>
  </nav>
</template>
