<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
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
const numero = ref(1)
watch(saisie, () => (numero.value = 1))

const retenus = computed(() => chercherTextes(textes.donnees.value ?? [], saisie.value))
const page = computed(() => paginer(retenus.value, numero.value, TAILLE_PAGE))
</script>

<template>
  <div class="mx-auto max-w-[1120px] px-5 pt-10 pb-[72px] md:px-10">
    <div class="mb-6">
      <h1 class="mb-1.5 text-[28px] font-bold">{{ L.textes.titre }}</h1>
      <p class="max-w-3xl text-[15px] text-ink-2">{{ L.textes.chapeau }}</p>
      <p class="mt-1 max-w-3xl text-[13px] text-ink-3">{{ L.textes.ordre }}</p>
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
        class="mb-4 w-full max-w-[640px] rounded-xl border border-line bg-surface px-4 py-2.5 text-sm"
      >
      <p
        class="mb-3 text-[13px] text-ink-2"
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
            class="block text-[15px] leading-snug font-semibold text-ink"
          >
            {{ t.libelle }}
          </RouterLink>
          <p class="mt-1 text-xs text-ink-3">
            {{ L.textes.scrutins(nombre(t.nombre_scrutins)) }} ·
            {{ L.textes.periode(dateCourte(t.premiere_date), dateCourte(t.derniere_date)) }}
          </p>
        </li>
      </ul>

      <nav
        v-if="page.pages > 1"
        :aria-label="L.scrutins.pagination"
        class="mt-4 flex items-center gap-3"
      >
        <button
          type="button"
          class="btn px-2.5"
          :disabled="page.page <= 1"
          :aria-label="L.scrutins.precedent"
          @click="numero = page.page - 1"
        >
          ‹
        </button>
        <span class="text-[13px] text-ink-2">
          {{ L.scrutins.affichage(nombre(page.de), nombre(page.a), nombre(page.total)) }}
        </span>
        <button
          type="button"
          class="btn px-2.5"
          :disabled="page.page >= page.pages"
          :aria-label="L.scrutins.suivant"
          @click="numero = page.page + 1"
        >
          ›
        </button>
      </nav>
    </template>
  </div>
</template>
