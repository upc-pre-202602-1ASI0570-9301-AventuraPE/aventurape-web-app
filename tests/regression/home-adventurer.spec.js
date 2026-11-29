import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('vue-router', () => ({ useRouter: () => ({ push }), useRoute: () => ({ path: '/adventurous-home' }) }));
vi.mock('@/shared/services/http-common.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }
}));

import http from '@/shared/services/http-common.js';
import HomeAdventurer from '@/domains/postManagement/adventurer/views/home-adventurer.component.vue';
import { publicationsResponse, suggestion, httpError } from '../fixtures.js';

const users = [
  { id: 2, username: 'emprendedor_cusco', roles: ['ROLE_ENTREPRENEUR'] },
  { id: 5, username: 'lucia', roles: ['ROLE_ADVENTUROUS'] }
];

function routes({ recommendations } = {}) {
  http.get.mockImplementation(url => {
    if (url === '/publication/all-publications') return Promise.resolve({ data: publicationsResponse });
    if (url === '/users') return Promise.resolve({ data: users });
    if (url === '/assistant/recommendations') {
      return recommendations instanceof Error ? Promise.reject(recommendations)
        : Promise.resolve({ data: recommendations ?? { aiGenerated: true, message: 'Para ti', items: [suggestion(9)] } });
    }
    return Promise.reject(httpError(404));
  });
}

const mountHome = () => mount(HomeAdventurer, {
  global: {
    mocks: { $router: { push } },
    stubs: {
      Carousel: { props: ['value'], template: '<div class="carousel-stub">{{ value.length }} slides</div>' },
      TabMenu: true,
      ActivityCard: { props: ['id', 'title', 'price'], template: '<div class="activity-card-stub">{{ title }} - {{ price }}</div>' },
      EntrepreneurCard: { props: ['name'], template: '<div class="entrepreneur-stub">{{ name }}</div>' }
    }
  }
});

describe('Regresión: Home del aventurero', () => {
  beforeEach(() => routes());

  it('sigue listando las actividades del backend con su id y precio', async () => {
    const wrapper = mountHome();
    await flushPromises();

    const cards = wrapper.findAll('.activity-card-stub');
    expect(cards).toHaveLength(2);
    expect(cards[0].text()).toBe('Kayak en Paracas - 80');
    expect(wrapper.vm.activities[0]).toMatchObject({ id: 1, title: 'Kayak en Paracas', people: 6, timeDuration: 120 });
    // imagen vacía usa la imagen por defecto
    expect(wrapper.vm.activities[1].image).toContain('usercard.png');
  });

  it('sigue armando el carrusel con las actividades', async () => {
    const wrapper = mountHome();
    await flushPromises();

    expect(wrapper.find('.carousel-stub').text()).toBe('2 slides');
  });

  it('sigue filtrando solo emprendedores en la pestaña Emprendedores', async () => {
    const wrapper = mountHome();
    await flushPromises();
    wrapper.vm.changeTab(1);
    await flushPromises();

    const entrepreneurs = wrapper.findAll('.entrepreneur-stub');
    expect(entrepreneurs).toHaveLength(1);
    expect(entrepreneurs[0].text()).toBe('emprendedor_cusco');
  });

  it('muestra las recomendaciones con IA encima de las pestañas', async () => {
    const wrapper = mountHome();
    await flushPromises();

    const recs = wrapper.find('[data-test="ai-recommendations"]');
    expect(recs.exists()).toBe(true);
    expect(recs.text()).toContain('Actividad 9');
  });

  it('si las recomendaciones fallan, el home sigue mostrando las actividades', async () => {
    routes({ recommendations: httpError(500) });
    const wrapper = mountHome();
    await flushPromises();

    expect(wrapper.find('[data-test="ai-recommendations"]').exists()).toBe(false);
    expect(wrapper.findAll('.activity-card-stub')).toHaveLength(2);
  });

  it('si el catálogo falla, muestra el estado vacío como antes', async () => {
    http.get.mockRejectedValue(httpError(500));
    const wrapper = mountHome();
    await flushPromises();

    expect(wrapper.find('.empty-state').text()).toContain('No hay actividades disponibles');
  });
});
