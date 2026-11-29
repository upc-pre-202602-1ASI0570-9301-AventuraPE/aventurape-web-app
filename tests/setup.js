import { beforeEach, vi } from 'vitest';

// Los componentes registran errores esperados con console.error (p. ej. cuando la IA falla);
// se silencian para que la salida de las pruebas sea legible. Cada prueba puede revisarlos.
beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
