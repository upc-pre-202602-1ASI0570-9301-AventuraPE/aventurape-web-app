import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('vue-router', () => ({ useRouter: () => ({ push }), useRoute: () => ({ path: '/buscar' }) }));
vi.mock('@/shared/services/http-common.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }
}));

import http from '@/shared/services/http-common.js';
import AiSmartSearch from '@/domains/assistant/components/ai-smart-search.component.vue';
import { suggestion, httpError } from '../fixtures.js';

describe('AiSmartSearch (búsqueda en lenguaje natural)', () => {
  beforeEach(() => {
    http.post.mockResolvedValue({
      data: { aiGenerated: true, message: 'Buscas algo acuático barato', items: [suggestion(1)] }
    });
  });

  it('el botón está deshabilitado mientras no haya texto', async () => {
    const wrapper = mount(AiSmartSearch);
    expect(wrapper.find('[data-test="ai-search-submit"]').attributes('disabled')).toBeDefined();

    await wrapper.find('[data-test="ai-search-input"]').setValue('   ');
    await wrapper.find('form').trigger('submit');
    expect(http.post).not.toHaveBeenCalled();
  });

  it('busca, muestra lo que entendió y los resultados', async () => {
    const wrapper = mount(AiSmartSearch);
    await wrapper.find('[data-test="ai-search-input"]').setValue('  algo en el agua barato  ');
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(http.post).toHaveBeenCalledWith('/assistant/search', { query: 'algo en el agua barato' });
    expect(wrapper.find('[data-test="ai-message"]').text()).toContain('Buscas algo acuático barato');
    expect(wrapper.find('[data-test="ai-message"]').text()).toContain('IA');
    expect(wrapper.findAll('[data-test="ai-suggestion"]')).toHaveLength(1);
    expect(wrapper.findAll('[data-test="ai-example"]')).toHaveLength(0);
  });

  it('los ejemplos lanzan la búsqueda con un clic', async () => {
    const wrapper = mount(AiSmartSearch);
    const example = wrapper.findAll('[data-test="ai-example"]')[0];
    await example.trigger('click');
    await flushPromises();

    expect(http.post).toHaveBeenCalledWith('/assistant/search', { query: example.text() });
    expect(wrapper.find('[data-test="ai-search-input"]').element.value).toBe(example.text());
  });

  it('sin coincidencias muestra el mensaje y ninguna tarjeta', async () => {
    http.post.mockResolvedValue({ data: { aiGenerated: true, message: 'No encontré actividades', items: [] } });
    const wrapper = mount(AiSmartSearch);
    await wrapper.find('[data-test="ai-search-input"]').setValue('esquí');
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(wrapper.find('[data-test="ai-message"]').text()).toContain('No encontré actividades');
    expect(wrapper.findAll('[data-test="ai-suggestion"]')).toHaveLength(0);
  });

  it('muestra el mensaje del backend cuando se supera el límite (429)', async () => {
    http.post.mockRejectedValue(httpError(429, { message: 'Estás buscando muy rápido.' }));
    const wrapper = mount(AiSmartSearch);
    await wrapper.find('[data-test="ai-search-input"]').setValue('kayak');
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(wrapper.find('[data-test="ai-error"]').text()).toBe('Estás buscando muy rápido.');
    expect(wrapper.find('[data-test="ai-results"]').exists()).toBe(false);
  });

  it('muestra un mensaje genérico si no hay conexión', async () => {
    http.post.mockRejectedValue(new Error('Network Error'));
    const wrapper = mount(AiSmartSearch);
    await wrapper.find('[data-test="ai-search-input"]').setValue('kayak');
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(wrapper.find('[data-test="ai-error"]').text()).toContain('No pude completar la búsqueda');
  });

  it('"Cerrar resultados" limpia la búsqueda y vuelve a mostrar los ejemplos', async () => {
    const wrapper = mount(AiSmartSearch);
    await wrapper.find('[data-test="ai-search-input"]').setValue('kayak');
    await wrapper.find('form').trigger('submit');
    await flushPromises();
    await wrapper.find('[data-test="ai-clear"]').trigger('click');

    expect(wrapper.find('[data-test="ai-results"]').exists()).toBe(false);
    expect(wrapper.find('[data-test="ai-search-input"]').element.value).toBe('');
    expect(wrapper.findAll('[data-test="ai-example"]').length).toBeGreaterThan(0);
  });

  it('limita la longitud del texto a 300 caracteres', () => {
    const wrapper = mount(AiSmartSearch);
    expect(wrapper.find('[data-test="ai-search-input"]').attributes('maxlength')).toBe('300');
  });
});
