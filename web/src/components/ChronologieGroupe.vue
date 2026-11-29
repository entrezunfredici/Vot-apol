<script setup lang="ts">
import { computed, ref } from 'vue'
import type { LigneGroupe } from '../data'
import { moisCourt, moisLong, nombre } from '../format'
import { L } from '../lexique'
import { parMois, type MoisGroupe } from '../stats/chronologie'
import { STYLES_VOTE } from './voteStyles'

// Un petit histogramme par série, tous à la même échelle : la lecture ne dépend jamais de la seule
// couleur (chaque série a son titre) et les hauteurs se comparent d'un graphique à l'autre.
const props = defineProps<{ lignes: LigneGroupe[] }>()

type Cle = Exclude<keyof MoisGroupe, 'mois'>
const SERIES: { cle: Cle; titre: string; classe: string }[] = [
  { cle: 'total', titre: L.chronologie.total, classe: STYLES_VOTE.resultat.segment },
  { cle: 'pour', titre: L.positions.pour, classe: STYLES_VOTE.pour.segment },
  { cle: 'contre', titre: L.positions.contre, classe: STYLES_VOTE.contre.segment },
  { cle: 'abstention', titre: L.positions.abstention, classe: STYLES_VOTE.abstention.segment },
  { cle: 'aucune', titre: L.chronologie.aucune, classe: STYLES_VOTE.resultat.segment },
]

const mois = computed(() => parMois(props.lignes))
const maximum = computed(() => Math.max(1, ...mois.value.map((m) => m.total)))

const survol = ref<string | null>(null)
const choisi = computed(() => mois.value.find((m) => m.mois === survol.value))

// Au clavier, les flèches parcourent les mois : même lecture qu'au survol ou au toucher.
const rang = computed(() => {
  const i = mois.value.findIndex((m) => m.mois === survol.value)
  return i < 0 ? mois.value.length - 1 : i
})

function aller(i: number): void {
  survol.value = mois.value[Math.min(Math.max(i, 0), mois.value.length - 1)].mois
}

function hauteur(n: number): string {
  return `${(n / maximum.value) * 100}%`
}
function detail(m: MoisGroupe): string {
  return `${moisLong(m.mois)} — ${SERIES.map((s) => `${s.titre} : ${nombre(m[s.cle])}`).join(' · ')}`
}
</script>

<template>
  <div class="card p-4">
    <p class="mb-3 min-h-12 text-xs text-ink-2 sm:min-h-8">
      {{ choisi ? detail(choisi) : L.chronologie.aide(nombre(maximum)) }}
    </p>

    <div class="grid gap-x-6 gap-y-5 md:grid-cols-2">
      <figure
        v-for="s in SERIES"
        :key="s.cle"
        :class="s.cle === 'total' ? 'md:col-span-2' : ''"
      >
        <figcaption class="mb-1.5 text-[13px] font-bold">{{ s.titre }}</figcaption>
        <div class="flex gap-1.5">
          <div class="flex w-8 flex-col justify-between text-right font-mono text-[10px] leading-none text-ink-3">
            <span>{{ nombre(maximum) }}</span>
            <span>0</span>
          </div>
          <div
            class="flex h-20 min-w-0 flex-1 items-stretch gap-0.5 border-t border-b border-line"
            role="slider"
            tabindex="0"
            :aria-label="s.titre"
            :aria-valuemin="1"
            :aria-valuemax="mois.length"
            :aria-valuenow="rang + 1"
            :aria-valuetext="detail(mois[rang])"
            @focus="aller(rang)"
            @blur="survol = null"
            @keydown.left.prevent="aller(rang - 1)"
            @keydown.right.prevent="aller(rang + 1)"
            @keydown.home.prevent="aller(0)"
            @keydown.end.prevent="aller(mois.length - 1)"
            @pointerleave="survol = null"
          >
            <div
              v-for="m in mois"
              :key="m.mois"
              class="flex min-w-0 flex-1 items-end"
              :class="survol === m.mois ? 'bg-surface-alt' : ''"
              @pointerenter="survol = m.mois"
              @pointerdown="survol = m.mois"
            >
              <div
                v-if="m[s.cle]"
                class="min-h-px w-full rounded-t-[3px]"
                :class="s.classe"
                :style="{ height: hauteur(m[s.cle]) }"
              />
            </div>
          </div>
        </div>
        <div class="mt-1 flex justify-between pl-[38px] text-[10px] text-ink-3">
          <span>{{ moisCourt(mois[0].mois) }}</span>
          <span>{{ moisCourt(mois[mois.length - 1].mois) }}</span>
        </div>
      </figure>
    </div>

    <details class="mt-4">
      <summary class="cursor-pointer text-[13px] font-semibold text-accent">{{ L.chronologie.tableau }}</summary>
      <div class="mt-3 max-h-80 overflow-auto">
        <table class="w-full min-w-[560px] text-sm">
          <caption class="sr-only">{{ L.chronologie.titre }}</caption>
          <thead class="border-b border-line text-xs text-ink-3">
            <tr>
              <th
                class="py-2 text-left"
                scope="col"
              >
                {{ L.chronologie.colMois }}
              </th>
              <th
                v-for="s in SERIES"
                :key="s.cle"
                class="px-2 py-2 text-right"
                scope="col"
              >
                {{ s.titre }}
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr
              v-for="m in mois"
              :key="m.mois"
            >
              <th
                class="py-1.5 text-left font-normal"
                scope="row"
              >
                {{ moisLong(m.mois) }}
              </th>
              <td
                v-for="s in SERIES"
                :key="s.cle"
                class="px-2 py-1.5 text-right font-mono"
              >
                {{ nombre(m[s.cle]) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
  </div>
</template>
