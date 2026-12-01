<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import ChoixTexte from '../components/ChoixTexte.vue'
import EmptyPanel from '../components/EmptyPanel.vue'
import ErrorPanel from '../components/ErrorPanel.vue'
import ModeTextes from '../components/ModeTextes.vue'
import SkeletonRows from '../components/SkeletonRows.vue'
import { useAsync } from '../composables/useAsync'
import {
  chargerGroupes,
  chargerStats,
  chargerTexte,
  chargerTextes,
  etiquetteGroupe,
  type Categorie,
  type FichierTexte,
  type GroupeListe,
  type TexteListe,
} from '../data'
import { nombre } from '../format'
import { L, libelleCategorie } from '../lexique'

const route = useRoute()
const router = useRouter()
const stats = useAsync(chargerStats)

// Les noms ne bloquent jamais la page : sans eux, l'identifiant s'affiche.
const groupes = shallowRef<Map<string, GroupeListe> | null>(null)
void chargerGroupes().then((g) => (groupes.value = g), () => undefined)

function libelleSelection(id: string): string {
  if (id === 'toutes') return L.stats.toutes
  const [type, valeur] = id.split(':')
  if (type === 'categorie') return L.stats.categorie(libelleCategorie(valeur as Categorie))
  if (type === 'annee') return L.stats.annee(valeur)
  return id
}

const selections = computed(() => stats.donnees.value?.selections ?? [])
// Deux présentations : sur tous les scrutins (sélections précalculées) ou sur un seul texte.
const textes = shallowRef<TexteListe[] | null>(null)
void chargerTextes().then((t) => (textes.value = t), () => undefined)
const parTexte = computed(() => route.query.mode === 'textes' && textes.value !== null)
const texteId = computed(() => {
  const demande = typeof route.query.texte === 'string' ? route.query.texte : ''
  return textes.value?.some((t) => t.id === demande) ? demande : ''
})
const detail = shallowRef<FichierTexte | null>(null)
const erreurTexte = ref(false)

async function chargerDetail(): Promise<void> {
  const id = texteId.value
  erreurTexte.value = false
  if (!id) return
  try {
    const d = await chargerTexte(id)
    if (id === texteId.value) detail.value = d
  } catch {
    if (id === texteId.value) erreurTexte.value = true
  }
}
watch(texteId, () => void chargerDetail(), { immediate: true })

function changerMode(texte: boolean): void {
  void router.replace({ query: texte ? { mode: 'textes' } : {} })
}
function choisirTexte(id: string): void {
  void router.replace({ query: id ? { mode: 'textes', texte: id } : { mode: 'textes' } })
}

const selectionTousScrutins = computed(() => {
  const demande = typeof route.query.selection === 'string' ? route.query.selection : 'toutes'
  return selections.value.find((s) => s.id === demande) ?? selections.value[0]
})
const choisie = computed(() => {
  if (!parTexte.value) return selectionTousScrutins.value
  const d = detail.value
  if (!d || d.id !== texteId.value) return undefined
  return { id: `texte:${d.id}`, nombre_scrutins: d.scrutins.length, groupes: d.groupes }
})

function choisir(id: string): void {
  void router.replace({ query: id === 'toutes' ? {} : { selection: id } })
}

function nomDe(id: string): string {
  return etiquetteGroupe(id, groupes.value)
}

// Ordre alphabétique : jamais selon un indicateur (charte de neutralité).
const lignes = computed(() =>
  [...(choisie.value?.groupes ?? [])].sort((a, b) => nomDe(a.groupe_id).localeCompare(nomDe(b.groupe_id), 'fr') || a.groupe_id.localeCompare(b.groupe_id)),
)
const exclus = computed(() => lignes.value.reduce((n, g) => n + g.nb_scrutins_exclus_groupe_non_identifie, 0))
</script>

