<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter, type LocationQueryRaw } from 'vue-router'
import PaginationListe from '../components/PaginationListe.vue'
import ChoixTexte from '../components/ChoixTexte.vue'
import EmptyPanel from '../components/EmptyPanel.vue'
import ErrorPanel from '../components/ErrorPanel.vue'
import ScrutinRow from '../components/ScrutinRow.vue'
import SkeletonRows from '../components/SkeletonRows.vue'
import { useAsync } from '../composables/useAsync'
import {
  chargerGroupe,
  chargerGroupes,
  chargerIndexComplet,
  chargerTextes,
  chargerThemes,
  etiquetteGroupe,
  type Categorie,
  type GroupeListe,
  type LigneGroupe,
  type PositionMajoritaireValeur,
  type Resultat,
  type TexteListe,
  type Theme,
} from '../data'
import { nombre } from '../format'
import { L, libelleCategorie, libelleResultat } from '../lexique'
import {
  appliquerFiltres,
  compterFiltresActifs,
  creerRecherche,
  filtrerParGroupe,
  filtrerParTexte,
  filtrerParTheme,
  paginer,
  trier,
  type Filtres,
  type Recherche,
  type Tri,
} from '../search'

const TAILLE_PAGE = 25
const CATEGORIES: Categorie[] = [
  'texte_ensemble',
  'article',
  'amendement',
  'sous_amendement',
  'motion_censure',
  'motion_rejet',
  'autre_motion',
  'procedure',
  'declaration_gouvernement',
  'partie_loi_finances',
  'autre',
  'indetermine',
]
const RESULTATS: Resultat[] = ['adopte', 'rejete']
const TRIS: Tri[] = ['recent', 'ancien', 'numero']
const POSITIONS: PositionMajoritaireValeur[] = ['pour', 'contre', 'abstention', 'aucune']

const route = useRoute()
const router = useRouter()
const index = useAsync(chargerIndexComplet)
const recherche = shallowRef<Recherche | null>(null)
const filtresMobileOuverts = ref(false)
const boutonFiltres = ref<{ focus(): void; scrollIntoView(options: { block: 'center' }): void } | null>(null)

// Petit écran : refermer le panneau ramène au bouton, la liste est juste en dessous.
function fermerFiltres(): void {
  filtresMobileOuverts.value = false
  boutonFiltres.value?.focus()
  boutonFiltres.value?.scrollIntoView({ block: 'center' })
}

watch(
  () => index.donnees.value,
  (lignes) => {
    recherche.value = lignes ? creerRecherche(lignes) : null
  },
  { immediate: true },
)

// --- État dans l'adresse : une recherche filtrée se partage par son lien --------------------------

function texte(cle: string): string {
  const v = route.query[cle]
  return typeof v === 'string' ? v : ''
}
function liste<T extends string>(cle: string, permis: readonly T[]): T[] {
  return texte(cle)
    .split(',')
    .filter((v): v is T => (permis as readonly string[]).includes(v))
}

const requete = computed(() => texte('q'))
const filtres = computed<Filtres>(() => ({
  dateDebut: texte('du') || undefined,
  dateFin: texte('au') || undefined,
  categories: liste('nature', CATEGORIES),
  resultats: liste('resultat', RESULTATS),
}))
const tri = computed<Tri>(() => (TRIS as string[]).includes(texte('tri')) ? (texte('tri') as Tri) : 'recent')
const pageDemandee = computed(() => Number(texte('page')) || 1)

function maj(patch: Record<string, string | undefined>, garderPage = false): void {
  const query: LocationQueryRaw = { ...route.query, ...patch }
  if (!garderPage) delete query.page
  for (const cle of Object.keys(query)) if (!query[cle]) delete query[cle]
  void router.replace({ query })
}

function basculer<T extends string>(cle: string, courantes: T[], valeur: T): void {
  const suivantes = courantes.includes(valeur) ? courantes.filter((v) => v !== valeur) : [...courantes, valeur]
  maj({ [cle]: suivantes.join(',') })
}

