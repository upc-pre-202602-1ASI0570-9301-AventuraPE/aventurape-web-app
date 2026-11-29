import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';

vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }), useRoute: () => ({ path: '/adventurer/posts/1' }) }));
vi.mock('@/shared/services/http-common.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }
}));

import http from '@/shared/services/http-common.js';
import ActivityDetail from '@/domains/postManagement/adventurer/views/activity-detail.component.vue';
import { publicationsResponse, httpError } from '../fixtures.js';

const comments = [
  { id: 10, content: 'Excelente guía', rating: 5, adventureId: 5 },
  { id: 11, content: 'Muy bonito', rating: 4, adventureId: 5 },
  { id: 12, content: 'Regular', rating: 3, adventureId: 6 }
];

let summaryResponse;

function routes() {
  http.get.mockImplementation(url => {
    if (url === '/publication/1') return Promise.resolve({ data: publicationsResponse[0] });
    if (url === '/publication/1/comments') return Promise.resolve({ data: comments });
    if (url === '/users/5') return Promise.resolve({ data: { username: 'lucia' } });
    if (url === '/users/6') return Promise.reject(httpError(404));
    if (url === '/assistant/reviews-summary/1') {
      return summaryResponse instanceof Error ? Promise.reject(summaryResponse) : Promise.resolve({ data: summaryResponse });
    }
    return Promise.reject(httpError(404));
  });
  http.post.mockResolvedValue({ data: {} });
}

const mountDetail = () => mount(ActivityDetail, {
  global: {
    mocks: { $route: { params: { id: '1' } }, $router: { push: vi.fn() } },
    stubs: {
      Panel: { template: '<div class="panel-stub"><slot /></div>' },
      TabMenu: true,
      CommentsList: { props: ['reviews'], template: '<ul class="comments-stub"><li v-for="r in reviews" :key="r.id">{{ r.userName }}: {{ r.comment }}</li></ul>' },
      MakeComment: { name: 'MakeComment', template: '<div class="make-comment-stub" />' }
    }
  }
});

describe('Regresión: Detalle de actividad', () => {
  beforeEach(() => {
    summaryResponse = {
      aiGenerated: true, reviewCount: 3, averageRating: 4, summary: 'Guías excelentes.',
      highlights: ['Guías'], concerns: [], idealFor: null
    };
    routes();
  });

  it('sigue mostrando título, duración, plazas y precio con dos decimales', async () => {
    const wrapper = mountDetail();
    await flushPromises();

    expect(wrapper.find('.product-title').text()).toBe('Kayak en Paracas');
    expect(wrapper.find('.activity-meta').text()).toContain('2h');
    expect(wrapper.find('.activity-meta').text()).toContain('6 plazas disponibles');
    expect(wrapper.find('.meta-item.price').text()).toBe('S/. 80.00');
  });

  it('sigue cargando los comentarios con el nombre de cada usuario (y cache por usuario)', async () => {
    const wrapper = mountDetail();
    await flushPromises();

    const items = wrapper.findAll('.comments-stub li').map(li => li.text());
    expect(items).toEqual(['lucia: Excelente guía', 'lucia: Muy bonito', 'Usuario 6: Regular']);
    expect(http.get.mock.calls.filter(([url]) => url === '/users/5')).toHaveLength(1);
  });

  it('publicar una reseña sigue enviando el comentario y lo agrega arriba', async () => {
    localStorage.setItem('userId', '5');
    localStorage.setItem('username', 'lucia');
    const wrapper = mountDetail();
    await flushPromises();

    wrapper.vm.activeTabIndex = 1;
    await flushPromises();
    wrapper.findComponent({ name: 'MakeComment' }).vm.$emit('submit-review', { content: 'Volvería', rating: 5 });
    await flushPromises();

    expect(http.post).toHaveBeenCalledWith('/publication/1/add-comment', {
      publicationId: 1, content: 'Volvería', rating: 5, adventureId: 5
    });
    expect(wrapper.vm.activity.reviews[0]).toMatchObject({ userName: 'lucia', comment: 'Volvería', rating: 5 });
    expect(wrapper.vm.activeTabIndex).toBe(0);
    localStorage.clear();
  });

  it('muestra el resumen de reseñas con IA y lo refresca tras publicar una reseña', async () => {
    const wrapper = mountDetail();
    await flushPromises();

    expect(wrapper.find('[data-test="ai-review-summary"]').text()).toContain('Guías excelentes.');
    const summaryCalls = () => http.get.mock.calls.filter(([url]) => url === '/assistant/reviews-summary/1').length;
    expect(summaryCalls()).toBe(1);

    await wrapper.vm.addReview({ content: 'Genial', rating: 5 });
    await flushPromises();
    expect(summaryCalls()).toBe(2);
  });

  it('si el resumen con IA falla, el detalle y los comentarios siguen visibles', async () => {
    summaryResponse = httpError(500);
    const wrapper = mountDetail();
    await flushPromises();

    expect(wrapper.find('[data-test="ai-review-summary"]').exists()).toBe(false);
    expect(wrapper.find('.product-title').text()).toBe('Kayak en Paracas');
    expect(wrapper.findAll('.comments-stub li')).toHaveLength(3);
  });

  it('si publicar la reseña falla, no la agrega ni refresca el resumen', async () => {
    http.post.mockRejectedValue(httpError(500));
    const wrapper = mountDetail();
    await flushPromises();

    await wrapper.vm.addReview({ content: 'Genial', rating: 5 });
    await flushPromises();
    expect(wrapper.vm.activity.reviews).toHaveLength(3);
    expect(http.get.mock.calls.filter(([url]) => url === '/assistant/reviews-summary/1')).toHaveLength(1);
  });
});
