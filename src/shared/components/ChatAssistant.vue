<script setup>
import { ref, computed, nextTick, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Cookies from 'js-cookie';
import http from '@/shared/services/http-common.js';
import { useAuthenticationStore } from '@/domains/IAM/services/authentication.store.js';
import '@/domains/assistant/styles/ai-theme.css';

const STORAGE_KEY = 'aventi-chat';
const MAX_CHARS = 500;

const route = useRoute();
const router = useRouter();
const authStore = useAuthenticationStore();

const open = ref(false);
const input = ref('');
const loading = ref(false);
const messages = ref([]);
const messagesEl = ref(null);
const inputEl = ref(null);

const roles = computed(() => {
  if (authStore.roles && authStore.roles.length) return authStore.roles;
  try {
    return JSON.parse(Cookies.get('roles') || '[]');
  } catch {
    return [];
  }
});

const suggestions = computed(() => {
  if (roles.value.includes('ROLE_ENTREPRENEUR')) {
    return [
      '¿Cómo publico una nueva actividad?',
      '¿Para qué sirve Suscripciones?',
      '¿Qué veo en Estadísticas?'
    ];
  }
  if (roles.value.includes('ROLE_ADMIN')) {
    return [
      '¿Qué puedo hacer como administrador?',
      '¿Cómo elimino un comentario?',
      '¿Qué actividades hay publicadas?'
    ];
  }
  return [
    'Quiero una aventura para este fin de semana',
    '¿Qué actividades acuáticas hay?',
    '¿Para qué sirve el corazón y Favoritos?'
  ];
});

const welcome = {
  role: 'model',
  text: '¡Hola! Soy **Aventi**, tu asistente de AventuraPE. Puedo recomendarte aventuras y explicarte para qué sirve cada pantalla y botón. ¿En qué te ayudo?'
};

function save() {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.value.slice(-30)));
  } catch { /* sin almacenamiento disponible */ }
}

function load() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '[]');
    messages.value = Array.isArray(saved) && saved.length ? saved : [welcome];
  } catch {
    messages.value = [welcome];
  }
}

function scrollDown() {
  nextTick(() => {
    if (messagesEl.value) messagesEl.value.scrollTop = messagesEl.value.scrollHeight;
  });
}

function toggle() {
  open.value = !open.value;
  if (open.value) {
    scrollDown();
    nextTick(() => inputEl.value && inputEl.value.focus());
  }
}

function reset() {
  messages.value = [welcome];
  save();
}

async function send(text) {
  const message = (text ?? input.value).trim();
  if (!message || loading.value) return;
  if (message.length > MAX_CHARS) {
    messages.value.push({ role: 'model', text: `Tu mensaje es muy largo. Intenta con menos de ${MAX_CHARS} caracteres.`, error: true });
    return;
  }

  // el historial va sin el saludo inicial ni los mensajes de error
  const history = messages.value
    .filter(m => m !== welcome && !m.error && m.text !== welcome.text)
    .map(m => ({ role: m.role, text: m.text }));

  messages.value.push({ role: 'user', text: message });
  input.value = '';
  loading.value = true;
  scrollDown();

  try {
    const { data } = await http.post('/assistant/chat', { message, page: route.path, history });
    messages.value.push({ role: 'model', text: data.reply });
  } catch (error) {
    const reply = error?.response?.data?.reply;
    messages.value.push({
      role: 'model',
      error: true,
      text: reply || 'No pude conectarme con el asistente. Revisa tu conexión e inténtalo otra vez.'
    });
  } finally {
    loading.value = false;
    save();
    scrollDown();
    nextTick(() => inputEl.value && inputEl.value.focus());
  }
}

function escapeHtml(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Markdown mínimo y seguro: negritas, listas "- " y enlaces internos [texto](/ruta)
function render(text) {
  const lines = escapeHtml(text).split('\n');
  const html = [];
  let inList = false;
  for (const raw of lines) {
    let line = raw
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\[([^\]]+)\]\((\/[A-Za-z0-9_\-/]*)\)/g, '<a href="$2" data-route="$2">$1</a>');
    const item = line.match(/^\s*[-*]\s+(.*)$/);
    if (item) {
      if (!inList) { html.push('<ul>'); inList = true; }
      html.push(`<li>${item[1]}</li>`);
    } else {
      if (inList) { html.push('</ul>'); inList = false; }
      if (line.trim()) html.push(`<p>${line}</p>`);
    }
  }
  if (inList) html.push('</ul>');
  return html.join('');
}

function onMessageClick(event) {
  const link = event.target.closest('a[data-route]');
  if (link) {
    event.preventDefault();
    router.push(link.dataset.route);
    if (window.innerWidth < 600) open.value = false;
  }
}

onMounted(() => {
  load();
  scrollDown();
});
watch(open, v => v && scrollDown());
</script>

