<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import PaginationListe from '../components/PaginationListe.vue'
import EmptyPanel from '../components/EmptyPanel.vue'
import ErrorPanel from '../components/ErrorPanel.vue'
import ScrutinRow from '../components/ScrutinRow.vue'
import SkeletonRows from '../components/SkeletonRows.vue'
import {
  chargerGroupes,
  chargerIndexComplet,
  chargerTexte,
  chargerTextes,
  chargerThemes,
  etiquetteGroupe,
  type FichierTexte,
  type GroupeListe,
  type LigneIndex,
  type TexteListe,
  type Theme,
} from '../data'
import { dateCourte, nombre } from '../format'
import { L } from '../lexique'
import { filtrerParTexte, paginer, trier } from '../search'
import { definirPage } from '../seo'

const TAILLE_PAGE = 25
const COLONNES = [
  { cle: 'pour', titre: L.positions.pour },
  { cle: 'contre', titre: L.positions.contre },
  { cle: 'abstention', titre: L.positions.abstention },
  { cle: 'egalite', titre: L.stats.colEgalite },
  { cle: 'aucun_vote_exprime', titre: L.stats.colAucunVote },
] as const

const route = useRoute()
const id = computed(() => String(route.params.id))

const etat = ref<'chargement' | 'erreur' | 'introuvable' | 'pret'>('chargement')
const texte = shallowRef<{ entree: TexteListe; detail: FichierTexte; lignes: LigneIndex[] } | null>(null)
const numero = computed(() => Number(route.query.page) || 1)

// Les noms ne bloquent jamais la page : sans eux, l'identifiant s'affiche.
const groupes = shallowRef<Map<string, GroupeListe> | null>(null)
void chargerGroupes().then((g) => (groupes.value = g), () => undefined)

// Les thèmes ne bloquent jamais la page.
const libellesThemes = shallowRef<Theme[]>([])
void chargerThemes().then((t) => (libellesThemes.value = t?.themes ?? []), () => undefined)
const themesDuTexte = computed(() =>
  (texte.value?.entree.themes ?? []).flatMap((t) => {
    const theme = libellesThemes.value.find((l) => l.id === t.id)
    return theme ? [{ ...t, libelle: theme.libelle }] : []
  }),
)

async function charger(): Promise<void> {
  const demande = id.value
  etat.value = 'chargement'
  try {
    const entree = (await chargerTextes())?.find((t) => t.id === demande)
    if (!entree) {
      if (demande === id.value) {
        etat.value = 'introuvable'
        definirPage({ titre: L.textes.introuvable, description: L.textes.introuvable, chemin: route.path, indexable: false })
      }
      return
    }
    const [detail, index] = await Promise.all([chargerTexte(demande), chargerIndexComplet()])
    if (demande !== id.value) return
    texte.value = { entree, detail, lignes: trier(filtrerParTexte(index, demande), 'recent') }
    etat.value = 'pret'
    definirPage({ titre: entree.libelle, description: L.seo.texte(entree.libelle), chemin: `/textes/${demande}` })
  } catch {
    if (demande === id.value) etat.value = 'erreur'
  }
}
watch(id, () => void charger(), { immediate: true })

const nomDe = (g: string) => etiquetteGroupe(g, groupes.value)
// Ordre alphabétique : jamais selon un indicateur (charte de neutralité).
const lignesGroupes = computed(() =>
  [...(texte.value?.detail.groupes ?? [])].sort((a, b) => nomDe(a.groupe_id).localeCompare(nomDe(b.groupe_id), 'fr')),
)
const page = computed(() => paginer(texte.value?.lignes ?? [], numero.value, TAILLE_PAGE))
</script>

