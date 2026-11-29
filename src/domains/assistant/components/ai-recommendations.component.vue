<script setup>
import { onMounted, ref } from 'vue';
import AiSuggestionCard from './ai-suggestion-card.component.vue';
import { AiFeaturesApiService } from '../services/ai-features-api.service.js';
import { followPointer, staggerStyle } from '../utils/motion.js';
import '../styles/ai-theme.css';

const api = new AiFeaturesApiService();

const loading = ref(true);
const failed = ref(false);
const result = ref(null);

async function load() {
  loading.value = true;
  failed.value = false;
  try {
    const { data } = await api.getRecommendations();
    result.value = data;
  } catch (error) {
    // si la IA falla, la sección se oculta y el resto del home sigue funcionando
    console.error('No se pudieron cargar las recomendaciones:', error);
    failed.value = true;
  } finally {
    loading.value = false;
  }
}

onMounted(load);

defineExpose({ load });
</script>

<template>
  <div v-if="!failed && (loading || result?.items?.length)" class="ai-scroll-reveal ai-recs-wrap">
    <section
      class="ai-surface ai-surface--night ai-recs"
      :aria-busy="loading"
      aria-labelledby="ai-recs-title"
      data-test="ai-recommendations"
      @pointermove="followPointer"
    >
      <header class="ai-recs-header">
        <span class="ai-orb" aria-hidden="true"><i class="pi pi-sparkles"></i></span>
        <div class="ai-recs-heading">
          <h2 id="ai-recs-title" class="ai-title">
            <span class="ai-gradient-text">Recomendadas para ti</span>
            <span v-if="result?.aiGenerated && !loading" class="ai-badge" data-test="ai-badge">IA</span>
          </h2>
          <p v-if="!loading && result?.message" class="ai-subtitle" data-test="ai-message">{{ result.message }}</p>
          <p v-else-if="loading" class="ai-subtitle">Aventi está revisando tus favoritos y reseñas…</p>
        </div>
        <button type="button" class="ai-icon-btn" :disabled="loading" title="Actualizar recomendaciones"
                aria-label="Actualizar recomendaciones" data-test="ai-refresh" @click="load">
          <i class="pi pi-refresh" aria-hidden="true"></i>
        </button>
      </header>

      <div v-if="loading" class="ai-recs-grid" data-test="ai-loading">
        <progress class="ai-sr-only" aria-label="Buscando aventuras a tu medida"></progress>
        <div v-for="n in 4" :key="n" class="ai-recs-skeleton" aria-hidden="true">
          <div class="ai-skeleton ai-recs-skeleton-img"></div>
          <div class="ai-skeleton ai-skeleton-line" style="inline-size: 75%"></div>
          <div class="ai-skeleton ai-skeleton-line" style="inline-size: 50%"></div>
          <div class="ai-skeleton ai-skeleton-line" style="inline-size: 90%"></div>
        </div>
      </div>
      <div v-else class="ai-recs-grid ai-stagger">
        <AiSuggestionCard
          v-for="(item, i) in result.items"
          :key="item.publicationId"
          :suggestion="item"
          :style="staggerStyle(i)"
        />
      </div>
    </section>
  </div>
</template>

<style scoped>
.ai-recs-wrap {
  margin: 0 0 30px;
}

.ai-recs {
  padding: clamp(18px, 3vw, 28px);
}

.ai-recs-header {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  margin-bottom: 20px;
}

.ai-recs-heading {
  flex: 1;
  min-inline-size: 0;
}

.ai-recs-header .ai-title {
  font-size: clamp(1.35rem, 2.6vw, 1.75rem);
}

.ai-recs-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 18px;
}

.ai-recs-skeleton {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 0 0 16px;
}

.ai-recs-skeleton-img {
  aspect-ratio: 16 / 10;
}

.ai-recs-skeleton .ai-skeleton-line {
  margin-inline: 4px;
}
</style>
