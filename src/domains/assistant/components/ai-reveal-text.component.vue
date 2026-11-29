<script setup>
import { computed } from 'vue';
import '../styles/ai-theme.css';

// Muestra un texto generado por la IA palabra por palabra.
// Sin animaciones (o con movimiento reducido) el texto aparece completo de inmediato.
const props = defineProps({
  text: { type: String, default: '' },
  tag: { type: String, default: 'p' }
});

const words = computed(() => (props.text || '').split(/\s+/).filter(Boolean));
</script>

<template>
  <component :is="tag" class="ai-words"><span
      v-for="(word, i) in words"
      :key="`${i}-${word}`"
      :style="{ '--i': i }"
    >{{ i < words.length - 1 ? `${word} ` : word }}</span></component>
</template>
