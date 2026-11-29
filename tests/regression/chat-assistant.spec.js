import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('vue-router', () => ({ useRouter: () => ({ push }), useRoute: () => ({ path: '/buscar' }) }));
vi.mock('@/shared/services/http-common.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }
}));

import http from '@/shared/services/http-common.js';
import ChatAssistant from '@/shared/components/ChatAssistant.vue';
import { httpError } from '../fixtures.js';

function mountChat() {
  const pinia = createPinia();
  setActivePinia(pinia);
  return mount(ChatAssistant, { attachTo: document.body, global: { plugins: [pinia] } });
}

async function ask(wrapper, text) {
  await wrapper.find('.aventi-form input').setValue(text);
  await wrapper.find('.aventi-form').trigger('submit');
  await flushPromises();
}

describe('Regresión: chat de Aventi (no debe verse afectado)', () => {
  beforeEach(() => {
    sessionStorage.clear();
    http.post.mockResolvedValue({ data: { reply: 'Usa **Favoritos** para guardar.' } });
  });

  it('abre el panel con el saludo y las sugerencias', async () => {
    const wrapper = mountChat();
    await wrapper.find('.aventi-fab').trigger('click');

    expect(wrapper.find('.aventi-panel').exists()).toBe(true);
    expect(wrapper.find('.aventi-messages').text()).toContain('Soy Aventi');
    expect(wrapper.findAll('.aventi-chips button').length).toBeGreaterThan(0);
    wrapper.unmount();
  });

  it('envía la pregunta al mismo endpoint con la pantalla actual y muestra la respuesta', async () => {
    const wrapper = mountChat();
    await wrapper.find('.aventi-fab').trigger('click');
    await ask(wrapper, '¿Para qué sirve Favoritos?');

    expect(http.post).toHaveBeenCalledWith('/assistant/chat', { message: '¿Para qué sirve Favoritos?', page: '/buscar', history: [] });
    const bubbles = wrapper.findAll('.aventi-bubble');
    expect(bubbles.at(-1).html()).toContain('<strong>Favoritos</strong>');
    wrapper.unmount();
  });

  it('manda el historial en la segunda pregunta', async () => {
    const wrapper = mountChat();
    await wrapper.find('.aventi-fab').trigger('click');
    await ask(wrapper, 'Hola');
    await ask(wrapper, '¿Y Estadísticas?');

    expect(http.post).toHaveBeenLastCalledWith('/assistant/chat', {
      message: '¿Y Estadísticas?',
      page: '/buscar',
      history: [{ role: 'user', text: 'Hola' }, { role: 'model', text: 'Usa **Favoritos** para guardar.' }]
    });
    wrapper.unmount();
  });

  it('si el backend falla muestra su mensaje de error', async () => {
    http.post.mockRejectedValue(httpError(429, { reply: 'Estás enviando mensajes muy rápido.' }));
    const wrapper = mountChat();
    await wrapper.find('.aventi-fab').trigger('click');
    await ask(wrapper, 'Hola');

    expect(wrapper.find('.aventi-bubble.is-error').text()).toBe('Estás enviando mensajes muy rápido.');
    wrapper.unmount();
  });

  it('los enlaces internos de la respuesta navegan con el router', async () => {
    http.post.mockResolvedValue({ data: { reply: 'Ve a [Buscar actividades](/buscar)' } });
    const wrapper = mountChat();
    await wrapper.find('.aventi-fab').trigger('click');
    await ask(wrapper, '¿Dónde busco?');
    await wrapper.find('a[data-route="/buscar"]').trigger('click');

    expect(push).toHaveBeenCalledWith('/buscar');
    wrapper.unmount();
  });
});