// Saisie avec délai : la liste ne se recalcule pas à chaque frappe.
const saisie = ref(requete.value)
let minuteur: ReturnType<typeof setTimeout> | undefined
watch(saisie, (valeur) => {
  clearTimeout(minuteur)
  minuteur = setTimeout(() => maj({ q: valeur.trim() }), 200)
})
watch(requete, (valeur) => {
  if (valeur !== saisie.value.trim()) saisie.value = valeur
})
onBeforeUnmount(() => clearTimeout(minuteur))

function reinitialiser(): void {
  saisie.value = ''
  void router.replace({ query: {} })
}

// --- Filtre par groupe : l'index ne porte pas les groupes, on lit l'historique du groupe choisi ----

// La liste des groupes ne bloque jamais la page : sans elle, le filtre n'est pas proposé.
const groupes = shallowRef<Map<string, GroupeListe> | null>(null)
void chargerGroupes().then((g) => (groupes.value = g), () => undefined)

const groupeChoisi = computed(() => (groupes.value?.has(texte('groupe')) ? texte('groupe') : ''))
const positionGroupe = computed(() =>
  (POSITIONS as string[]).includes(texte('position')) ? (texte('position') as PositionMajoritaireValeur) : undefined,
)
const historique = shallowRef<{ id: string; lignes: LigneGroupe[] } | null>(null)
const erreurGroupe = ref(false)

async function chargerHistorique(): Promise<void> {
  const id = groupeChoisi.value
  erreurGroupe.value = false
  if (!id) return
  try {
    const g = await chargerGroupe(id)
    if (id === groupeChoisi.value) historique.value = { id, lignes: g.lignes }
  } catch {
    if (id === groupeChoisi.value) erreurGroupe.value = true
  }
}
watch(groupeChoisi, () => void chargerHistorique(), { immediate: true })

// Tant que l'historique demandé n'est pas là, on n'affiche jamais la liste non filtrée à sa place.
const attenteGroupe = computed(
  () => (texte('groupe') !== '' && !groupes.value) || (groupeChoisi.value !== '' && historique.value?.id !== groupeChoisi.value),
)

function libellePosition(p: PositionMajoritaireValeur): string {
  return p === 'aucune' ? L.chronologie.aucune : L.positions[p]
}

// --- Filtre par texte -------------------------------------------------------------------------------

// Sans la liste (données antérieures, panne), le filtre n'est simplement pas proposé.
const textes = shallowRef<TexteListe[] | null>(null)
const textesCharges = ref(false)
void chargerTextes()
  .then((t) => (textes.value = t), () => undefined)
  .finally(() => (textesCharges.value = true))

const texteChoisi = computed(() => (textes.value?.some((t) => t.id === texte('texte')) ? texte('texte') : ''))
// Même règle que pour le groupe : pas de liste non filtrée à la place de la liste demandée.
const attenteTexte = computed(() => texte('texte') !== '' && !textesCharges.value)

// --- Filtre par thème --------------------------------------------------------------------------------

// Même principe : sans thèmes publiés, pas de filtre ; jamais de liste non filtrée à sa place.
const themes = shallowRef<{ themes: Theme[]; textes: TexteListe[] } | null>(null)
const themesCharges = ref(false)
void chargerThemes()
  .then((t) => (themes.value = t), () => undefined)
  .finally(() => (themesCharges.value = true))

const themeChoisi = computed(() => (themes.value?.themes.some((t) => t.id === texte('theme')) ? texte('theme') : ''))
const attenteTheme = computed(() => texte('theme') !== '' && !themesCharges.value)

// --- Résultats ----------------------------------------------------------------------------------------

