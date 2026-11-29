import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';

vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }), useRoute: () => ({ path: '/buscar' }) }));
vi.mock('@/shared/services/http-common.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }
}));

import http from '@/shared/services/http-common.js';
import AiRevealText from '@/domains/assistant/components/ai-reveal-text.component.vue';
import AiRecommendations from '@/domains/assistant/components/ai-recommendations.component.vue';
import AiSmartSearch from '@/domains/assistant/components/ai-smart-search.component.vue';
import AiReviewSummary from '@/domains/assistant/components/ai-review-summary.component.vue';
import AiDescriptionHelper from '@/domains/assistant/components/ai-description-helper.component.vue';
import { followPointer, staggerStyle } from '@/domains/assistant/utils/motion.js';
import { suggestion } from '../fixtures.js';

const pending = () => new Promise(() => {});

describe('Diseño de la IA: texto que se revela', () => {
  it('conserva el texto completo y numera cada palabra para escalonarla', () => {
    const wrapper = mount(AiRevealText, { props: { text: 'Rema por la  bahía de Paracas.' } });

    expect(wrapper.text()).toBe('Rema por la bahía de Paracas.');
    const words = wrapper.findAll('span');
    expect(words).toHaveLength(6);
    expect(words[0].attributes('style')).toContain('--i: 0');
    expect(words[5].attributes('style')).toContain('--i: 5');
    expect(wrapper.element.tagName).toBe('P');
  });

  it('con texto vacío no pinta palabras', () => {
    expect(mount(AiRevealText, { props: { text: '' } }).findAll('span')).toHaveLength(0);
  });
});

describe('Diseño de la IA: estados de carga accesibles', () => {
  beforeEach(() => {
    http.get.mockReturnValue(pending());
    http.post.mockReturnValue(pending());
  });

  it('recomendaciones: marca aria-busy, usa <progress> con nombre y esqueletos ocultos a lectores', () => {
    const wrapper = mount(AiRecommendations);
    const section = wrapper.find('[data-test="ai-recommendations"]');

    expect(section.attributes('aria-busy')).toBe('true');
    expect(wrapper.find('progress').attributes('aria-label')).toBe('Buscando aventuras a tu medida');
    expect(wrapper.findAll('.ai-skeleton').length).toBeGreaterThan(0);
    expect(wrapper.findAll('.ai-recs-skeleton').every(s => s.attributes('aria-hidden') === 'true')).toBe(true);
    expect(wrapper.find('[data-test="ai-refresh"]').attributes('disabled')).toBeDefined();
  });

  it('recomendaciones: al terminar quita aria-busy y los esqueletos', async () => {
    http.get.mockResolvedValue({ data: { aiGenerated: true, message: 'Para ti', items: [suggestion(1)] } });
    const wrapper = mount(AiRecommendations);
    await flushPromises();

    expect(wrapper.find('[data-test="ai-recommendations"]').attributes('aria-busy')).toBe('false');
    expect(wrapper.findAll('.ai-skeleton')).toHaveLength(0);
    expect(wrapper.find('.ai-stagger').exists()).toBe(true);
  });

  it('resumen de reseñas: muestra esqueletos y <progress> mientras lee', () => {
    const wrapper = mount(AiReviewSummary, { props: { publicationId: 3 } });

    expect(wrapper.find('[data-test="ai-review-summary"]').attributes('aria-busy')).toBe('true');
    expect(wrapper.find('progress').attributes('aria-label')).toBe('Leyendo las reseñas');
  });

  it('búsqueda: muestra esqueletos mientras busca y deshabilita el botón', async () => {
    const wrapper = mount(AiSmartSearch);
    await wrapper.find('[data-test="ai-search-input"]').setValue('kayak');
    await wrapper.find('form').trigger('submit');

    expect(wrapper.find('[data-test="ai-loading"]').exists()).toBe(true);
    expect(wrapper.find('.smart-search-bar').attributes('aria-busy')).toBe('true');
    expect(wrapper.find('[data-test="ai-search-submit"]').attributes('disabled')).toBeDefined();
  });
});

describe('Diseño de la IA: anuncios para lectores de pantalla', () => {
  it('búsqueda: anuncia lo que entendió y cuántas actividades encontró', async () => {
    http.post.mockResolvedValue({ data: { aiGenerated: true, message: 'Buscas kayak barato', items: [suggestion(1), suggestion(2)] } });
    const wrapper = mount(AiSmartSearch);
    const status = wrapper.find('[role="status"]');
    expect(status.text()).toBe('');

    await wrapper.find('[data-test="ai-search-input"]').setValue('kayak barato');
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(status.text()).toBe('Buscas kayak barato 2 actividades encontradas.');
  });

  it('búsqueda: con un solo resultado usa singular, y sin resultados solo el mensaje', async () => {
    http.post.mockResolvedValueOnce({ data: { aiGenerated: true, message: 'Buscas surf', items: [suggestion(1)] } });
    const wrapper = mount(AiSmartSearch);
    await wrapper.find('[data-test="ai-search-input"]').setValue('surf');
    await wrapper.find('form').trigger('submit');
    await flushPromises();
    expect(wrapper.find('[role="status"]').text()).toBe('Buscas surf 1 actividad encontrada.');

    http.post.mockResolvedValueOnce({ data: { aiGenerated: true, message: 'No encontré actividades', items: [] } });
    await wrapper.find('form').trigger('submit');
    await flushPromises();
    expect(wrapper.find('[role="status"]').text()).toBe('No encontré actividades');
  });

  it('redactor: anuncia cuando la descripción está lista y cuando se copió', async () => {
    http.post.mockResolvedValue({ data: { description: 'Rema por la bahía.', message: null } });
    const wrapper = mount(AiDescriptionHelper, { props: { publication: { nameActivity: 'Kayak' } } });
    await wrapper.find('[data-test="ai-writer-open"]').trigger('click');
    await wrapper.find('[data-test="ai-writer-generate"]').trigger('click');
    await flushPromises();
    expect(wrapper.find('[role="status"]').text()).toBe('La descripción sugerida está lista.');

    await wrapper.find('[data-test="ai-writer-use"]').trigger('click');
    expect(wrapper.find('[role="status"]').text()).toBe('Descripción copiada al formulario.');
  });
});

describe('Diseño de la IA: utilidades de movimiento', () => {
  it('staggerStyle pasa el índice (desde 1) cuando el navegador no trae sibling-index()', () => {
    // jsdom no soporta sibling-index(), así que debe usarse el respaldo
    expect(staggerStyle(0)).toEqual({ '--sibling-index': 1 });
    expect(staggerStyle(3)).toEqual({ '--sibling-index': 4 });
  });

  it('followPointer coloca la luz bajo el puntero y la ignora en pantallas táctiles', () => {
    const el = document.createElement('div');
    el.getBoundingClientRect = () => ({ left: 100, top: 50 });

    followPointer({ currentTarget: el, clientX: 260, clientY: 90, pointerType: 'mouse' });
    expect(el.style.getPropertyValue('--ai-mx')).toBe('160px');
    expect(el.style.getPropertyValue('--ai-my')).toBe('40px');

    followPointer({ currentTarget: el, clientX: 500, clientY: 500, pointerType: 'touch' });
    expect(el.style.getPropertyValue('--ai-mx')).toBe('160px');
  });
});