<template>
  <div class="mx-auto max-w-[1120px] px-5 pt-10 pb-[72px] md:px-10">
    <SkeletonRows
      v-if="etat === 'chargement'"
      :lignes="6"
    />
    <ErrorPanel
      v-else-if="etat === 'erreur'"
      @reessayer="charger"
    />
    <EmptyPanel
      v-else-if="etat === 'introuvable'"
      principal
      :titre="L.textes.introuvable"
    />

    <template v-else-if="texte">
      <div class="mb-6">
        <h1 class="mb-2 text-[22px] leading-snug font-extrabold tracking-tight md:text-[28px]">{{ texte.entree.libelle }}</h1>
        <p class="text-base text-ink-2">
          {{ L.textes.scrutins(nombre(texte.entree.nombre_scrutins)) }} ·
          {{ L.textes.periode(dateCourte(texte.entree.premiere_date), dateCourte(texte.entree.derniere_date)) }}
        </p>
        <ul
          v-if="themesDuTexte.length"
          class="mt-2 flex flex-col gap-1 text-sm"
          :aria-label="L.themes.titre"
        >
          <li
            v-for="t in themesDuTexte"
            :key="t.id"
          >
            <RouterLink :to="{ path: '/scrutins', query: { theme: t.id } }">{{ t.libelle }}</RouterLink>
            <span class="text-ink-3"> · {{ L.themes.origines[t.origine] }}<template v-if="t.motif"> : {{ t.motif }}</template></span>
          </li>
        </ul>
        <p class="mt-1 text-sm text-ink-3">{{ L.textes.note }}</p>
        <div class="mt-3 flex flex-wrap gap-2">
          <RouterLink
            :to="{ path: '/scrutins', query: { texte: id } }"
            class="btn"
          >
            {{ L.textes.voirFiltres }}
          </RouterLink>
          <RouterLink
            :to="{ path: '/statistiques', query: { mode: 'textes', texte: id } }"
            class="btn"
          >
            {{ L.textes.voirStats }}
          </RouterLink>
        </div>
      </div>

      <section
        class="mb-10"
        aria-labelledby="groupes-texte"
      >
        <h2
          id="groupes-texte"
          class="mb-1 text-lg font-bold"
        >
          {{ L.textes.groupes }}
        </h2>
        <p class="mb-3 text-sm text-ink-2">{{ L.stats.positionsNote }} {{ L.stats.ordre }}</p>
        <div
          class="card overflow-x-auto"
          role="group"
          tabindex="0"
          :aria-label="L.textes.groupes"
        >
          <table class="w-full min-w-[760px] text-left text-sm">
            <caption class="sr-only">{{ L.textes.groupes }}</caption>
            <thead class="border-b border-line text-xs font-semibold text-ink-3">
              <tr>
                <th
                  class="px-4 py-3"
                  scope="col"
                >
                  {{ L.stats.colGroupe }}
                </th>
                <th
                  v-for="c in COLONNES"
                  :key="c.cle"
                  class="px-4 py-3 text-right"
                  scope="col"
                >
                  {{ c.titre }}
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-line font-mono">
              <tr
                v-for="g in lignesGroupes"
                :key="g.groupe_id"
              >
                <th
                  class="px-4 py-3 font-sans font-semibold"
                  scope="row"
                >
                  <RouterLink :to="`/groupes/${g.groupe_id}`">{{ nomDe(g.groupe_id) }}</RouterLink>
                </th>
                <td
                  v-for="c in COLONNES"
                  :key="c.cle"
                  class="px-4 py-3 text-right"
                >
                  {{ L.stats.sur(nombre(g.scrutins_par_position_majoritaire[c.cle]), nombre(g.nb_scrutins)) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="scrutins-texte">
        <h2
          id="scrutins-texte"
          class="mb-3 text-lg font-bold"
        >
          {{ L.textes.liste }}
        </h2>
        <div class="grid gap-3">
          <ScrutinRow
            v-for="s in page.items"
            :key="s.id"
            :scrutin="s"
          />
        </div>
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
      </section>
    </template>
  </div>
</template>