const lignes = computed(() => index.donnees.value ?? [])
const trouves = computed(() => {
  const ids = recherche.value?.chercher(requete.value) ?? null
  return ids ? lignes.value.filter((l) => ids.has(l.id)) : lignes.value
})
const retenus = computed(() => {
  let l = appliquerFiltres(trouves.value, filtres.value)
  if (groupeChoisi.value && historique.value?.id === groupeChoisi.value) {
    l = filtrerParGroupe(l, historique.value.lignes, positionGroupe.value)
  }
  if (texteChoisi.value) l = filtrerParTexte(l, texteChoisi.value)
  if (themeChoisi.value && themes.value) l = filtrerParTheme(l, themes.value.textes, themeChoisi.value)
  return trier(l, tri.value)
})
const page = computed(() => paginer(retenus.value, pageDemandee.value, TAILLE_PAGE))
const nbFiltres = computed(() => compterFiltresActifs(filtres.value) + (groupeChoisi.value ? 1 : 0) + (texteChoisi.value ? 1 : 0) + (themeChoisi.value ? 1 : 0))
const effectifs = computed(() => {
  const n = new Map<Categorie, number>()
  for (const l of lignes.value) n.set(l.categorie.valeur, (n.get(l.categorie.valeur) ?? 0) + 1)
  return n
})
const categoriesPresentes = computed(() => CATEGORIES.filter((c) => effectifs.value.has(c)))
const filtreOuRecherche = computed(() => nbFiltres.value > 0 || requete.value.trim() !== '')
</script>

