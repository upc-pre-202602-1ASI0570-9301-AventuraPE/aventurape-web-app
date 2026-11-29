<script setup>
import { ref, watch } from 'vue';
import AiRevealText from './ai-reveal-text.component.vue';
import { AiFeaturesApiService } from '../services/ai-features-api.service.js';
import { staggerStyle } from '../utils/motion.js';
import '../styles/ai-theme.css';

const props = defineProps({
  publicationId: { type: [Number, String], default: null },
  // cambia cuando se agrega una reseña, para volver a pedir el resumen
  refreshKey: { type: [Number, String], default: 0 }
});

const api = new AiFeaturesApiService();

const loading = ref(false);
const failed = ref(false);
const summary = ref(null);

async function load() {
  if (props.publicationId === null || props.publicationId === undefined || props.publicationId === '') return;
  loading.value = true;
  failed.value = false;
  try {
    const { data } = await api.getReviewsSummary(props.publicationId);
    summary.value = data;
  } catch (error) {
    console.error('No se pudo cargar el resumen de reseñas:', error);
    failed.value = true;
  } finally {
    loading.value = false;
  }
}

watch(() => [props.publicationId, props.refreshKey], load, { immediate: true });
</script>

<template>
  <div v-if="!failed && (loading || summary)" class="ai-scroll-reveal ai-summary-wrap">
    <section
      class="ai-surface ai-summary"
      :aria-busy="loading"
      aria-labelledby="ai-summary-title"
      data-test="ai-review-summary"
    >
      <header class="ai-summary-header">
        <span class="ai-orb" aria-hidden="true"><i class="pi pi-sparkles"></i></span>
        <h4 id="ai-summary-title" class="ai-title">
          Lo que dicen los aventureros
          <span v-if="summary?.aiGenerated && !loading" class="ai-badge" data-test="ai-badge">Resumen con IA</span>
        </h4>
        <span v-if="summary?.reviewCount" class="ai-summary-score" data-test="ai-score">
          <i class="pi pi-star-fill" aria-hidden="true"></i>
          {{ summary.averageRating }} · {{ summary.reviewCount }} {{ summary.reviewCount === 1 ? 'reseña' : 'reseñas' }}
        </span>
      </header>

      <div v-if="loading" class="ai-summary-loading" data-test="ai-loading">
        <progress class="ai-sr-only" aria-label="Leyendo las reseñas"></progress>
        <div class="ai-skeleton ai-skeleton-line" style="inline-size: 92%" aria-hidden="true"></div>
        <div class="ai-skeleton ai-skeleton-line" style="inline-size: 78%" aria-hidden="true"></div>
        <div class="ai-skeleton ai-skeleton-line" style="inline-size: 40%" aria-hidden="true"></div>
      </div>
      <template v-else>
        <AiRevealText class="ai-summary-text" :text="summary.summary" data-test="ai-summary-text" />
        <div v-if="summary.highlights?.length || summary.concerns?.length" class="ai-summary-lists">
          <ul v-if="summary.highlights?.length" class="ai-pros ai-stagger" aria-label="Lo mejor" data-test="ai-highlights">
            <li v-for="(item, i) in summary.highlights" :key="item" :style="staggerStyle(i)">
              <i class="pi pi-thumbs-up" aria-hidden="true"></i> {{ item }}
            </li>
          </ul>
          <ul v-if="summary.concerns?.length" class="ai-cons ai-stagger" aria-label="A tener en cuenta" data-test="ai-concerns">
            <li v-for="(item, i) in summary.concerns" :key="item" :style="staggerStyle(i)">
              <i class="pi pi-exclamation-triangle" aria-hidden="true"></i> {{ item }}
            </li>
          </ul>
        </div>
        <p v-if="summary.idealFor" class="ai-summary-ideal" data-test="ai-ideal">
          <i class="pi pi-compass" aria-hidden="true"></i>
          <span><strong>Ideal para:</strong> {{ summary.idealFor }}</span>
        </p>
      </template>
    </section>
  </div>
</template>

<style scoped>
.ai-summary-wrap {
  margin: 0 0 24px;
}

.ai-summary {
  padding: clamp(16px, 2.5vw, 22px);
}

.ai-summary-header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 14px;
}

.ai-summary-header .ai-title {
  flex: 1;
  min-inline-size: 12rem;
  font-size: 1.2rem;
}

.ai-summary-score {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  background: var(--ai-night);
  color: #fff;
  font-weight: 700;
  white-space: nowrap;
}

.ai-summary-score .pi {
  color: var(--ai-amber);
  font-size: 0.85rem;
}

.ai-summary-loading {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-block: 4px;
}

.ai-summary-text {
  margin: 0 0 14px;
  color: var(--ai-ink);
  font-size: 1.05rem;
  line-height: 1.65;
}

.ai-summary-lists {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 12px;
  margin-bottom: 14px;
}

.ai-summary-lists ul {
  display: flex;
  flex-direction: column;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.ai-summary-lists li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 12px;
  background: #fff;
  color: var(--ai-ink);
  line-height: 1.4;
  box-shadow: 0 1px 2px rgb(42 27 94 / 0.08);
}

.ai-summary-lists li .pi {
  margin-top: 3px;
}

.ai-pros li {
  border-inline-start: 3px solid #1f7a38;
}

.ai-pros li .pi {
  color: #1f7a38;
}

.ai-cons li {
  border-inline-start: 3px solid #9a5b00;
}

.ai-cons li .pi {
  color: #9a5b00;
}

.ai-summary-ideal {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 0;
  color: var(--ai-ink-soft);
  line-height: 1.5;
}

.ai-summary-ideal .pi {
  margin-top: 4px;
  color: var(--ai-violet);
}
</style>
