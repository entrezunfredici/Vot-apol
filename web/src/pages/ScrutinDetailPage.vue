<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import EmptyPanel from '../components/EmptyPanel.vue'
import ErrorPanel from '../components/ErrorPanel.vue'
import GroupeRow from '../components/GroupeRow.vue'
import MisesAuPointTable from '../components/MisesAuPointTable.vue'
import TableauGroupes from '../components/TableauGroupes.vue'
import VoteBar from '../components/VoteBar.vue'
import { STYLES_VOTE } from '../components/voteStyles'
import { useAsync } from '../composables/useAsync'
import {
  chargerDeputes,
  chargerGroupes,
  chargerScrutin,
  ErreurChargement,
  type DeputeListe,
  type GroupeListe,
  type Vote,
} from '../data'
import { dateLongue, nombre, pourcentage, titreAffiche } from '../format'
import { L, libelleCategorie, libelleResultat } from '../lexique'
import { definirPage } from '../seo'

const route = useRoute()
const affichage = ref<'cartes' | 'tableau'>('cartes')

// Accepte l'identifiant source (VTANR5L17V489) ou le seul numéro (489).
const identifiant = computed(() => {
  const id = String(route.params.id)
  return /^[1-9]\d*$/.test(id) ? `VTANR5L17V${id}` : id
})

const scrutin = useAsync(() => chargerScrutin(identifiant.value))
watch(identifiant, () => void scrutin.recharger())

// Les noms ne bloquent jamais la page : sans eux, les identifiants s'affichent « libellé non résolu ».
const groupes = shallowRef<Map<string, GroupeListe> | null>(null)
const deputes = shallowRef<Map<string, DeputeListe> | null>(null)
void chargerGroupes().then((g) => (groupes.value = g), () => undefined)
function chargerNomsDeputes(): void {
  if (!deputes.value) void chargerDeputes().then((d) => (deputes.value = d), () => undefined)
}
watch(
  () => scrutin.donnees.value,
  (s) => {
    if (s && (s.mises_au_point.length || s.dysfonctionnements.length)) chargerNomsDeputes()
  },
)

const introuvable = computed(
  () => scrutin.erreur.value instanceof ErreurChargement && scrutin.erreur.value.status === 404,
)

watch([() => scrutin.donnees.value, introuvable], ([s, absent]) => {
  if (absent) {
    definirPage({ titre: L.scrutin.introuvable, description: L.scrutin.introuvableAide, chemin: route.path, indexable: false })
  } else if (s && s.id === identifiant.value) {
    definirPage({
      titre: L.seo.titreScrutin(s.numero, titreAffiche(s.titre)),
      description: L.seo.scrutin(s.numero, dateLongue(s.date), libelleResultat(s.resultat)),
      chemin: `/scrutins/${s.id}`,
    })
  }
})

const votesParRang = computed(() => {
  const par = new Map<number, Vote[]>()
  for (const v of scrutin.donnees.value?.votes ?? []) par.set(v[1], [...(par.get(v[1]) ?? []), v])
  return par
})

const t = computed(() => scrutin.donnees.value?.totaux)
const causes = computed(() => {
  // Causes de non-vote (MG, PSE, PAN) relevées dans la liste nominative. Si elles dépassent le
  // nombre officiel de non-votants (écart connu de la source, ex. scrutin n° 1), on ne les affiche
  // pas : la phrase contredirait le chiffre officiel affiché juste au-dessus.
  const n: Record<string, number> = {}
  for (const v of scrutin.donnees.value?.votes ?? []) if (v[2] === 'non_votant' && v[4]) n[v[4]] = (n[v[4]] ?? 0) + 1
  const total = Object.values(n).reduce((a, b) => a + b, 0)
  return t.value && total <= t.value.non_votants ? Object.entries(n).filter(([, c]) => c > 0) : []
})

// Positions exprimées = pour + contre + abstentions (même définition que pour les groupes).
const exprimes = computed(() => (t.value ? t.value.pour + t.value.contre + t.value.abstentions : 0))

const stats = computed(() => {
  if (!t.value) return []
  const e = exprimes.value
  return [
    { type: 'pour' as const, label: L.scrutin.pour, n: t.value.pour, note: pourcentage(t.value.pour, e), sur: true },
    { type: 'contre' as const, label: L.scrutin.contre, n: t.value.contre, note: pourcentage(t.value.contre, e), sur: true },
    { type: 'abstention' as const, label: L.scrutin.abstentions, n: t.value.abstentions, note: pourcentage(t.value.abstentions, e), sur: true },
    { type: 'non_votant' as const, label: L.scrutin.nonVotants, n: t.value.non_votants, note: null, sur: false },
  ]
})

