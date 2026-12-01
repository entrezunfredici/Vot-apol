<script setup lang="ts">
import type { GroupeListe, GroupeScrutin } from '../data'
import { nombre } from '../format'
import { L, libellePositionMajoritaire } from '../lexique'
import VoteBadge from './VoteBadge.vue'

// Les mêmes effectifs que les cartes, alignés pour comparer les groupes.
defineProps<{ groupes: GroupeScrutin[]; noms: Map<string, GroupeListe> | null }>()

function nom(g: GroupeScrutin, noms: Map<string, GroupeListe> | null): string {
  if (g.groupe_id === null) return L.scrutin.groupeNonIdentifie
  return noms?.get(g.groupe_id)?.sigle ?? g.groupe_id
}
</script>

<template>
  <div
    class="card overflow-x-auto"
    role="group"
    tabindex="0"
    :aria-label="L.scrutin.groupesTitre"
  >
    <table class="w-full text-sm whitespace-nowrap">
      <caption class="sr-only">{{ L.scrutin.groupesTitre }}</caption>
      <thead class="align-bottom text-xs whitespace-normal text-ink-2">
        <tr>
          <th
            scope="col"
            class="sticky left-0 bg-surface py-2.5 pr-2 pl-4 text-left"
          >
            {{ L.scrutin.colGroupe }}
          </th>
          <th
            scope="col"
            class="px-2 py-2.5 text-left"
          >
            {{ L.scrutin.colMajorite }}
          </th>
          <th
            v-for="titre in [L.scrutin.pour, L.scrutin.contre, L.scrutin.abstentions, L.scrutin.nonVotants, L.scrutin.sansVoteTitre, L.scrutin.colMembres]"
            :key="titre"
            scope="col"
            class="px-2 py-2.5 text-right"
          >
            {{ titre }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="g in groupes"
          :key="g.rang"
          class="border-t border-line"
        >
          <th
            scope="row"
            class="sticky left-0 bg-surface py-2.5 pr-2 pl-4 text-left"
          >
            {{ nom(g, noms) }}
          </th>
          <td class="px-2 py-2.5">
            <VoteBadge
              v-if="g.position_majoritaire && g.position_majoritaire.position !== 'aucune'"
              :type="g.position_majoritaire.position"
              :label="libellePositionMajoritaire(g.position_majoritaire.position)"
              compact
            />
            <span v-else-if="g.position_majoritaire">{{ L.scrutin.pasDePosition }}</span>
            <span v-else>{{ L.scrutin.nonCalculee }}</span>
          </td>
          <td class="px-2 py-2.5 text-right font-mono">{{ nombre(g.pour) }}</td>
          <td class="px-2 py-2.5 text-right font-mono">{{ nombre(g.contre) }}</td>
          <td class="px-2 py-2.5 text-right font-mono">{{ nombre(g.abstentions) }}</td>
          <td class="px-2 py-2.5 text-right font-mono">{{ nombre(g.non_votants) }}</td>
          <td class="px-2 py-2.5 text-right font-mono">{{ g.sans_vote_enregistre === null ? '—' : nombre(g.sans_vote_enregistre) }}</td>
          <td class="px-2 py-2.5 pr-4 text-right font-mono">{{ nombre(g.membres) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