<template>
  <div class="aventi">
    <transition name="aventi-pop">
      <section v-if="open" class="aventi-panel" role="dialog" aria-label="Asistente virtual Aventi">
        <header class="aventi-header">
          <div class="aventi-avatar" aria-hidden="true"><i class="pi pi-compass"></i></div>
          <div class="aventi-title">
            <strong>Aventi</strong>
            <span>Asistente de AventuraPE</span>
          </div>
          <button class="aventi-icon-btn" type="button" title="Nueva conversación" aria-label="Nueva conversación" @click="reset">
            <i class="pi pi-refresh"></i>
          </button>
          <button class="aventi-icon-btn" type="button" title="Cerrar" aria-label="Cerrar chat" @click="toggle">
            <i class="pi pi-times"></i>
          </button>
        </header>

        <div ref="messagesEl" class="aventi-messages" @click="onMessageClick">
          <div v-for="(m, i) in messages" :key="i" class="aventi-row" :class="m.role === 'user' ? 'is-user' : 'is-bot'">
            <div class="aventi-bubble" :class="{ 'is-error': m.error }" v-html="render(m.text)"></div>
          </div>
          <div v-if="loading" class="aventi-row is-bot">
            <div class="aventi-bubble aventi-typing" aria-label="Aventi está escribiendo"><span></span><span></span><span></span></div>
          </div>
          <div v-if="messages.length <= 1 && !loading" class="aventi-chips">
            <button v-for="s in suggestions" :key="s" type="button" @click="send(s)">{{ s }}</button>
          </div>
        </div>

        <form class="aventi-form" @submit.prevent="send()">
          <input
            ref="inputEl"
            v-model="input"
            type="text"
            :maxlength="MAX_CHARS"
            placeholder="Pregunta sobre aventuras o la plataforma..."
            :disabled="loading"
            autocomplete="off"
          />
          <button type="submit" :disabled="loading || !input.trim()" aria-label="Enviar">
            <i class="pi pi-send"></i>
          </button>
        </form>
        <p class="aventi-note">Solo respondo sobre AventuraPE · Respuestas generadas por IA</p>
      </section>
    </transition>

    <button class="aventi-fab" type="button" :aria-expanded="open" aria-label="Abrir asistente virtual" @click="toggle">
      <i class="pi" :class="open ? 'pi-times' : 'pi-comments'"></i>
      <span v-if="!open">Asistente</span>
    </button>
  </div>
</template>

<style scoped>
.aventi {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 1000;
  font-family: 'Nunito', sans-serif;
}

