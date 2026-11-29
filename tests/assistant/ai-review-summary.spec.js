import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';

vi.mock('@/shared/services/http-common.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }
}));

import http from '@/shared/services/http-common.js';
import AiReviewSummary from '@/domains/assistant/components/ai-review-summary.component.vue';
import { httpError } from '../fixtures.js';

const aiSummary = {
  aiGenerated: true,
  reviewCount: 3,
  averageRating: 4.3,
  summary: 'Los aventureros destacan a los guías.',
  highlights: ['Guías atentos', 'Paisajes'],
  concerns: ['El bus llegó tarde'],
  idealFor: 'Grupos de amigos'
};

describe('AiReviewSummary (resumen de reseñas)', () => {
  beforeEach(() => {
    http.get.mockResolvedValue({ data: aiSummary });
  });

  it('no consulta nada mientras no tenga el id de la actividad', async () => {
    const wrapper = mount(AiReviewSummary, { props: { publicationId: null } });
    await flushPromises();

    expect(http.get).not.toHaveBeenCalled();
    expect(wrapper.find('[data-test="ai-review-summary"]').exists()).toBe(false);
  });

  it('muestra resumen, puntos fuertes, advertencias y para quién es', async () => {
    const wrapper = mount(AiReviewSummary, { props: { publicationId: 5 } });
    await flushPromises();

    expect(http.get).toHaveBeenCalledWith('/assistant/reviews-summary/5');
    expect(wrapper.find('[data-test="ai-summary-text"]').text()).toBe('Los aventureros destacan a los guías.');
    expect(wrapper.findAll('[data-test="ai-highlights"] li')).toHaveLength(2);
    expect(wrapper.find('[data-test="ai-concerns"]').text()).toContain('El bus llegó tarde');
    expect(wrapper.find('[data-test="ai-ideal"]').text()).toContain('Grupos de amigos');
    expect(wrapper.find('[data-test="ai-score"]').text()).toContain('4.3 · 3 reseñas');
    expect(wrapper.find('[data-test="ai-badge"]').exists()).toBe(true);
  });

  it('sin reseñas muestra la invitación y oculta puntaje y listas', async () => {
    http.get.mockResolvedValue({ data: {
      aiGenerated: false, reviewCount: 0, averageRating: null,
      summary: 'Esta actividad aún no tiene reseñas.', highlights: [], concerns: [], idealFor: null
    } });
    const wrapper = mount(AiReviewSummary, { props: { publicationId: 5 } });
    await flushPromises();

    expect(wrapper.find('[data-test="ai-summary-text"]').text()).toContain('aún no tiene reseñas');
    expect(wrapper.find('[data-test="ai-score"]').exists()).toBe(false);
    expect(wrapper.find('[data-test="ai-highlights"]').exists()).toBe(false);
    expect(wrapper.find('[data-test="ai-badge"]').exists()).toBe(false);
  });

  it('usa singular con una sola reseña', async () => {
    http.get.mockResolvedValue({ data: { ...aiSummary, reviewCount: 1, averageRating: 5 } });
    const wrapper = mount(AiReviewSummary, { props: { publicationId: 5 } });
    await flushPromises();

    expect(wrapper.find('[data-test="ai-score"]').text()).toContain('5 · 1 reseña');
  });

  it('si el backend falla, el bloque se oculta', async () => {
    http.get.mockRejectedValue(httpError(500));
    const wrapper = mount(AiReviewSummary, { props: { publicationId: 5 } });
    await flushPromises();

    expect(wrapper.find('[data-test="ai-review-summary"]').exists()).toBe(false);
  });

  it('vuelve a pedir el resumen cuando cambia refreshKey (nueva reseña)', async () => {
    const wrapper = mount(AiReviewSummary, { props: { publicationId: 5, refreshKey: 0 } });
    await flushPromises();
    await wrapper.setProps({ refreshKey: 1 });
    await flushPromises();

    expect(http.get).toHaveBeenCalledTimes(2);
  });
});
