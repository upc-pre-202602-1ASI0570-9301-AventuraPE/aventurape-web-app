// Datos de ejemplo con la forma real que devuelve el backend

export const publicationsResponse = [
  { Id: 1, nameActivity: 'Kayak en Paracas', description: 'Rema por la bahía de Paracas al amanecer.', cantPeople: 6, timeDuration: 120, cost: 80, image: 'kayak.jpg', entrepreneurId: 2 },
  { Id: 2, nameActivity: 'Parapente en Miraflores', description: 'Vuela sobre la Costa Verde.', cantPeople: 1, timeDuration: 30, cost: 250, image: '', entrepreneurId: 3 }
];

export const suggestion = (id, overrides = {}) => ({
  publicationId: id,
  nameActivity: `Actividad ${id}`,
  cost: 100,
  timeDuration: 90,
  cantPeople: 4,
  image: `img-${id}.jpg`,
  averageRating: 4.5,
  reason: `Motivo ${id}`,
  ...overrides
});

export const httpError = (status, data = {}) => Object.assign(new Error(`HTTP ${status}`), { response: { status, data } });
