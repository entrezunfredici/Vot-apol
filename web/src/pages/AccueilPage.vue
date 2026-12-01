<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import ErrorPanel from '../components/ErrorPanel.vue'
import KpiCard from '../components/KpiCard.vue'
import ScrutinRow from '../components/ScrutinRow.vue'
import SkeletonRows from '../components/SkeletonRows.vue'
import { useAsync } from '../composables/useAsync'
import { chargerDerniersScrutins, chargerMeta } from '../data'
import { dateEtHeure, nombre, periode } from '../format'
import { L } from '../lexique'

const router = useRouter()
const requete = ref('')

// Indicateurs : toujours lus dans meta.json, jamais codés en dur (CONVENTIONS, règles front).
const meta = useAsync(chargerMeta)
const derniers = useAsync(() => chargerDerniersScrutins(5))

function rechercher(): void {
  const q = requete.value.trim()
  void router.push({ path: '/scrutins', query: q ? { q } : {} })
}
</script>

<template>
  <!-- Une colonne ; à partir de 1100 px, les votes récents à gauche et les repères à droite. -->
  <div class="mx-auto max-w-[760px] pb-[72px] min-[1100px]:grid min-[1100px]:max-w-[1360px] min-[1100px]:grid-cols-[minmax(0,1fr)_minmax(0,440px)] min-[1100px]:items-start min-[1100px]:px-6">
    <section class="px-4 pt-8 md:pt-14 min-[1100px]:col-span-2 min-[1100px]:max-w-[760px]">
      <h1 class="mb-3 text-[28px] leading-tight font-extrabold tracking-tight md:text-4xl">
        {{ L.accueil.titre }}
      </h1>
      <p class="mb-6 text-ink-2">{{ L.accueil.intro }}</p>
      <form
        role="search"
        @submit.prevent="rechercher"
      >
        <label
          for="recherche-accueil"
          class="mb-2 block font-semibold"
        >{{ L.accueil.question }}</label>
        <div class="flex flex-wrap gap-2.5">
          <input
            id="recherche-accueil"
            v-model="requete"
            type="search"
            :placeholder="L.accueil.recherchePlaceholder"
            class="min-h-14 min-w-0 flex-[1_1_240px] rounded-md border-2 border-accent bg-surface px-4"
          >
          <button
            type="submit"
            class="btn btn-primary min-h-14 w-full px-6 sm:w-auto"
          >
            {{ L.accueil.rechercher }}
          </button>
        </div>
      </form>
    </section>

    <section class="px-4 pt-6">
      <div class="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 class="text-xl font-extrabold">{{ L.accueil.derniers }}</h2>
        <RouterLink
          to="/scrutins"
          class="text-sm font-semibold"
        >{{ L.accueil.voirTous }} →</RouterLink>
      </div>
      <SkeletonRows
        v-if="derniers.chargement.value"
        :lignes="5"
      />
      <ErrorPanel
        v-else-if="derniers.erreur.value"
        @reessayer="derniers.recharger"
      />
      <div
        v-else
        class="grid gap-3"
      >
        <ScrutinRow
          v-for="s in derniers.donnees.value ?? []"
          :key="s.id"
          :scrutin="s"
        />
      </div>
    </section>

    <div>
      <section
        class="px-4 pt-10 min-[1100px]:pt-6"
        aria-labelledby="aides"
      >
        <h2
          id="aides"
          class="mb-3 text-xl font-extrabold"
        >
          {{ L.accueil.aidesTitre }}
        </h2>
        <div
          v-for="a in L.accueil.aides"
          :key="a.question"
          class="aide mb-2.5"
        >
          <details>
            <summary>{{ a.question }}</summary>
            <p>{{ a.reponse }}</p>
          </details>
        </div>
      </section>

      <section class="px-4 pt-10">
        <h2 class="mb-3 text-xl font-extrabold">{{ L.accueil.chiffresTitre }}</h2>
        <ErrorPanel
          v-if="meta.erreur.value"
          @reessayer="meta.recharger"
        />
        <div
          v-else
          class="grid gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(160px,100%),1fr))]"
        >
          <template v-if="meta.donnees.value">
            <KpiCard
              :label="L.accueil.kpiScrutins"
              :valeur="nombre(meta.donnees.value.nombre_scrutins)"
              :sous="L.accueil.kpiScrutinsSous"
            />
            <KpiCard
              :label="L.accueil.kpiGroupes"
              :valeur="nombre(meta.donnees.value.nombre_groupes)"
              :sous="L.accueil.kpiGroupesSous"
            />
            <KpiCard
              :label="L.accueil.kpiPeriode"
              :valeur="periode(meta.donnees.value.premiere_date, meta.donnees.value.derniere_date)"
              :sous="L.accueil.kpiPeriodeSous"
            />
            <KpiCard
              :label="L.accueil.kpiSynchro"
              :valeur="dateEtHeure(meta.donnees.value.donnees_du).date"
              :sous="L.accueil.kpiSynchroSous(dateEtHeure(meta.donnees.value.donnees_du).heure)"
            />
          </template>
          <template v-else>
            <div
              v-for="n in 4"
              :key="n"
              class="skeleton h-[112px]"
              aria-hidden="true"
            />
          </template>
        </div>
      </section>

      <section class="px-4 pt-10">
        <div class="card p-6">
          <h2 class="mb-2 text-base font-bold">{{ L.accueil.avertissementTitre }}</h2>
          <p class="mb-3 text-sm leading-relaxed text-ink-2">{{ L.accueil.avertissement }}</p>
          <RouterLink
            to="/methodologie"
            class="text-sm font-semibold"
          >{{ L.accueil.lireMethodologie }}</RouterLink>
        </div>
      </section>

      <section
        class="px-4 pt-10 "
        aria-labelledby="presentation"
      >
        <h2
          id="presentation"
          class="mb-3 text-xl font-extrabold"
        >
          {{ L.accueil.presentationTitre }}
        </h2>
        <p
          v-for="(p, i) in L.accueil.presentation"
          :key="i"
          class="mb-3 max-w-3xl text-base leading-relaxed text-ink-2"
        >
          {{ p }}
        </p>
        <nav :aria-label="L.accueil.presentationLiens">
          <ul class="list-disc space-y-1 pl-5 text-base">
            <li
              v-for="(libelle, nom) in L.accueil.liens"
              :key="nom"
            >
              <RouterLink :to="`/${nom}`">{{ libelle }}</RouterLink>
            </li>
          </ul>
        </nav>
      </section>
    </div>
  </div>
</template>
