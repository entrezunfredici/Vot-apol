<script setup lang="ts">
import { L } from '../lexique'

defineProps<{ parTexte: boolean }>()
const emit = defineEmits<{ changer: [parTexte: boolean] }>()
</script>

<template>
  <div
    role="group"
    :aria-label="L.textes.mode"
    class="mb-5 flex flex-wrap gap-1.5"
  >
    <button
      type="button"
      class="btn"
      :class="parTexte ? '' : 'btn-primary'"
      :aria-pressed="!parTexte"
      @click="emit('changer', false)"
    >
      {{ L.textes.modeTous }}
    </button>
    <button
      type="button"
      class="btn"
      :class="parTexte ? 'btn-primary' : ''"
      :aria-pressed="parTexte"
      @click="emit('changer', true)"
    >
      {{ L.textes.modeTexte }}
    </button>
  </div>
</template>
