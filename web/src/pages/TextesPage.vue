<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import PaginationListe from '../components/PaginationListe.vue'
import EmptyPanel from '../components/EmptyPanel.vue'
import ErrorPanel from '../components/ErrorPanel.vue'
import SkeletonRows from '../components/SkeletonRows.vue'
import { useAsync } from '../composables/useAsync'
import { chargerTextes } from '../data'
import { dateCourte, nombre } from '../format'
import { L } from '../lexique'
import { chercherTextes, paginer } from '../search'

const TAILLE_PAGE = 25

const textes = useAsync(chargerTextes)
const saisie = ref('')
const route = useRoute()
const router = useRouter()
const numero = computed(() => Number(route.query.page) || 1)
// Une nouvelle recherche repart de la première page.
watch(saisie, () => {
  if (route.query.page) void router.replace({ query: { ...route.query, page: undefined } })
})

const retenus = computed(() => chercherTextes(textes.donnees.value ?? [], saisie.value))
const page = computed(() => paginer(retenus.value, numero.value, TAILLE_PAGE))
</script>

<template>
  <div class="mx-auto max-w-[1120px] px-5 pt-10 pb-[72px] md:px-10">
    <div class="mb-6">
      <h1 class="mb-1.5 text-[25px] leading-tight font-extrabold tracking-tight md:text-[32px]">{{ L.textes.titre }}</h1>
      <p class="max-w-3xl text-base text-ink-2">{{ L.textes.chapeau }}</p>
      <p class="mt-1 max-w-3xl text-sm text-ink-3">{{ L.textes.ordre }}</p>
    </div>

    <SkeletonRows
      v-if="textes.chargement.value"
      :lignes="6"
    />
    <ErrorPanel
      v-else-if="textes.erreur.value"
      @reessayer="textes.recharger"
    />
    <EmptyPanel
      v-else-if="!textes.donnees.value"
      :titre="L.textes.indisponible"
    />

    <template v-else>
      <label
        for="recherche-textes"
        class="sr-only"
      >{{ L.textes.rechercher }}</label>
      <input
        id="recherche-textes"
        v-model="saisie"
        type="search"
        :placeholder="L.textes.rechercher"
        class="mb-4 w-full max-w-[640px] rounded-md border border-line bg-surface px-4 py-2.5 text-sm"
      >
      <p
        class="mb-3 text-sm text-ink-2"
        aria-live="polite"
      >
        {{ L.textes.nombre(nombre(retenus.length)) }}
      </p>

      <EmptyPanel
        v-if="!retenus.length"
        :titre="L.textes.aucun"
      />
      <ul
        v-else
        class="card divide-y divide-line px-5"
      >
        <li
          v-for="t in page.items"
          :key="t.id"
          class="py-4"
        >
          <RouterLink
            :to="`/textes/${t.id}`"
            class="block text-base leading-snug font-semibold text-ink"
          >
            {{ t.libelle }}
          </RouterLink>
          <p class="mt-1 text-xs text-ink-3">
            {{ L.textes.scrutins(nombre(t.nombre_scrutins)) }} ·
            {{ L.textes.periode(dateCourte(t.premiere_date), dateCourte(t.derniere_date)) }}
          </p>
        </li>
      </ul>

      <div
        v-if="page.pages > 1"
        class="mt-4 flex flex-wrap items-center justify-between gap-2.5"
      >
        <p class="text-sm text-ink-2">
          {{ L.scrutins.affichage(nombre(page.de), nombre(page.a), nombre(page.total)) }}
        </p>
        <PaginationListe
          :page="page.page"
          :pages="page.pages"
        />
      </div>
    </template>
  </div>
</template>
