<script setup>
import { computed, ref, watch } from 'vue';
import AiSuggestionCard from './ai-suggestion-card.component.vue';
import { AI_MAX_QUERY_CHARS, AiFeaturesApiService, aiErrorMessage } from '../services/ai-features-api.service.js';
import { staggerStyle } from '../utils/motion.js';
import '../styles/ai-theme.css';

// Barra de búsqueda única de la pantalla Buscar:
//  - mientras se escribe, la pantalla filtra por nombre con el mismo texto (v-model);
//  - con Enter o el botón, la IA busca por lo que la persona describe.
// aiActive avisa a la pantalla que hay resultados de IA a la vista (para no filtrar por nombre a la vez).
const query = defineModel({ type: String, default: '' });
const aiActive = defineModel('aiActive', { type: Boolean, default: false });

const api = new AiFeaturesApiService();

const examples = [
  'Algo acuático por menos de 100 soles',
  'Plan de menos de 2 horas para 4 amigos',
  'Aventura extrema con buenas reseñas'
];

const loading = ref(false);
const error = ref('');
const result = ref(null);
const inputEl = ref(null);
// texto con el que se pidieron los resultados que se están mostrando
let searchedQuery = '';

const canSearch = computed(() => query.value.trim().length > 0 && !loading.value);

// lo que escucha un lector de pantalla cuando llegan los resultados
const announcement = computed(() => {
  if (loading.value || !result.value) return '';
  const count = result.value.items.length;
  const found = count === 1 ? '1 actividad encontrada.' : `${count} actividades encontradas.`;
  return `${result.value.message} ${count ? found : ''}`.trim();
});

watch(result, value => { aiActive.value = !!value; });

// si la persona cambia el texto, los resultados de la IA ya no corresponden: se vuelve al filtro por nombre
watch(query, value => {
  if (result.value && value.trim() !== searchedQuery) result.value = null;
  if (error.value) error.value = '';
});

