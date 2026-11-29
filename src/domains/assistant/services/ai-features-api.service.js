import http from '@/shared/services/http-common.js';

export const AI_MAX_QUERY_CHARS = 300;
export const AI_MAX_NOTES_CHARS = 600;

/**
 * Funciones de IA de AventuraPE (además del chat de Aventi).
 * Todas pasan por el backend: la clave de Gemini nunca llega al navegador.
 */
export class AiFeaturesApiService {
    // Resumen de las reseñas de una actividad
    getReviewsSummary(publicationId) {
        return http.get(`/assistant/reviews-summary/${publicationId}`);
    }

    // Recomendaciones según favoritos y reseñas del usuario logueado
    getRecommendations() {
        return http.get('/assistant/recommendations');
    }

    // Búsqueda en lenguaje natural ("algo acuático por menos de 100 soles")
    smartSearch(query) {
        return http.post('/assistant/search', { query });
    }

    // Redacta la descripción de una actividad (solo emprendedores)
    draftDescription({ nameActivity, notes, timeDuration, cantPeople, cost }) {
        return http.post('/assistant/publication-description', {
            nameActivity,
            notes,
            timeDuration: toNumberOrNull(timeDuration),
            cantPeople: toNumberOrNull(cantPeople),
            cost: toNumberOrNull(cost)
        });
    }
}

function toNumberOrNull(value) {
    if (value === '' || value === null || value === undefined) return null;
    const number = Number(value);
    return Number.isFinite(number) ? Math.round(number) : null;
}

/** Mensaje legible de un error de la API de IA. */
export function aiErrorMessage(error, fallback) {
    const data = error?.response?.data;
    return data?.message || data?.reply || fallback;
}