function infosGroupe(id: string | null): { sigle: string | null; libelle: string | null } {
  const g = id ? groupes.value?.get(id) : undefined
  return { sigle: g?.sigle ?? null, libelle: g?.libelle ?? null }
}
</script>

<template>
  <div class="mx-auto max-w-[760px] px-4 pt-6 pb-[72px] min-[1100px]:max-w-[1360px] min-[1100px]:px-10">
    <RouterLink
      to="/scrutins"
      class="mb-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold"
    >
      ← {{ L.scrutin.retour }}
    </RouterLink>

    <div
      v-if="scrutin.chargement.value"
      class="space-y-4"
      role="status"
    >
      <span class="sr-only">{{ L.etat.chargement }}</span>
      <div class="skeleton h-5 w-64" />
      <div class="skeleton h-8 w-full max-w-2xl" />
      <div class="skeleton h-48 w-full" />
    </div>
    <EmptyPanel
      v-else-if="introuvable"
      principal
      :titre="L.scrutin.introuvable"
      :aide="L.scrutin.introuvableAide"
    />
    <ErrorPanel
      v-else-if="scrutin.erreur.value"
      @reessayer="scrutin.recharger"
    />

    <template v-else-if="scrutin.donnees.value && t">
      <header class="mb-4 min-[1100px]:max-w-[900px]">
        <h1
          class="mb-2 leading-tight font-extrabold tracking-tight"
          :class="titreAffiche(scrutin.donnees.value.titre).length > 140 ? 'text-lg md:text-xl' : 'text-[25px] md:text-[32px]'"
        >
          {{ titreAffiche(scrutin.donnees.value.titre) }}
        </h1>
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-2">
          <time :datetime="scrutin.donnees.value.date">{{ dateLongue(scrutin.donnees.value.date) }}</time>
          <span class="tag">{{ libelleCategorie(scrutin.donnees.value.categorie.valeur) }}</span>
          <span class="font-mono">{{ L.scrutin.numero }} {{ scrutin.donnees.value.numero }}</span>
        </div>
        <p class="mt-1 text-xs text-ink-2">{{ titreAffiche(scrutin.donnees.value.type_vote.libelle) }}</p>
        <p
          v-if="scrutin.donnees.value.categorie.a_verifier"
          class="mt-1 text-xs text-ink-2"
        >
          {{ L.scrutin.natureADeduire }}
        </p>
      </header>

      <!-- À partir de 1100 px : le résultat à gauche, les groupes à droite. -->
      <div class="min-[1100px]:grid min-[1100px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] min-[1100px]:items-start min-[1100px]:gap-8">
        <div>
          <section
            class="card mb-3 rounded-xl p-4 md:p-6"
            aria-labelledby="titre-repartition"
          >
            <p class="mb-3 text-lg leading-snug md:text-xl">
              <strong>{{ libelleResultat(scrutin.donnees.value.resultat) }}.</strong>
              {{ scrutin.donnees.value.categorie.valeur === 'motion_censure' ? L.scrutin.resumeCensure(t.pour) : L.scrutin.resume(t.pour, t.contre, t.abstentions) }}
            </p>
            <h2
              id="titre-repartition"
              class="sr-only"
            >
              {{ L.scrutin.repartitionTitre(nombre(exprimes)) }}
            </h2>
            <VoteBar
              :pour="t.pour"
              :contre="t.contre"
              :abstentions="t.abstentions"
            />
            <dl class="mt-3 flex flex-wrap gap-x-6 gap-y-1">
              <div
                v-for="s in stats"
                :key="s.type"
                class="flex flex-wrap items-baseline gap-x-1.5 text-sm"
              >
                <dt
                  class="font-semibold"
                  :class="STYLES_VOTE[s.type].texte"
                >
                  {{ s.label }}
                </dt>
                <dd class="font-mono">
                  <template v-if="s.sur">{{ L.scrutin.sur(nombre(s.n), nombre(exprimes), s.note) }}</template>
                  <template v-else>{{ nombre(s.n) }} ({{ L.scrutin.horsExprimes }})</template>
                </dd>
              </div>
            </dl>
            <div class="mt-3 text-xs text-ink-2">
              <strong class="text-ink">{{ L.scrutin.sansVoteTitre }}</strong> :
              <template v-if="t.sans_vote_enregistre === null">{{ L.scrutin.sansVoteIndisponible }}</template>
              <template v-else-if="t.sans_vote_enregistre === 0">0.</template>
              <template v-else>{{ L.scrutin.sansVote(nombre(t.sans_vote_enregistre)) }}</template>
            </div>
            <p
              v-if="causes.length"
              class="mt-2 text-xs text-ink-2"
            >
              {{ L.scrutin.parmiNonVotants }}
              <template
                v-for="([code, n], i) in causes"
                :key="code"
              >
                <strong>{{ nombre(n) }}</strong> {{ (n === 1 ? L.scrutin.causesUn[code] : L.scrutin.causes[code]) ?? code }}<template v-if="i < causes.length - 1">, </template>
              </template>.
            </p>
          </section>

          <div class="aide mb-6">
            <details>
              <summary>{{ L.scrutin.differenceQuestion }}</summary>
              <p>{{ L.scrutin.differenceReponse }}</p>
              <p class="text-sm">{{ L.scrutin.nonVotantsNote }}</p>
              <p class="text-sm">
                {{ L.scrutin.positionsNote }}
                {{ L.scrutin.suffragesOfficiels(nombre(t.suffrages_exprimes)) }}
              </p>
            </details>
          </div>
        </div>

        <section
          class="mb-6"
          aria-labelledby="titre-groupes"
        >
          <div class="mb-2 flex flex-wrap items-center justify-between gap-3">
            <h2
              id="titre-groupes"
              class="text-xl font-extrabold"
            >
              {{ L.scrutin.groupesTitre }}
            </h2>
            <div
              class="flex gap-1 rounded-full bg-surface-alt p-1"
              role="group"
              :aria-label="L.scrutin.affichage"
            >
              <button
                v-for="m in (['cartes', 'tableau'] as const)"
                :key="m"
                type="button"
                class="min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold"
                :class="affichage === m ? 'bg-accent text-on-accent' : 'text-accent-600'"
                :aria-pressed="affichage === m"
                @click="affichage = m"
              >
                {{ L.scrutin[m] }}
              </button>
            </div>
          </div>
          <p class="mb-1 text-xs text-ink-2">{{ L.scrutin.groupesNote }}</p>
          <p class="mb-3 text-xs text-ink-2">
            {{ L.scrutin.definition }}
            <RouterLink
              to="/methodologie"
              class="font-semibold"
            >{{ L.nav.methodologie }}</RouterLink>
          </p>
          <p
            v-if="scrutin.donnees.value.groupes.some((g) => g.groupe_id === null)"
            class="card mb-2 px-4 py-3 text-xs text-ink-2"
          >
            {{ L.scrutin.groupeNonIdentifieNote }}
          </p>
          <!-- v-show : les cartes dépliées le restent quand on passe par le tableau. -->
          <div v-show="affichage === 'cartes'">
            <GroupeRow
              v-for="g in scrutin.donnees.value.groupes"
              :key="`${scrutin.donnees.value.id}-${g.rang}`"
              :groupe="g"
              :sigle="infosGroupe(g.groupe_id).sigle"
              :libelle="infosGroupe(g.groupe_id).libelle"
              :votes="votesParRang.get(g.rang) ?? []"
              :mises-au-point="scrutin.donnees.value.mises_au_point.filter((m) => m.groupe_rang === g.rang)"
              :deputes="deputes"
              @ouvrir="chargerNomsDeputes"
            />
          </div>
          <TableauGroupes
            v-if="affichage === 'tableau'"
            :groupes="scrutin.donnees.value.groupes"
            :noms="groupes"
          />
        </section>
      </div>

      <MisesAuPointTable
        v-if="scrutin.donnees.value.mises_au_point.length"
        :titre="L.scrutin.miseAuPointTitre(scrutin.donnees.value.mises_au_point.length)"
        :intro="L.scrutin.miseAuPointIntro"
        :lignes="scrutin.donnees.value.mises_au_point"
        :deputes="deputes"
        :groupes="groupes"
      />
      <MisesAuPointTable
        v-if="scrutin.donnees.value.dysfonctionnements.length"
        :titre="L.scrutin.dysfonctionnementsTitre(scrutin.donnees.value.dysfonctionnements.length)"
        :intro="L.scrutin.dysfonctionnementsIntro"
        :lignes="scrutin.donnees.value.dysfonctionnements"
        :deputes="deputes"
        :groupes="groupes"
      />

      <section class="card flex flex-wrap items-center justify-between gap-6 px-7 py-6">
        <div class="flex flex-wrap gap-7">
          <a
            :href="scrutin.donnees.value.source.lien_officiel"
            class="inline-flex items-center gap-1.5 text-sm font-semibold"
            rel="noopener"
          >
            {{ L.scrutin.sourceOfficielle }} ↗
          </a>
        </div>
        <p class="max-w-md text-xs text-ink-3">{{ L.scrutin.sourceNote }}</p>
        <p class="w-full font-mono text-xs break-all text-ink-3">
          {{ L.scrutin.provenance }} : {{ scrutin.donnees.value.source.fichier }} · SHA-256
          {{ scrutin.donnees.value.source.sha256 }}
        </p>
      </section>
    </template>
  </div>
</template>
