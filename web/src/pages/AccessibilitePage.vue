<script setup lang="ts">
import { URL_CODE_SOURCE } from '../config'
import { L } from '../lexique'

const A = L.accessibilite
</script>

<template>
  <div class="mx-auto max-w-[860px] px-5 pt-10 pb-[72px] md:px-10">
    <h1 class="mb-1.5 text-[25px] leading-tight font-extrabold tracking-tight md:text-[32px]">{{ A.titre }}</h1>
    <p class="mb-6 text-base text-ink-2">{{ A.chapeau }}</p>

    <section
      v-for="s in A.sections"
      :key="s.titre"
      class="mb-8"
    >
      <h2 class="mb-3 text-xl font-extrabold">{{ s.titre }}</h2>
      <template v-if="'paragraphes' in s">
        <p
          v-for="(p, i) in s.paragraphes"
          :key="i"
          class="mb-3 text-base leading-relaxed text-ink-2"
        >
          {{ p }}
        </p>
      </template>
      <ul
        v-else
        class="list-disc space-y-2 pl-5 text-base leading-relaxed text-ink-2"
      >
        <li
          v-for="(item, i) in s.liste"
          :key="i"
        >
          {{ item }}
        </li>
      </ul>
    </section>

    <section class="card p-6">
      <h2 class="mb-2 text-lg font-extrabold">{{ A.contactTitre }}</h2>
      <p class="mb-4 text-base text-ink-2">{{ A.contact }}</p>
      <a
        :href="`${URL_CODE_SOURCE}/issues`"
        class="btn btn-primary"
        rel="noopener"
      >{{ L.methodo.correctionLien }}</a>
    </section>
  </div>
</template>
