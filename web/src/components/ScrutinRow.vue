<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { LigneIndex } from '../data'
import { dateCourte, titreAffiche } from '../format'
import { L, libelleCategorie, libelleResultat } from '../lexique'
import VoteBadge from './VoteBadge.vue'

defineProps<{ scrutin: LigneIndex }>()
</script>

<template>
  <article class="card relative border-2 border-transparent px-5 py-4 hover:border-accent">
    <h3 class="mb-2 text-base leading-snug font-semibold">
      <RouterLink
        :to="`/scrutins/${scrutin.id}`"
        class="text-ink no-underline after:absolute after:inset-0 hover:text-ink hover:no-underline"
      >
        {{ titreAffiche(scrutin.titre) }}
      </RouterLink>
    </h3>
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-ink-2">
      <VoteBadge
        type="resultat"
        :label="libelleResultat(scrutin.resultat)"
      />
      <time :datetime="scrutin.date">{{ dateCourte(scrutin.date) }}</time>
      <span>{{ libelleCategorie(scrutin.categorie.valeur) }}</span>
      <span class="font-mono">{{ L.scrutins.numero }} {{ scrutin.numero }}</span>
    </div>
  </article>
</template>
