import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('vue-router', () => ({ useRouter: () => ({ push }), useRoute: () => ({ path: '/buscar' }) }));
vi.mock('@/shared/services/http-common.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }
}));

import http from '@/shared/services/http-common.js';
import ActivityCardList from '@/domains/postManagement/adventurer/views/activity-card-list.component.vue';
import { publicationsResponse, suggestion, httpError } from '../fixtures.js';

const mountList = () => mount(ActivityCardList, {
  attachTo: document.body,
  global: { mocks: { $router: { push } } }
});

describe('Regresión: Buscar actividades', () => {
  beforeEach(() => {
    http.get.mockResolvedValue({ data: publicationsResponse });
    http.post.mockResolvedValue({ data: { aiGenerated: true, message: 'Buscas vuelos', items: [suggestion(2)] } });
  });

  it('sigue mostrando todas las actividades y el contador', async () => {
    const wrapper = mountList();
    await flushPromises();

    expect(http.get).toHaveBeenCalledWith('/publication/all-publications');
    expect(wrapper.findAll('.product-card')).toHaveLength(2);
    expect(wrapper.find('.items-count').text()).toBe('2 de 2 Actividades');
    wrapper.unmount();
  });

  it('el buscador por título sigue filtrando sin distinguir mayúsculas', async () => {
    const wrapper = mountList();
    await flushPromises();
    await wrapper.find('.search-input').setValue('PARAPENTE');

    expect(wrapper.findAll('.product-card')).toHaveLength(1);
    expect(wrapper.find('.product-title').text()).toBe('Parapente en Miraflores');
    expect(wrapper.find('.items-count').text()).toBe('1 de 2 Actividades');
    wrapper.unmount();
  });

  it('sin coincidencias muestra el mensaje y "Limpiar búsqueda" restaura la lista', async () => {
    const wrapper = mountList();
    await flushPromises();
    await wrapper.find('.search-input').setValue('buceo');

    expect(wrapper.find('.no-results').text()).toContain('No se encontraron actividades para "buceo"');
    await wrapper.find('.reset-search-btn').trigger('click');
    expect(wrapper.findAll('.product-card')).toHaveLength(2);
    wrapper.unmount();
  });

  it('DETALLE sigue llevando al detalle de la actividad', async () => {
    const wrapper = mountList();
    await flushPromises();
    await wrapper.findAll('.detail-btn')[0].trigger('click');

    expect(push).toHaveBeenCalledWith({ name: 'activity-detail', params: { id: 1 } });
    wrapper.unmount();
  });

  it('el cambio de vista lista/cuadrícula sigue funcionando', async () => {
    const wrapper = mountList();
    await flushPromises();
    await wrapper.find('.list-view-btn').trigger('click');

    expect(wrapper.find('.product-grid').classes()).toContain('list-view');
    wrapper.unmount();
  });

  it('incluye la búsqueda inteligente y sus resultados no alteran la lista normal', async () => {
    const wrapper = mountList();
    await flushPromises();

    await wrapper.find('[data-test="ai-search-input"]').setValue('quiero volar');
    await wrapper.find('[data-test="ai-smart-search"] form').trigger('submit');
    await flushPromises();

    expect(http.post).toHaveBeenCalledWith('/assistant/search', { query: 'quiero volar' });
    expect(wrapper.findAll('[data-test="ai-suggestion"]')).toHaveLength(1);
    expect(wrapper.findAll('.product-card')).toHaveLength(2);
    expect(wrapper.find('.items-count').text()).toBe('2 de 2 Actividades');
    wrapper.unmount();
  });

  it('hay una sola barra de búsqueda: la misma filtra por nombre y busca con IA', async () => {
    const wrapper = mountList();
    await flushPromises();

    expect(wrapper.findAll('input')).toHaveLength(1);
    expect(wrapper.find('.search-input').attributes('data-test')).toBe('ai-search-input');
    wrapper.unmount();
  });

  it('al cambiar el texto se cierran los resultados de IA y vuelve el filtro por nombre', async () => {
    const wrapper = mountList();
    await flushPromises();
    await wrapper.find('.search-input').setValue('quiero volar');
    await wrapper.find('[data-test="ai-smart-search"] form').trigger('submit');
    await flushPromises();
    expect(wrapper.find('[data-test="ai-results"]').exists()).toBe(true);

    await wrapper.find('.search-input').setValue('kayak');
    await flushPromises();

    expect(wrapper.find('[data-test="ai-results"]').exists()).toBe(false);
    expect(wrapper.findAll('.product-card')).toHaveLength(1);
    expect(wrapper.find('.items-count').text()).toBe('1 de 2 Actividades');
    wrapper.unmount();
  });

  it('sin coincidencias por nombre ofrece buscar con IA con ese mismo texto', async () => {
    const wrapper = mountList();
    await flushPromises();
    await wrapper.find('.search-input').setValue('algo para volar en pareja');
    expect(wrapper.find('.no-results').exists()).toBe(true);

    await wrapper.find('.ask-ai-btn').trigger('click');
    await flushPromises();

    expect(http.post).toHaveBeenCalledWith('/assistant/search', { query: 'algo para volar en pareja' });
    expect(wrapper.findAll('[data-test="ai-suggestion"]')).toHaveLength(1);
    expect(wrapper.findAll('.product-card')).toHaveLength(2);
    wrapper.unmount();
  });

  it('el botón de limpiar de la barra borra el texto y restaura la lista', async () => {
    const wrapper = mountList();
    await flushPromises();
    await wrapper.find('.search-input').setValue('parapente');
    expect(wrapper.findAll('.product-card')).toHaveLength(1);

    await wrapper.find('[data-test="ai-search-clear"]').trigger('click');

    expect(wrapper.find('.search-input').element.value).toBe('');
    expect(wrapper.findAll('.product-card')).toHaveLength(2);
    wrapper.unmount();
  });

  it('si la búsqueda con IA falla, la lista normal sigue funcionando', async () => {
    http.post.mockRejectedValue(httpError(502));
    const wrapper = mountList();
    await flushPromises();

    await wrapper.find('[data-test="ai-search-input"]').setValue('kayak');
    await wrapper.find('[data-test="ai-smart-search"] form').trigger('submit');
    await flushPromises();

    expect(wrapper.find('[data-test="ai-error"]').exists()).toBe(true);
    await wrapper.find('.search-input').setValue('kayak');
    expect(wrapper.findAll('.product-card')).toHaveLength(1);
    wrapper.unmount();
  });
});