<template>
  <div class="mx-auto max-w-[1360px] px-5 pt-10 pb-[72px] md:px-10">
    <div class="mb-6">
      <h1 class="mb-1.5 text-[25px] leading-tight font-extrabold tracking-tight md:text-[32px]">{{ L.stats.titre }}</h1>
      <p class="max-w-3xl text-base text-ink-2">{{ L.stats.chapeau }}</p>
      <p class="mt-1 max-w-3xl text-sm text-ink-3">{{ L.stats.avertissement }}</p>
    </div>

    <SkeletonRows
      v-if="stats.chargement.value"
      :lignes="4"
    />
    <ErrorPanel
      v-else-if="stats.erreur.value"
      @reessayer="stats.recharger"
    />
    <template v-else>
      <ModeTextes
        v-if="textes"
        :par-texte="parTexte"
        @changer="changerMode"
      />
      <template v-if="parTexte">
        <ChoixTexte
          class="mb-4 max-w-[640px]"
          id-champ="stats-texte"
          :textes="textes!"
          :modele="texteId"
          @choisir="choisirTexte"
        />
        <ErrorPanel
          v-if="erreurTexte"
          @reessayer="chargerDetail"
        />
        <EmptyPanel
          v-else-if="!texteId"
          :titre="L.textes.choisir"
        />
        <SkeletonRows
          v-else-if="!choisie"
          :lignes="4"
        />
        <p
          v-else
          class="mb-4 text-sm text-ink-3"
        >
          {{ L.stats.nombreRetenu(nombre(choisie.nombre_scrutins)) }} · {{ L.textes.note }}
        </p>
      </template>
      <div
        v-else-if="choisie"
        class="mb-4 flex flex-wrap items-end gap-4"
      >
        <div class="max-w-full min-w-0">
          <label
            for="selection"
            class="mb-1 block text-xs font-semibold text-ink-2"
          >{{ L.stats.selection }}</label>
          <select
            id="selection"
            class="btn max-w-full"
            :value="choisie.id"
            @change="choisir(($event.target as HTMLSelectElement).value)"
          >
            <option
              v-for="s in selections"
              :key="s.id"
              :value="s.id"
            >
              {{ libelleSelection(s.id) }}
            </option>
          </select>
        </div>
        <p
          class="text-sm text-ink-2"
          aria-live="polite"
        >
          {{ L.stats.nombreRetenu(nombre(choisie.nombre_scrutins)) }}
          <template v-if="choisie.id !== 'toutes'"> · {{ L.stats.filtreApplique(libelleSelection(choisie.id)) }}</template>
        </p>
      </div>

      <template v-if="choisie">
        <EmptyPanel
          v-if="!lignes.length"
          :titre="L.stats.aucunGroupe"
        />

        <template v-else>
          <section
            class="mb-10"
            aria-labelledby="effectifs"
          >
            <h2
              id="effectifs"
              class="mb-1 text-lg font-bold"
            >
              {{ L.stats.effectifsTitre }}
            </h2>
            <p class="mb-3 text-sm text-ink-2">{{ L.stats.effectifsNote }} {{ L.stats.ordre }}</p>
            <div
              class="card overflow-x-auto"
              role="group"
              tabindex="0"
              :aria-label="L.stats.effectifsTitre"
            >
              <table class="w-full min-w-[860px] text-left text-sm">
                <caption class="sr-only">{{ L.stats.effectifsTitre }}</caption>
                <thead class="border-b border-line text-xs font-semibold tracking-wider text-ink-3 uppercase">
                  <tr>
                    <th
                      class="px-4 py-3"
                      scope="col"
                    >
                      {{ L.stats.colGroupe }}
                    </th>
                    <th
                      class="px-4 py-3 text-right"
                      scope="col"
                    >
                      {{ L.stats.colScrutins }}
                    </th>
                    <th
                      class="px-4 py-3 text-right"
                      scope="col"
                    >
                      {{ L.stats.colMembres }}
                    </th>
                    <th
                      class="px-4 py-3 text-right"
                      scope="col"
                    >
                      {{ L.stats.colPour }}
                    </th>
                    <th
                      class="px-4 py-3 text-right"
                      scope="col"
                    >
                      {{ L.stats.colContre }}
                    </th>
                    <th
                      class="px-4 py-3 text-right"
                      scope="col"
                    >
                      {{ L.stats.colAbstentions }}
                    </th>
                    <th
                      class="px-4 py-3 text-right"
                      scope="col"
                    >
                      {{ L.stats.colNonVotants }}
                    </th>
                    <th
                      class="px-4 py-3 text-right"
                      scope="col"
                    >
                      {{ L.stats.colSansVote }}
                    </th>
                    <th
                      class="px-4 py-3 text-right"
                      scope="col"
                    >
                      {{ L.stats.colPersonnes }}
                    </th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-line font-mono">
                  <tr
                    v-for="g in lignes"
                    :key="g.groupe_id"
                  >
                    <th
                      class="px-4 py-3 font-sans font-semibold"
                      scope="row"
                    >
                      <RouterLink :to="`/groupes/${g.groupe_id}`">{{ nomDe(g.groupe_id) }}</RouterLink>
                    </th>
                    <td class="px-4 py-3 text-right">{{ nombre(g.nb_scrutins) }}</td>
                    <td class="px-4 py-3 text-right">{{ nombre(g.membres_scrutins) }}</td>
                    <td class="px-4 py-3 text-right">{{ nombre(g.pour) }}</td>
                    <td class="px-4 py-3 text-right">{{ nombre(g.contre) }}</td>
                    <td class="px-4 py-3 text-right">{{ nombre(g.abstentions) }}</td>
                    <td class="px-4 py-3 text-right">{{ nombre(g.non_votants) }}</td>
                    <td class="px-4 py-3 text-right">{{ nombre(g.sans_vote_enregistre) }}</td>
                    <td class="px-4 py-3 text-right">{{ nombre(g.personnes_avec_vote) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p
              v-if="exclus > 0"
              class="mt-2 text-xs text-ink-3"
            >
              {{ L.stats.exclus(nombre(exclus)) }}
            </p>
          </section>

          <section
            class="mb-10"
            aria-labelledby="positions"
          >
            <h2
              id="positions"
              class="mb-1 text-lg font-bold"
            >
              {{ L.stats.positionsTitre }}
            </h2>
            <p class="mb-3 text-sm text-ink-2">{{ L.stats.positionsNote }}</p>
            <div
              class="card overflow-x-auto"
              role="group"
              tabindex="0"
              :aria-label="L.stats.positionsTitre"
            >
              <table class="w-full min-w-[760px] text-left text-sm">
                <caption class="sr-only">{{ L.stats.positionsTitre }}</caption>
                <thead class="border-b border-line text-xs font-semibold tracking-wider text-ink-3 uppercase">
                  <tr>
                    <th
                      class="px-4 py-3"
                      scope="col"
                    >
                      {{ L.stats.colGroupe }}
                    </th>
                    <th
                      class="px-4 py-3 text-right"
                      scope="col"
                    >
                      {{ L.stats.colPour }}
                    </th>
                    <th
                      class="px-4 py-3 text-right"
                      scope="col"
                    >
                      {{ L.stats.colContre }}
                    </th>
                    <th
                      class="px-4 py-3 text-right"
                      scope="col"
                    >
                      {{ L.positions.abstention }}
                    </th>
                    <th
                      class="px-4 py-3 text-right"
                      scope="col"
                    >
                      {{ L.stats.colEgalite }}
                    </th>
                    <th
                      class="px-4 py-3 text-right"
                      scope="col"
                    >
                      {{ L.stats.colAucunVote }}
                    </th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-line font-mono">
                  <tr
                    v-for="g in lignes"
                    :key="g.groupe_id"
                  >
                    <th
                      class="px-4 py-3 font-sans font-semibold"
                      scope="row"
                    >
                      {{ nomDe(g.groupe_id) }}
                    </th>
                    <td class="px-4 py-3 text-right">
                      {{ L.stats.sur(nombre(g.scrutins_par_position_majoritaire.pour), nombre(g.nb_scrutins)) }}
                    </td>
                    <td class="px-4 py-3 text-right">
                      {{ L.stats.sur(nombre(g.scrutins_par_position_majoritaire.contre), nombre(g.nb_scrutins)) }}
                    </td>
                    <td class="px-4 py-3 text-right">
                      {{ L.stats.sur(nombre(g.scrutins_par_position_majoritaire.abstention), nombre(g.nb_scrutins)) }}
                    </td>
                    <td class="px-4 py-3 text-right">
                      {{ L.stats.sur(nombre(g.scrutins_par_position_majoritaire.egalite), nombre(g.nb_scrutins)) }}
                    </td>
                    <td class="px-4 py-3 text-right">
                      {{ L.stats.sur(nombre(g.scrutins_par_position_majoritaire.aucun_vote_exprime), nombre(g.nb_scrutins)) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="part">
            <h2
              id="part"
              class="mb-1 text-lg font-bold"
            >
              {{ L.stats.partTitre }}
            </h2>
            <p class="mb-3 text-sm text-ink-2">{{ L.stats.partNote }}</p>
            <div
              class="card overflow-x-auto"
              role="group"
              tabindex="0"
              :aria-label="L.stats.partTitre"
            >
              <table class="w-full min-w-[860px] text-left text-sm">
                <caption class="sr-only">{{ L.stats.partTitre }}</caption>
                <thead class="border-b border-line text-xs font-semibold text-ink-3">
                  <tr>
                    <th
                      class="px-4 py-3 tracking-wider uppercase"
                      scope="col"
                    >
                      {{ L.stats.colGroupe }}
                    </th>
                    <th
                      v-for="(tranche, i) in stats.donnees.value?.libelles_tranches"
                      :key="i"
                      class="px-4 py-3 text-right"
                      scope="col"
                    >
                      {{ tranche }}
                    </th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-line font-mono">
                  <tr
                    v-for="g in lignes"
                    :key="g.groupe_id"
                  >
                    <th
                      class="px-4 py-3 font-sans font-semibold"
                      scope="row"
                    >
                      {{ nomDe(g.groupe_id) }}
                    </th>
                    <td
                      v-for="(n, i) in g.repartition_part_majoritaire"
                      :key="i"
                      class="px-4 py-3 text-right"
                    >
                      {{ L.stats.sur(nombre(n), nombre(g.nb_scrutins)) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </template>
      </template>
    </template>
  </div>
</template>
