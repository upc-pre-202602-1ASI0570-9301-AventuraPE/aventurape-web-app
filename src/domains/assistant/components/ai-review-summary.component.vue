<script setup>
import { ref, watch } from 'vue';
import { AiFeaturesApiService } from '../services/ai-features-api.service.js';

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
  <section v-if="!failed && (loading || summary)" class="ai-summary" data-test="ai-review-summary">
    <header class="ai-summary-header">
      <h4>
        <i class="pi pi-sparkles" aria-hidden="true"></i>
        Lo que dicen los aventureros
        <span v-if="summary?.aiGenerated" class="ai-badge" data-test="ai-badge">Resumen con IA</span>
      </h4>
      <span v-if="summary?.reviewCount" class="ai-summary-score" data-test="ai-score">
        <i class="pi pi-star-fill" aria-hidden="true"></i>
        {{ summary.averageRating }} · {{ summary.reviewCount }} {{ summary.reviewCount === 1 ? 'reseña' : 'reseñas' }}
      </span>
    </header>

    <p v-if="loading" class="ai-summary-loading" data-test="ai-loading">
      <i class="pi pi-spin pi-spinner" aria-hidden="true"></i> Leyendo las reseñas...
    </p>
    <template v-else>
      <p class="ai-summary-text" data-test="ai-summary-text">{{ summary.summary }}</p>
      <div v-if="summary.highlights?.length || summary.concerns?.length" class="ai-summary-lists">
        <ul v-if="summary.highlights?.length" class="ai-pros" data-test="ai-highlights">
          <li v-for="item in summary.highlights" :key="item"><i class="pi pi-thumbs-up" aria-hidden="true"></i> {{ item }}</li>
        </ul>
        <ul v-if="summary.concerns?.length" class="ai-cons" data-test="ai-concerns">
          <li v-for="item in summary.concerns" :key="item"><i class="pi pi-exclamation-triangle" aria-hidden="true"></i> {{ item }}</li>
        </ul>
      </div>
      <p v-if="summary.idealFor" class="ai-summary-ideal" data-test="ai-ideal">
        <strong>Ideal para:</strong> {{ summary.idealFor }}
      </p>
    </template>
  </section>
</template>

<style scoped>
.ai-summary {
  margin: 0 0 20px;
  padding: 18px 20px;
  border-radius: 12px;
  background: var(--primary-lighter);
  border-left: 4px solid var(--primary-color);
}

.ai-summary-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
}

.ai-summary-header h4 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  color: var(--primary-color);
  font-size: 1.1rem;
}

.ai-badge {
  font-size: 0.7rem;
  font-weight: 700;
  color: #fff;
  background: var(--primary-light);
  border-radius: 10px;
  padding: 2px 8px;
}

.ai-summary-score {
  color: var(--primary-color);
  font-weight: 600;
}

.ai-summary-loading,
.ai-summary-text {
  margin: 0 0 10px;
  color: var(--text-dark);
  line-height: 1.6;
}

.ai-summary-lists {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 10px;
  margin-bottom: 10px;
}

.ai-summary-lists ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ai-pros li .pi {
  color: #3c8d50;
}

.ai-cons li .pi {
  color: #c98a1a;
}

.ai-summary-ideal {
  margin: 0;
  color: var(--text-light);
}
</style>
