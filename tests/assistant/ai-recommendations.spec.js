import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('vue-router', () => ({ useRouter: () => ({ push }), useRoute: () => ({ path: '/' }) }));
vi.mock('@/shared/services/http-common.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }
}));

import http from '@/shared/services/http-common.js';
import AiRecommendations from '@/domains/assistant/components/ai-recommendations.component.vue';
import { suggestion, httpError } from '../fixtures.js';

describe('AiRecommendations (recomendaciones para ti)', () => {
  beforeEach(() => {
    http.get.mockResolvedValue({
      data: { aiGenerated: true, message: 'Elegidas para ti', items: [suggestion(1), suggestion(2)] }
    });
  });

  it('muestra el estado de carga mientras espera al backend', () => {
    http.get.mockReturnValue(new Promise(() => {}));
    const wrapper = mount(AiRecommendations);
    expect(wrapper.find('[data-test="ai-loading"]').exists()).toBe(true);
  });

  it('muestra las tarjetas con el motivo y la etiqueta IA', async () => {
    const wrapper = mount(AiRecommendations);
    await flushPromises();

    expect(http.get).toHaveBeenCalledWith('/assistant/recommendations');
    const cards = wrapper.findAll('[data-test="ai-suggestion"]');
    expect(cards).toHaveLength(2);
    expect(cards[0].text()).toContain('Actividad 1');
    expect(cards[0].find('[data-test="ai-reason"]').text()).toContain('Motivo 1');
    expect(cards[0].text()).toContain('S/ 100');
    expect(cards[0].text()).toContain('1 h 30 min');
    expect(wrapper.find('[data-test="ai-badge"]').exists()).toBe(true);
    expect(wrapper.find('[data-test="ai-message"]').text()).toBe('Elegidas para ti');
  });

  it('sin IA (respaldo por popularidad) no muestra la etiqueta IA', async () => {
    http.get.mockResolvedValue({ data: { aiGenerated: false, message: 'Mejor valoradas', items: [suggestion(1)] } });
    const wrapper = mount(AiRecommendations);
    await flushPromises();

    expect(wrapper.find('[data-test="ai-badge"]').exists()).toBe(false);
    expect(wrapper.findAll('[data-test="ai-suggestion"]')).toHaveLength(1);
  });

  it('"Ver detalle" lleva al detalle de la actividad', async () => {
    const wrapper = mount(AiRecommendations);
    await flushPromises();

    await wrapper.findAll('[data-test="ai-open"]')[1].trigger('click');
    expect(push).toHaveBeenCalledWith({ name: 'activity-detail', params: { id: 2 } });
  });

  it('si el backend falla, la sección se oculta sin romper la página', async () => {
    http.get.mockRejectedValue(httpError(500));
    const wrapper = mount(AiRecommendations);
    await flushPromises();

    expect(wrapper.find('[data-test="ai-recommendations"]').exists()).toBe(false);
  });

  it('si no hay actividades, la sección no se muestra', async () => {
    http.get.mockResolvedValue({ data: { aiGenerated: false, message: 'Todavía no hay actividades', items: [] } });
    const wrapper = mount(AiRecommendations);
    await flushPromises();

    expect(wrapper.find('[data-test="ai-recommendations"]').exists()).toBe(false);
  });

  it('el botón actualizar vuelve a pedir recomendaciones', async () => {
    const wrapper = mount(AiRecommendations);
    await flushPromises();
    await wrapper.find('[data-test="ai-refresh"]').trigger('click');
    await flushPromises();

    expect(http.get).toHaveBeenCalledTimes(2);
  });
});
