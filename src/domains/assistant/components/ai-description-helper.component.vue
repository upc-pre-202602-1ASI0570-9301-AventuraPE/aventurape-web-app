<script setup>
import { ref } from 'vue';
import { AI_MAX_NOTES_CHARS, AiFeaturesApiService, aiErrorMessage } from '../services/ai-features-api.service.js';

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

async function generate() {
  if (loading.value) return;
  const name = (props.publication.nameActivity || '').trim();
  if (!name) {
    error.value = 'Escribe primero el título de la actividad.';
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    const { data } = await api.draftDescription({
      nameActivity: name,
      notes: notes.value.trim() || null,
      timeDuration: props.publication.timeDuration,
      cantPeople: props.publication.cantPeople,
      cost: props.publication.cost
    });
    draft.value = data.description || '';
    if (!draft.value) error.value = data.message || 'La IA no devolvió una descripción. Inténtalo otra vez.';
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
  open.value = false;
}
</script>

<template>
  <div class="ai-writer" data-test="ai-description-helper">
    <button v-if="!open" type="button" class="ai-writer-toggle" data-test="ai-writer-open" @click="open = true">
      <i class="pi pi-sparkles" aria-hidden="true"></i> Redactar con IA
    </button>

    <div v-else class="ai-writer-panel">
      <label for="ai-writer-notes">Cuéntale a la IA los detalles clave (opcional)</label>
      <textarea
        id="ai-writer-notes"
        v-model="notes"
        :maxlength="AI_MAX_NOTES_CHARS"
        rows="3"
        placeholder="Ej.: incluye chaleco y guía certificado, salida 8 a. m. desde la plaza, nivel principiante"
        data-test="ai-writer-notes"
      ></textarea>

      <div class="ai-writer-actions">
        <button type="button" class="ai-writer-secondary" data-test="ai-writer-close" @click="open = false">Cerrar</button>
        <button type="button" class="ai-writer-primary" :disabled="loading" data-test="ai-writer-generate" @click="generate">
          <i class="pi" :class="loading ? 'pi-spin pi-spinner' : 'pi-sparkles'" aria-hidden="true"></i>
          {{ loading ? 'Redactando...' : draft ? 'Generar otra' : 'Generar descripción' }}
        </button>
      </div>

      <p v-if="error" class="ai-writer-error" role="alert" data-test="ai-writer-error">{{ error }}</p>

      <div v-if="draft" class="ai-writer-draft" data-test="ai-writer-draft">
        <p>{{ draft }}</p>
        <button type="button" class="ai-writer-primary" data-test="ai-writer-use" @click="use">
          <i class="pi pi-check" aria-hidden="true"></i> Usar esta descripción
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ai-writer {
  margin-top: 8px;
}

.ai-writer-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--primary-lighter);
  color: var(--primary-color);
  border: 1px solid rgba(118, 85, 50, 0.25);
  border-radius: 20px;
  padding: 6px 14px;
  font-weight: 600;
  cursor: pointer;
}

.ai-writer-toggle:hover {
  background: var(--primary-color);
  color: #fff;
}

.ai-writer-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  border-radius: 10px;
  background: var(--primary-lighter);
  border: 1px dashed rgba(118, 85, 50, 0.3);
}

.ai-writer-panel label {
  font-weight: 600;
  color: var(--text-dark);
  margin: 0;
}

.ai-writer-panel textarea {
  width: 100%;
  min-height: 70px;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 0.95rem;
  resize: vertical;
}

.ai-writer-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.ai-writer-primary,
.ai-writer-secondary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: none;
  border-radius: 8px;
  padding: 8px 14px;
  font-weight: 600;
  cursor: pointer;
}

.ai-writer-primary {
  background: var(--primary-color);
  color: #fff;
}

.ai-writer-primary:disabled {
  opacity: 0.6;
  cursor: default;
}

.ai-writer-secondary {
  background: #e9e9e9;
  color: var(--text-dark);
}

.ai-writer-error {
  margin: 0;
  color: var(--error-color);
}

.ai-writer-draft {
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: #fff;
  border-radius: 8px;
  padding: 12px;
  border: 1px solid rgba(118, 85, 50, 0.15);
}

.ai-writer-draft p {
  margin: 0;
  line-height: 1.5;
  color: var(--text-dark);
}

.ai-writer-draft .ai-writer-primary {
  align-self: flex-end;
}
</style>