async function search(text) {
  if (typeof text === 'string') query.value = text;
  const q = query.value.trim();
  if (!q || loading.value) return;
  if (q.length > AI_MAX_QUERY_CHARS) {
    error.value = `Tu búsqueda es muy larga. Resúmela en menos de ${AI_MAX_QUERY_CHARS} caracteres.`;
    return;
  }
  loading.value = true;
  error.value = '';
  searchedQuery = q;
  try {
    const { data } = await api.smartSearch(q);
    // solo se muestran si el texto sigue siendo el mismo que se buscó
    result.value = query.value.trim() === q ? data : null;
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
  inputEl.value?.focus();
}

defineExpose({ search, clear });
</script>

<template>
  <section class="smart-search" data-test="ai-smart-search">
    <form class="smart-search-form" role="search" @submit.prevent="search()">
      <label for="ai-search-input" class="ai-sr-only">Buscar actividades por nombre o describiendo lo que quieres</label>
      <div class="smart-search-bar" :aria-busy="loading">
        <i class="pi pi-search smart-search-icon" aria-hidden="true"></i>
        <input
          id="ai-search-input"
          ref="inputEl"
          v-model="query"
          class="search-input smart-search-input"
          type="text"
          :maxlength="AI_MAX_QUERY_CHARS"
          placeholder="Busca por nombre o describe la aventura que quieres"
          autocomplete="off"
          enterkeyhint="search"
          data-test="ai-search-input"
        />
        <button v-if="query" type="button" class="smart-search-clear" aria-label="Limpiar búsqueda"
                data-test="ai-search-clear" @click="clear">
          <i class="pi pi-times" aria-hidden="true"></i>
        </button>
        <button type="submit" class="ai-btn smart-search-submit" :disabled="!canSearch" data-test="ai-search-submit">
          <i class="pi" :class="loading ? 'pi-spin pi-spinner' : 'pi-sparkles'" aria-hidden="true"></i>
          <span>{{ loading ? 'Buscando...' : 'Buscar con IA' }}</span>
        </button>
      </div>

      <p class="smart-search-hint">
        Escribe un nombre para filtrar al instante, o describe tu plan y pulsa <kbd>Enter</kbd> para que la IA lo encuentre.
      </p>

      <div v-if="!result && !loading" class="smart-search-examples ai-stagger">
        <button
          v-for="(example, i) in examples"
          :key="example"
          type="button"
          class="ai-chip"
          :style="staggerStyle(i)"
          data-test="ai-example"
          @click="search(example)"
        >
          <i class="pi pi-sparkles" aria-hidden="true"></i>
          {{ example }}
        </button>
      </div>
    </form>

    <!-- un único anuncio discreto para lectores de pantalla -->
    <p class="ai-sr-only" role="status">{{ announcement }}</p>

    <p v-if="error" class="ai-error ai-enter" role="alert" data-test="ai-error">
      <i class="pi pi-exclamation-circle" aria-hidden="true"></i>
      <span>{{ error }}</span>
    </p>

    <div v-if="loading" class="ai-surface smart-search-panel" aria-busy="true" data-test="ai-loading">
      <div class="smart-search-grid" aria-hidden="true">
        <div v-for="n in 3" :key="n" class="smart-search-skeleton">
          <div class="ai-skeleton smart-search-skeleton-img"></div>
          <div class="ai-skeleton ai-skeleton-line" style="inline-size: 70%"></div>
          <div class="ai-skeleton ai-skeleton-line" style="inline-size: 45%"></div>
        </div>
      </div>
    </div>

    <div v-else-if="result" class="ai-surface smart-search-panel ai-enter" data-test="ai-results">
      <div class="smart-search-results-header">
        <span class="ai-orb ai-orb--sm" aria-hidden="true"><i class="pi pi-sparkles"></i></span>
        <p data-test="ai-message">
          <span v-if="result.aiGenerated" class="ai-badge">IA</span>
          {{ result.message }}
        </p>
        <button type="button" class="ai-btn ai-btn--sm ai-btn--ghost" data-test="ai-clear" @click="clear">
          <i class="pi pi-times" aria-hidden="true"></i> Cerrar resultados
        </button>
      </div>
      <div v-if="result.items.length" class="smart-search-grid ai-stagger">
        <AiSuggestionCard
          v-for="(item, i) in result.items"
          :key="item.publicationId"
          :suggestion="item"
          :style="staggerStyle(i)"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
.smart-search {
  display: flex;
  flex-direction: column;
  gap: 14px;
  font-family: 'Nunito', 'Helvetica Neue', Arial, sans-serif;
}

.smart-search-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* la barra: neutra en reposo; al enfocarla o mientras la IA busca, su borde pasa a los colores de la IA */
.smart-search-bar {
  --bar-border: linear-gradient(#e4dccf, #e4dccf);
  display: flex;
  align-items: center;
  gap: 8px;
  min-block-size: 60px;
  padding: 6px 6px 6px 20px;
  border: 2px solid transparent;
  border-radius: 999px;
  background:
    linear-gradient(#fff, #fff) padding-box,
    var(--bar-border) border-box;
  box-shadow: 0 2px 10px rgb(118 85 50 / 0.08);
  transition: box-shadow 200ms ease-out;
}

.smart-search-bar:hover {
  --bar-border: linear-gradient(#cdbfae, #cdbfae);
}

.smart-search-bar:focus-within,
.smart-search-bar[aria-busy='true'] {
  --bar-border: conic-gradient(
    from var(--ai-angle) var(--ai-in-oklab),
    var(--ai-violet),
    var(--ai-teal),
    var(--ai-amber),
    var(--ai-violet)
  );
  box-shadow: 0 10px 28px -12px rgb(91 61 245 / 0.5);
}

@media (prefers-reduced-motion: no-preference) {
  .smart-search-bar[aria-busy='true'] {
    animation: ai-orbit-busy 2.2s linear infinite;
  }
}

.smart-search-icon {
  color: var(--primary-color);
  font-size: 1.15rem;
}

.smart-search-input {
  flex: 1;
  min-inline-size: 0;
  block-size: 44px;
  border: none;
  background: transparent;
  color: var(--text-dark);
  font: inherit;
  font-size: 1.05rem;
}

.smart-search-input::placeholder {
  color: #8a7f73;
}

/* el foco se dibuja en la barra completa, que es lo que la persona percibe como el campo */
@supports selector(:has(*)) {
  .smart-search-input:focus-visible {
    outline: none;
  }

  .smart-search-bar:has(.smart-search-input:focus-visible) {
    outline: 2px solid var(--ai-violet);
    outline-offset: 2px;
  }
}

.smart-search-clear {
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
  inline-size: 36px;
  aspect-ratio: 1;
  border: none;
  border-radius: 50%;
  background: #f1ebe3;
  color: #5f5548;
  cursor: pointer;
  transition:
    background 150ms ease-out,
    scale 150ms ease-out;
}

.smart-search-clear:hover {
  background: #e4dccf;
}

.smart-search-clear:active {
  scale: 0.92;
}

.smart-search-submit {
  flex-shrink: 0;
  min-block-size: 46px;
}

.smart-search-hint {
  margin: 0;
  padding-inline: 20px;
  color: var(--text-light);
  font-size: 0.9rem;
  line-height: 1.5;
}

.smart-search-hint kbd {
  padding: 1px 7px;
  border: 1px solid #d8cfc2;
  border-bottom-width: 2px;
  border-radius: 6px;
  background: #fff;
  color: var(--text-dark);
  font: inherit;
  font-size: 0.8rem;
  font-weight: 700;
}

.smart-search-examples {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-inline: 14px;
}

.smart-search-examples .ai-chip .pi {
  color: var(--ai-violet);
  font-size: 0.8rem;
}

.smart-search-panel {
  padding: clamp(14px, 2.5vw, 20px);
}

.smart-search-results-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

.smart-search-results-header p {
  flex: 1;
  margin: 0;
  color: var(--ai-ink);
  font-weight: 700;
  line-height: 1.45;
}

.smart-search-results-header .ai-badge {
  margin-right: 6px;
  vertical-align: 2px;
}

.smart-search-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 16px;
}

.smart-search-skeleton {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.smart-search-skeleton-img {
  aspect-ratio: 16 / 10;
}

@media (max-width: 600px) {
  .smart-search-bar {
    padding-left: 14px;
  }

  /* en celular el botón de IA queda solo con el icono para dejarle espacio al texto */
  .smart-search-submit {
    inline-size: 46px;
    padding: 0;
  }

  .smart-search-submit span {
    position: absolute;
    clip-path: inset(50%);
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    white-space: nowrap;
  }

  .smart-search-hint {
    padding-inline: 6px;
  }

  .smart-search-examples {
    padding-inline: 0;
  }

  .smart-search-results-header {
    flex-wrap: wrap;
  }
}
</style>
