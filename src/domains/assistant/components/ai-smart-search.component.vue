<script setup>
import { computed, ref } from 'vue';
import AiSuggestionCard from './ai-suggestion-card.component.vue';
import { AI_MAX_QUERY_CHARS, AiFeaturesApiService, aiErrorMessage } from '../services/ai-features-api.service.js';

const api = new AiFeaturesApiService();

const examples = [
  'Algo acuático por menos de 100 soles',
  'Plan de menos de 2 horas para 4 amigos',
  'Aventura extrema con buenas reseñas'
];

const query = ref('');
const loading = ref(false);
const error = ref('');
const result = ref(null);

const canSearch = computed(() => query.value.trim().length > 0 && !loading.value);

async function search(text) {
  if (text !== undefined) query.value = text;
  const q = query.value.trim();
  if (!q || loading.value) return;
  if (q.length > AI_MAX_QUERY_CHARS) {
    error.value = `Tu búsqueda es muy larga. Resúmela en menos de ${AI_MAX_QUERY_CHARS} caracteres.`;
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    const { data } = await api.smartSearch(q);
    result.value = data;
  } catch (e) {
    result.value = null;
    error.value = aiErrorMessage(e, 'No pude completar la búsqueda. Inténtalo de nuevo en un momento.');
  } finally {
    loading.value = false;
  }
}

function clear() {
  query.value = '';
  result.value = null;
  error.value = '';
}
</script>

<template>
  <section class="ai-search" data-test="ai-smart-search">
    <form class="ai-search-form" @submit.prevent="search()">
      <label for="ai-search-input" class="ai-search-label">
        <i class="pi pi-sparkles" aria-hidden="true"></i>
        Búsqueda inteligente: describe la aventura que quieres
      </label>
      <div class="ai-search-row">
        <input
          id="ai-search-input"
          v-model="query"
          type="text"
          :maxlength="AI_MAX_QUERY_CHARS"
          placeholder="Ej.: algo en el agua para 4 personas por menos de 150 soles"
          autocomplete="off"
          data-test="ai-search-input"
        />
        <button type="submit" class="ai-search-btn" :disabled="!canSearch" data-test="ai-search-submit">
          <i class="pi" :class="loading ? 'pi-spin pi-spinner' : 'pi-search'" aria-hidden="true"></i>
          {{ loading ? 'Buscando...' : 'Buscar con IA' }}
        </button>
      </div>
      <div v-if="!result && !loading" class="ai-search-examples">
        <button v-for="example in examples" :key="example" type="button" data-test="ai-example" @click="search(example)">
          {{ example }}
        </button>
      </div>
    </form>

    <p v-if="error" class="ai-search-error" role="alert" data-test="ai-error">{{ error }}</p>

    <div v-if="result" class="ai-search-results" data-test="ai-results">
      <div class="ai-search-results-header">
        <p data-test="ai-message">
          <span v-if="result.aiGenerated" class="ai-badge">IA</span>
          {{ result.message }}
        </p>
        <button type="button" class="ai-search-clear" data-test="ai-clear" @click="clear">
          <i class="pi pi-times" aria-hidden="true"></i> Cerrar resultados
        </button>
      </div>
      <div v-if="result.items.length" class="ai-search-grid">
        <AiSuggestionCard v-for="item in result.items" :key="item.publicationId" :suggestion="item" />
      </div>
    </div>
  </section>
</template>

<style scoped>
.ai-search {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border-radius: 12px;
  background: var(--primary-lighter);
  border: 1px dashed rgba(118, 85, 50, 0.3);
}

.ai-search-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ai-search-label {
  font-weight: 600;
  color: var(--primary-color);
  display: flex;
  align-items: center;
  gap: 8px;
}

.ai-search-row {
  display: flex;
  gap: 10px;
}

.ai-search-row input {
  flex: 1;
  padding: 12px 16px;
  border: 2px solid #e0e0e0;
  border-radius: 50px;
  font-size: 0.95rem;
  outline: none;
  background: #fff;
}

.ai-search-row input:focus {
  border-color: var(--primary-color);
}

.ai-search-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: var(--primary-color);
  color: #fff;
  border: none;
  border-radius: 50px;
  padding: 0 20px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.ai-search-btn:disabled {
  opacity: 0.6;
  cursor: default;
}

.ai-search-examples {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ai-search-examples button {
  background: #fff;
  border: 1px solid rgba(118, 85, 50, 0.25);
  color: var(--primary-color);
  border-radius: 20px;
  padding: 5px 12px;
  font-size: 0.85rem;
  cursor: pointer;
}

.ai-search-examples button:hover {
  background: var(--primary-color);
  color: #fff;
}

.ai-search-error {
  margin: 0;
  color: var(--error-color);
  font-weight: 500;
}

.ai-search-results-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.ai-search-results-header p {
  margin: 0;
  color: var(--text-dark);
}

.ai-search-clear {
  background: none;
  border: none;
  color: var(--primary-color);
  cursor: pointer;
  font-weight: 600;
  white-space: nowrap;
}

.ai-badge {
  font-size: 0.7rem;
  font-weight: 700;
  color: #fff;
  background: var(--primary-light);
  border-radius: 10px;
  padding: 2px 8px;
  margin-right: 6px;
}

.ai-search-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 16px;
}

@media (max-width: 600px) {
  .ai-search-row {
    flex-direction: column;
  }

  .ai-search-btn {
    padding: 12px 20px;
    justify-content: center;
  }

  .ai-search-results-header {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
