<script setup lang="ts">
// `principal` : le message est le seul contenu de la page, il en porte le titre de niveau 1.
defineProps<{ titre: string; aide?: string; principal?: boolean }>()
</script>

<template>
  <div class="card p-8 text-center">
    <component
      :is="principal ? 'h1' : 'p'"
      class="mb-1 font-bold"
    >
      {{ titre }}
    </component>
    <p
      v-if="aide"
      class="text-sm text-ink-2"
    >
      {{ aide }}
    </p>
    <slot />
  </div>
</template>