<template>
  <div class="mx-auto max-w-[1360px] px-5 pt-10 pb-[72px] md:px-10">
    <div class="mb-6">
      <h1 class="mb-1.5 text-[25px] leading-tight font-extrabold tracking-tight md:text-[32px]">{{ L.scrutins.titre }}</h1>
      <p
        v-if="index.donnees.value"
        class="text-base text-ink-2"
      >
        {{ L.scrutins.chapeau(nombre(index.donnees.value.length)) }}
      </p>
    </div>

    <form
      role="search"
      class="mb-5 flex max-w-[640px] gap-2 rounded-md border border-line bg-surface py-1.5 pr-2 pl-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent"
      @submit.prevent
    >
      <label
        for="recherche-scrutins"
        class="sr-only"
      >{{ L.scrutins.recherche }}</label>
      <input
        id="recherche-scrutins"
        v-model="saisie"
        type="search"
        :placeholder="L.scrutins.recherchePlaceholder"
        class="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none"
      >
    </form>

    <ErrorPanel
      v-if="index.erreur.value"
      @reessayer="index.recharger"
    />

    <div
      v-else
      class="flex flex-col gap-4 min-[880px]:flex-row min-[880px]:items-start min-[880px]:gap-7"
    >
      <button
        ref="boutonFiltres"
        type="button"
        class="btn w-full min-[880px]:hidden"
        :aria-expanded="filtresMobileOuverts"
        aria-controls="filtres"
        @click="filtresMobileOuverts = !filtresMobileOuverts"
      >
        {{ L.scrutins.filtres }}<template v-if="nbFiltres"> ({{ nbFiltres }})</template>
      </button>

      <aside
        id="filtres"
        class="card w-full shrink-0 px-5 py-1 min-[880px]:block min-[880px]:w-[280px]"
        :class="filtresMobileOuverts ? 'block' : 'hidden'"
        :aria-label="L.scrutins.filtres"
      >
        <div class="flex items-center justify-between pt-4 pb-3">
          <h2 class="text-sm font-bold">{{ L.scrutins.filtres }}</h2>
          <button
            type="button"
            class="btn px-2.5 py-1 text-xs"
            @click="reinitialiser"
          >
            {{ L.scrutins.reinitialiser }}
          </button>
        </div>

        <fieldset class="min-w-0 border-t border-line py-3">
          <legend class="float-left mb-2 w-full text-sm font-bold">{{ L.scrutins.categorie }}</legend>
          <div class="clear-both">
            <label
              v-for="c in categoriesPresentes"
              :key="c"
              class="flex cursor-pointer items-center gap-2 py-1 text-sm"
            >
              <input
                type="checkbox"
                :checked="filtres.categories.includes(c)"
                @change="basculer('nature', filtres.categories, c)"
              >
              <span class="flex-1">{{ libelleCategorie(c) }}</span>
              <span class="font-mono text-xs text-ink-3">{{ nombre(effectifs.get(c) ?? 0) }}</span>
            </label>
            <p class="mt-2 text-xs text-ink-3">{{ L.scrutins.categorieNote }}</p>
          </div>
        </fieldset>

        <div
          v-if="themes"
          class="min-w-0 border-t border-line py-3"
        >
          <label class="block text-xs font-semibold text-ink-2">
            {{ L.themes.champ }}
            <select
              class="mt-1 w-full min-w-0 rounded-md border border-line bg-surface px-1.5 py-1.5 text-xs font-normal"
              :value="themeChoisi"
              @change="maj({ theme: ($event.target as HTMLSelectElement).value })"
            >
              <option value="">{{ L.themes.tous }}</option>
              <option
                v-for="t in themes.themes"
                :key="t.id"
                :value="t.id"
              >
                {{ t.libelle }}
              </option>
            </select>
          </label>
          <p class="mt-1.5 text-xs text-ink-3">{{ L.themes.note }}</p>
        </div>

        <div
          v-if="textes"
          class="border-t border-line py-3"
        >
          <ChoixTexte
            id-champ="filtre-texte"
            :textes="textes"
            :modele="texteChoisi"
            @choisir="maj({ texte: $event })"
          />
        </div>

        <fieldset
          v-if="groupes"
          class="min-w-0 border-t border-line py-3"
        >
          <legend class="float-left mb-2 w-full text-sm font-bold">{{ L.filtreGroupe.titre }}</legend>
          <div class="clear-both space-y-2">
            <label class="block text-xs text-ink-2">
              {{ L.filtreGroupe.groupe }}
              <select
                class="mt-1 w-full min-w-0 rounded-md border border-line bg-surface px-1.5 py-1.5 text-xs"
                :value="groupeChoisi"
                @change="maj({ groupe: ($event.target as HTMLSelectElement).value, position: undefined })"
              >
                <option value="">{{ L.filtreGroupe.tous }}</option>
                <option
                  v-for="g in groupes.values()"
                  :key="g.id"
                  :value="g.id"
                >
                  {{ etiquetteGroupe(g.id, groupes) }}
                </option>
              </select>
            </label>
            <label class="block text-xs text-ink-2">
              {{ L.filtreGroupe.position }}
              <select
                class="mt-1 w-full min-w-0 rounded-md border border-line bg-surface px-1.5 py-1.5 text-xs"
                :value="positionGroupe ?? ''"
                :disabled="!groupeChoisi"
                @change="maj({ position: ($event.target as HTMLSelectElement).value })"
              >
                <option value="">{{ L.filtreGroupe.toutes }}</option>
                <option
                  v-for="p in POSITIONS"
                  :key="p"
                  :value="p"
                >
                  {{ libellePosition(p) }}
                </option>
              </select>
            </label>
            <p class="text-xs text-ink-3">{{ L.filtreGroupe.note }}</p>
          </div>
        </fieldset>

        <fieldset class="min-w-0 border-t border-line py-3">
          <legend class="float-left mb-2 w-full text-sm font-bold">{{ L.scrutins.periode }}</legend>
          <div class="clear-both space-y-2">
            <label class="block text-xs text-ink-2">
              {{ L.scrutins.du }}
              <input
                type="date"
                class="mt-1 w-full min-w-0 rounded-md border border-line px-1.5 py-1.5 text-xs"
                :value="filtres.dateDebut ?? ''"
                @change="maj({ du: ($event.target as HTMLInputElement).value })"
              >
            </label>
            <label class="block text-xs text-ink-2">
              {{ L.scrutins.au }}
              <input
                type="date"
                class="mt-1 w-full min-w-0 rounded-md border border-line px-1.5 py-1.5 text-xs"
                :value="filtres.dateFin ?? ''"
                @change="maj({ au: ($event.target as HTMLInputElement).value })"
              >
            </label>
          </div>
        </fieldset>

        <fieldset class="min-w-0 border-t border-line py-3">
          <legend class="float-left mb-2 w-full text-sm font-bold">{{ L.scrutins.resultat }}</legend>
          <div class="clear-both">
            <label
              v-for="r in RESULTATS"
              :key="r"
              class="flex cursor-pointer items-center gap-2 py-1 text-sm"
            >
              <input
                type="checkbox"
                :checked="filtres.resultats.includes(r)"
                @change="basculer('resultat', filtres.resultats, r)"
              >
              {{ libelleResultat(r) }}
            </label>
          </div>
        </fieldset>

        <div class="border-t border-line py-3 text-sm">
          <span class="font-bold">{{ L.scrutins.legislature }}</span>
          <p class="mt-1 text-ink-2">{{ L.scrutins.legislatureValeur }}</p>
        </div>
        <div class="border-t border-line py-3 min-[880px]:hidden">
          <button
            type="button"
            class="btn btn-primary w-full"
            @click="fermerFiltres"
          >
            {{ L.scrutins.voirResultats(nombre(retenus.length)) }}
          </button>
        </div>
      </aside>

      <section
        class="min-w-0 min-[880px]:flex-1"
      >
        <div class="mb-3.5 flex flex-wrap items-center justify-between gap-3">
          <p
            class="text-sm text-ink-2"
            role="status"
          >
            <template v-if="!index.chargement.value && !attenteGroupe && !attenteTexte && !attenteTheme">
              {{ L.scrutins.nombreRetenu(nombre(retenus.length), nombre(lignes.length)) }}<template v-if="nbFiltres">
                · {{ L.scrutins.filtresActifs(nbFiltres) }}
              </template>
            </template>
          </p>
          <label class="ml-auto flex items-center gap-2 text-sm text-ink-2">
            {{ L.scrutins.trier }}
            <select
              class="rounded-md border border-line bg-surface px-2.5 py-1.5 text-sm text-ink"
              :value="tri"
              @change="maj({ tri: ($event.target as HTMLSelectElement).value === 'recent' ? '' : ($event.target as HTMLSelectElement).value })"
            >
              <option value="recent">{{ L.scrutins.triRecent }}</option>
              <option value="ancien">{{ L.scrutins.triAncien }}</option>
              <option value="numero">{{ L.scrutins.triNumero }}</option>
            </select>
          </label>
        </div>

        <ErrorPanel
          v-if="erreurGroupe"
          @reessayer="chargerHistorique"
        />
        <SkeletonRows
          v-else-if="index.chargement.value || attenteGroupe || attenteTexte || attenteTheme"
          :lignes="8"
        />
        <EmptyPanel
          v-else-if="retenus.length === 0"
          :titre="L.scrutins.aucun"
          :aide="L.scrutins.aucunAide"
        >
          <button
            v-if="filtreOuRecherche"
            type="button"
            class="btn mt-4"
            @click="reinitialiser"
          >
            {{ L.scrutins.reinitialiser }}
          </button>
        </EmptyPanel>
        <template v-else>
          <div class="grid gap-3">
            <ScrutinRow
              v-for="s in page.items"
              :key="s.id"
              :scrutin="s"
            />
          </div>
          <div class="mt-5 flex flex-wrap items-center justify-between gap-2.5">
            <p class="text-sm text-ink-2">{{ L.scrutins.affichage(nombre(page.de), nombre(page.a), nombre(page.total)) }}</p>
            <PaginationListe
              v-if="page.pages > 1"
              :page="page.page"
              :pages="page.pages"
            />
            <p
              v-else
              class="text-sm text-ink-3"
            >
              {{ L.scrutins.finListe }}
            </p>
          </div>
        </template>
      </section>
    </div>
  </div>
</template>
