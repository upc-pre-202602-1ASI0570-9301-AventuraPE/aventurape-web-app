<script setup>
import { onMounted, ref } from 'vue';
import AiSuggestionCard from './ai-suggestion-card.component.vue';
import { AiFeaturesApiService } from '../services/ai-features-api.service.js';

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
  <section v-if="!failed && (loading || result?.items?.length)" class="ai-recs" data-test="ai-recommendations">
    <header class="ai-recs-header">
      <div>
        <h2>
          <i class="pi pi-sparkles" aria-hidden="true"></i>
          Recomendadas para ti
          <span v-if="result?.aiGenerated" class="ai-badge" data-test="ai-badge">IA</span>
        </h2>
        <p v-if="!loading && result?.message" data-test="ai-message">{{ result.message }}</p>
      </div>
      <button type="button" class="ai-refresh" :disabled="loading" title="Actualizar recomendaciones"
              aria-label="Actualizar recomendaciones" data-test="ai-refresh" @click="load">
        <i class="pi pi-refresh" :class="{ 'pi-spin': loading }"></i>
      </button>
    </header>

    <div v-if="loading" class="ai-recs-loading" data-test="ai-loading">
      <i class="pi pi-spin pi-spinner" aria-hidden="true"></i>
      <span>Buscando aventuras a tu medida...</span>
    </div>
    <div v-else class="ai-recs-grid">
      <AiSuggestionCard v-for="item in result.items" :key="item.publicationId" :suggestion="item" />
    </div>
  </section>
</template>

<style scoped>
.ai-recs {
  margin: 0 0 30px;
  padding: 22px;
  border-radius: 14px;
  background: linear-gradient(135deg, var(--primary-lighter), #fff);
  border: 1px solid rgba(118, 85, 50, 0.12);
  box-shadow: 0 4px 12px rgba(118, 85, 50, 0.08);
}

.ai-recs-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 16px;
}

.ai-recs-header h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 1.5rem;
  color: var(--primary-color);
}

.ai-recs-header p {
  margin: 6px 0 0;
  color: var(--text-light);
}

.ai-badge {
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.5px;
  color: #fff;
  background: var(--primary-light);
  border-radius: 10px;
  padding: 2px 8px;
}

.ai-refresh {
  background: #fff;
  border: 1px solid rgba(118, 85, 50, 0.25);
  color: var(--primary-color);
  border-radius: 50%;
  width: 38px;
  height: 38px;
  cursor: pointer;
  flex-shrink: 0;
}

.ai-refresh:disabled {
  cursor: default;
  opacity: 0.6;
}

.ai-recs-loading {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--text-light);
  padding: 20px 0;
}

.ai-recs-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 18px;
}
</style>
