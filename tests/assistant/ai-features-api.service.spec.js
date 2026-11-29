import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/shared/services/http-common.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }
}));

import http from '@/shared/services/http-common.js';
import { AiFeaturesApiService, aiErrorMessage } from '@/domains/assistant/services/ai-features-api.service.js';
import { httpError } from '../fixtures.js';

describe('AiFeaturesApiService', () => {
  const api = new AiFeaturesApiService();

  beforeEach(() => {
    http.get.mockResolvedValue({ data: {} });
    http.post.mockResolvedValue({ data: {} });
  });

  it('pide el resumen de reseñas de la actividad', async () => {
    await api.getReviewsSummary(7);
    expect(http.get).toHaveBeenCalledWith('/assistant/reviews-summary/7');
  });

  it('pide las recomendaciones del usuario logueado', async () => {
    await api.getRecommendations();
    expect(http.get).toHaveBeenCalledWith('/assistant/recommendations');
  });

  it('envía la búsqueda en lenguaje natural', async () => {
    await api.smartSearch('algo acuático');
    expect(http.post).toHaveBeenCalledWith('/assistant/search', { query: 'algo acuático' });
  });

  it('convierte a número los campos del formulario y deja null los vacíos', async () => {
    await api.draftDescription({ nameActivity: 'Kayak', notes: 'con guía', timeDuration: '120', cantPeople: '', cost: '79.6' });
    expect(http.post).toHaveBeenCalledWith('/assistant/publication-description', {
      nameActivity: 'Kayak', notes: 'con guía', timeDuration: 120, cantPeople: null, cost: 80
    });
  });

  it('aiErrorMessage usa el mensaje del backend o el texto por defecto', () => {
    expect(aiErrorMessage(httpError(429, { message: 'Muy rápido' }), 'x')).toBe('Muy rápido');
    expect(aiErrorMessage(httpError(502, { reply: 'Sin IA' }), 'x')).toBe('Sin IA');
    expect(aiErrorMessage(new Error('red caída'), 'Por defecto')).toBe('Por defecto');
  });
});
