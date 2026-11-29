<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { TexteListe } from '../data'
import { L } from '../lexique'
import { trouverTexte } from '../search'

// Saisie assistée native (liste de suggestions du navigateur) : le texte n'est retenu que lorsque
// la saisie correspond à un libellé de la liste.
const props = defineProps<{ textes: TexteListe[]; modele: string; idChamp: string }>()
const emit = defineEmits<{ choisir: [id: string] }>()

const choisi = computed(() => props.textes.find((t) => t.id === props.modele))
const saisie = ref('')
watch(choisi, (t) => (saisie.value = t?.libelle ?? ''), { immediate: true })

function saisir(valeur: string): void {
  saisie.value = valeur
  const t = trouverTexte(props.textes, valeur)
  if (t) emit('choisir', t.id)
  else if (!valeur) emit('choisir', '')
}
</script>

<template>
  <div class="min-w-0">
    <label
      :for="idChamp"
      class="mb-1 block text-xs font-semibold text-ink-2"
    >{{ L.textes.champ }}</label>
    <input
      :id="idChamp"
      type="search"
      class="w-full min-w-0 rounded-md border border-line bg-surface px-2 py-1.5 text-xs"
      :list="`${idChamp}-liste`"
      :value="saisie"
      :placeholder="L.textes.saisie"
      autocomplete="off"
      @input="saisir(($event.target as HTMLInputElement).value)"
    >
    <datalist :id="`${idChamp}-liste`">
      <option
        v-for="t in textes"
        :key="t.id"
        :value="t.libelle"
      />
    </datalist>
    <template v-if="choisi">
      <p class="mt-1.5 text-xs text-ink-2">{{ choisi.libelle }}</p>
      <button
        type="button"
        class="btn mt-1.5 px-2.5 py-1 text-xs"
        @click="emit('choisir', '')"
      >
        {{ L.textes.effacer }}
      </button>
    </template>
  </div>
</template>