.aventi-fab {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
  padding: 14px 20px;
  border: none;
  border-radius: 999px;
  background: linear-gradient(120deg var(--ai-in-oklab), var(--ai-violet, #5b3df5), var(--ai-teal, #0b7f77));
  color: #fff;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 10px 26px -8px rgb(91 61 245 / 0.8);
  transition: transform 0.15s ease, box-shadow 0.15s ease, scale 0.15s ease;
}
.aventi-fab:hover { transform: translateY(-2px); box-shadow: 0 14px 30px -8px rgb(91 61 245 / 0.95); }
.aventi-fab:active { scale: 0.97; }
.aventi-fab .pi { font-size: 1.15rem; }
/* dos ondas al cargar la página para que se note dónde está el asistente; luego queda quieto */
.aventi-fab::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: 0 0 0 2px var(--ai-violet, #5b3df5);
  opacity: 0;
  pointer-events: none;
}
@media (prefers-reduced-motion: no-preference) {
  .aventi-fab::before { animation: aventi-ping 1.3s ease-out 0.6s 2; }
}
@keyframes aventi-ping {
  from { opacity: 0.7; scale: 1; }
  to { opacity: 0; scale: 1.35 1.7; }
}
.aventi :where(button, input, a):focus-visible { outline: 3px solid var(--ai-violet, #5b3df5); outline-offset: 3px; }
.aventi-header :where(button):focus-visible { outline-color: var(--ai-mint, #7ef0e0); }

.aventi-panel {
  position: absolute;
  right: 0;
  bottom: 64px;
  width: 370px;
  height: 540px;
  max-height: calc(100vh - 110px);
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 18px;
  overflow: hidden;
  box-shadow: 0 1px 2px rgb(21 15 46 / 0.2), 0 24px 60px -18px rgb(91 61 245 / 0.7);
}

.aventi-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  background:
    radial-gradient(70% 140% at 0% 0%, rgb(91 61 245 / 0.6), transparent 60%),
    radial-gradient(60% 140% at 100% 100%, rgb(11 127 119 / 0.7), transparent 60%),
    var(--ai-night, #150f2e);
  color: #fff;
}
.aventi-avatar {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: conic-gradient(from 210deg var(--ai-in-oklab), var(--ai-violet, #5b3df5), var(--ai-teal, #0b7f77), var(--ai-violet-deep, #3d2bb8), var(--ai-violet, #5b3df5));
  box-shadow: 0 0 0 3px rgb(185 166 255 / 0.25), 0 0 20px rgb(126 240 224 / 0.45);
  font-size: 1.2rem;
}
.aventi-title { display: flex; flex-direction: column; flex: 1; line-height: 1.2; }
.aventi-title span { font-size: 0.75rem; opacity: 0.85; }
.aventi-icon-btn {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: #fff;
  cursor: pointer;
}
.aventi-icon-btn:hover { background: rgba(255, 255, 255, 0.2); }

.aventi-messages {
  flex: 1;
  overflow-y: auto;
  padding: 14px;
  background: var(--ai-tint, #f4f1ff);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.aventi-row { display: flex; }
@media (prefers-reduced-motion: no-preference) {
  .aventi-row { animation: aventi-in 0.32s cubic-bezier(0.2, 0.8, 0.2, 1) backwards; }
}
@keyframes aventi-in {
  from { opacity: 0; translate: 0 10px; scale: 0.97; }
}
.aventi-row.is-user { justify-content: flex-end; }
.aventi-bubble {
  max-width: 86%;
  padding: 10px 13px;
  border-radius: 16px;
  font-size: 0.92rem;
  line-height: 1.45;
  color: var(--ai-ink, #2a1b5e);
  background: #fff;
  border: 1px solid #e3dcfb;
  border-bottom-left-radius: 4px;
  box-shadow: 0 1px 2px rgb(42 27 94 / 0.06);
  word-wrap: break-word;
}
.is-user .aventi-bubble {
  background: linear-gradient(135deg var(--ai-in-oklab), var(--ai-violet, #5b3df5), var(--ai-violet-deep, #3d2bb8));
  color: #fff;
  border: none;
  border-bottom-left-radius: 16px;
  border-bottom-right-radius: 4px;
}
.aventi-bubble.is-error { background: #fdecec; border-color: #f3b9b9; color: #8a2a2a; }
.aventi-bubble :deep(p) { margin: 0 0 6px; }
.aventi-bubble :deep(p:last-child) { margin-bottom: 0; }
.aventi-bubble :deep(ul) { margin: 4px 0 6px; padding-left: 18px; }
.aventi-bubble :deep(li) { margin-bottom: 3px; }
.aventi-bubble :deep(a) { color: var(--ai-violet, #5b3df5); font-weight: 700; text-decoration: underline; }
.is-user .aventi-bubble :deep(a) { color: #fff; }

.aventi-typing { display: flex; gap: 5px; padding: 14px 16px; }
.aventi-typing span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--ai-violet, #5b3df5);
  animation: aventi-bounce 1.2s infinite ease-in-out;
}
@media (prefers-reduced-motion: reduce) {
  .aventi-typing span { animation-duration: 3.6s; }
}
.aventi-typing span:nth-child(2) { animation-delay: 0.15s; }
.aventi-typing span:nth-child(3) { animation-delay: 0.3s; }
@keyframes aventi-bounce {
  0%, 60%, 100% { transform: translateY(0); opacity: 0.5; }
  30% { transform: translateY(-5px); opacity: 1; }
}

.aventi-chips { display: flex; flex-direction: column; gap: 8px; margin-top: 4px; }
.aventi-chips button {
  text-align: left;
  padding: 9px 12px;
  border: 1.5px solid rgb(91 61 245 / 0.3);
  border-radius: 12px;
  background: #fff;
  color: var(--ai-ink, #2a1b5e);
  font: inherit;
  font-size: 0.87rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease, scale 0.15s ease;
}
.aventi-chips button:hover { background: var(--ai-violet, #5b3df5); border-color: var(--ai-violet, #5b3df5); color: #fff; }
.aventi-chips button:active { scale: 0.98; }

.aventi-form {
  display: flex;
  gap: 8px;
  padding: 10px 12px 4px;
  background: #fff;
  border-top: 1px solid #e3dcfb;
}
.aventi-form input {
  flex: 1;
  min-width: 0;
  padding: 10px 14px;
  border: 1.5px solid rgb(91 61 245 / 0.3);
  border-radius: 999px;
  font: inherit;
  font-size: 0.9rem;
  color: var(--ai-ink, #2a1b5e);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.aventi-form input:focus-visible { border-color: var(--ai-violet, #5b3df5); box-shadow: 0 0 0 5px rgb(91 61 245 / 0.12); outline-offset: 1px; }
.aventi-form button {
  width: 42px;
  height: 42px;
  border: none;
  border-radius: 50%;
  background: linear-gradient(135deg var(--ai-in-oklab), var(--ai-violet, #5b3df5), var(--ai-teal, #0b7f77));
  color: #fff;
  cursor: pointer;
  transition: scale 0.15s ease, opacity 0.15s ease;
}
.aventi-form button:active:not(:disabled) { scale: 0.93; }
.aventi-form button:disabled { opacity: 0.45; cursor: default; }
.aventi-note { margin: 0; padding: 4px 12px 8px; font-size: 0.7rem; text-align: center; color: #6b6494; background: #fff; }

.aventi-pop-enter-active, .aventi-pop-leave-active { transition: opacity 0.18s ease, transform 0.18s ease; }
.aventi-pop-enter-from, .aventi-pop-leave-to { opacity: 0; transform: translateY(12px) scale(0.97); }

@media (max-width: 600px) {
  .aventi { right: 12px; bottom: 12px; }
  .aventi-panel { position: fixed; inset: 0; width: 100%; height: 100%; max-height: none; border-radius: 0; }
  .aventi-fab span { display: none; }
  .aventi-fab { padding: 15px; }
}
</style>
