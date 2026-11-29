<script setup>
import { ref } from 'vue';
import AiRevealText from './ai-reveal-text.component.vue';
import { AI_MAX_NOTES_CHARS, AiFeaturesApiService, aiErrorMessage } from '../services/ai-features-api.service.js';
import '../styles/ai-theme.css';

const props = defineProps({
  // datos actuales del formulario: nameActivity, timeDuration, cantPeople, cost
  publication: { type: Object, required: true }
});

const emit = defineEmits(['use']);

const api = new AiFeaturesApiService();

const open = ref(false);
const notes = ref('');
const loading = ref(false);
const error = ref('');
const draft = ref('');
// anuncio discreto para lectores de pantalla
const status = ref('');

async function generate() {
  if (loading.value) return;
  const name = (props.publication.nameActivity || '').trim();
  if (!name) {
    error.value = 'Escribe primero el título de la actividad.';
    return;
  }
  loading.value = true;
  error.value = '';
  status.value = '';
  try {
    const { data } = await api.draftDescription({
      nameActivity: name,
      notes: notes.value.trim() || null,
      timeDuration: props.publication.timeDuration,
      cantPeople: props.publication.cantPeople,
      cost: props.publication.cost
    });
    draft.value = data.description || '';
    if (draft.value) status.value = 'La descripción sugerida está lista.';
    else error.value = data.message || 'La IA no devolvió una descripción. Inténtalo otra vez.';
  } catch (e) {
    draft.value = '';
    error.value = aiErrorMessage(e, 'No pude generar la descripción. Inténtalo de nuevo en un momento.');
  } finally {
    loading.value = false;
  }
}

function use() {
  emit('use', draft.value);
  draft.value = '';
  status.value = 'Descripción copiada al formulario.';
  open.value = false;
}
</script>

<template>
  <div class="ai-writer" data-test="ai-description-helper">
    <button v-if="!open" type="button" class="ai-btn ai-btn--sm" data-test="ai-writer-open" @click="open = true">
      <i class="pi pi-sparkles" aria-hidden="true"></i> Redactar con IA
    </button>

    <div v-else class="ai-surface ai-writer-panel ai-enter" :aria-busy="loading">
      <div class="ai-writer-heading">
        <span class="ai-orb ai-orb--sm" aria-hidden="true"><i class="pi pi-sparkles"></i></span>
        <label for="ai-writer-notes">Cuéntale a la IA los detalles clave (opcional)</label>
      </div>
      <textarea
        id="ai-writer-notes"
        v-model="notes"
        class="ai-field"
        :maxlength="AI_MAX_NOTES_CHARS"
        rows="3"
        placeholder="Ej.: incluye chaleco y guía certificado, salida 8 a. m. desde la plaza, nivel principiante"
        data-test="ai-writer-notes"
      ></textarea>

      <div class="ai-writer-actions">
        <button type="button" class="ai-btn ai-btn--sm ai-btn--ghost" data-test="ai-writer-close" @click="open = false">Cerrar</button>
        <button type="button" class="ai-btn ai-btn--sm" :disabled="loading" data-test="ai-writer-generate" @click="generate">
          <i class="pi" :class="loading ? 'pi-spin pi-spinner' : 'pi-sparkles'" aria-hidden="true"></i>
          {{ loading ? 'Redactando...' : draft ? 'Generar otra' : 'Generar descripción' }}
        </button>
      </div>

      <p v-if="error" class="ai-error ai-enter" role="alert" data-test="ai-writer-error">
        <i class="pi pi-exclamation-circle" aria-hidden="true"></i>
        <span>{{ error }}</span>
      </p>

      <div v-if="loading" class="ai-writer-loading" aria-hidden="true">
        <div class="ai-skeleton ai-skeleton-line" style="inline-size: 95%"></div>
        <div class="ai-skeleton ai-skeleton-line" style="inline-size: 82%"></div>
        <div class="ai-skeleton ai-skeleton-line" style="inline-size: 60%"></div>
      </div>

      <div v-else-if="draft" class="ai-writer-draft ai-enter" data-test="ai-writer-draft">
        <AiRevealText :key="draft" :text="draft" />
        <button type="button" class="ai-btn ai-btn--sm" data-test="ai-writer-use" @click="use">
          <i class="pi pi-check" aria-hidden="true"></i> Usar esta descripción
        </button>
      </div>
    </div>

    <p class="ai-sr-only" role="status">{{ status }}</p>
  </div>
</template>

<style scoped>
.ai-writer {
  margin-top: 10px;
}

.ai-writer-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
}

.ai-writer-heading {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* gana a los estilos del formulario que lo contiene (.form-group label / textarea) */
.ai-writer-panel .ai-writer-heading label {
  margin: 0;
  font-weight: 700;
  color: var(--ai-ink);
}

.ai-writer-panel textarea.ai-field {
  inline-size: 100%;
  min-block-size: 84px;
  border: 2px solid rgb(91 61 245 / 0.25);
  border-radius: 14px;
  font-size: 0.95rem;
}

.ai-writer-panel textarea.ai-field:focus-visible {
  border-color: var(--ai-violet);
  box-shadow: 0 0 0 6px rgb(91 61 245 / 0.12);
}

.ai-writer-actions {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
}

.ai-writer-loading {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ai-writer-draft {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  border-radius: 14px;
  background: #fff;
  box-shadow: inset 0 0 0 1px rgb(91 61 245 / 0.18);
}

.ai-writer-draft :deep(p) {
  margin: 0;
  line-height: 1.6;
  color: var(--ai-ink);
}

.ai-writer-draft .ai-btn {
  align-self: flex-end;
}
</style>
