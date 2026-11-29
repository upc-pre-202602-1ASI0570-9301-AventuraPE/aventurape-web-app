import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';

vi.mock('@/shared/services/http-common.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }
}));

import http from '@/shared/services/http-common.js';
import AiDescriptionHelper from '@/domains/assistant/components/ai-description-helper.component.vue';
import { httpError } from '../fixtures.js';

const form = (overrides = {}) => ({ nameActivity: 'Kayak en Paracas', timeDuration: '120', cantPeople: '6', cost: '80', ...overrides });

async function openPanel(wrapper) {
  await wrapper.find('[data-test="ai-writer-open"]').trigger('click');
}

describe('AiDescriptionHelper (redactor para emprendedores)', () => {
  beforeEach(() => {
    http.post.mockResolvedValue({ data: { description: 'Rema por la bahía de Paracas.', message: null } });
  });

  it('empieza cerrado y se abre con "Redactar con IA"', async () => {
    const wrapper = mount(AiDescriptionHelper, { props: { publication: form() } });
    expect(wrapper.find('[data-test="ai-writer-notes"]').exists()).toBe(false);

    await openPanel(wrapper);
    expect(wrapper.find('[data-test="ai-writer-notes"]').exists()).toBe(true);
  });

  it('sin título pide escribirlo y no llama al backend', async () => {
    const wrapper = mount(AiDescriptionHelper, { props: { publication: form({ nameActivity: '  ' }) } });
    await openPanel(wrapper);
    await wrapper.find('[data-test="ai-writer-generate"]').trigger('click');

    expect(http.post).not.toHaveBeenCalled();
    expect(wrapper.find('[data-test="ai-writer-error"]').text()).toContain('título');
  });

  it('envía los datos del formulario y las notas, y muestra la propuesta', async () => {
    const wrapper = mount(AiDescriptionHelper, { props: { publication: form() } });
    await openPanel(wrapper);
    await wrapper.find('[data-test="ai-writer-notes"]').setValue('incluye chaleco');
    await wrapper.find('[data-test="ai-writer-generate"]').trigger('click');
    await flushPromises();

    expect(http.post).toHaveBeenCalledWith('/assistant/publication-description', {
      nameActivity: 'Kayak en Paracas', notes: 'incluye chaleco', timeDuration: 120, cantPeople: 6, cost: 80
    });
    expect(wrapper.find('[data-test="ai-writer-draft"]').text()).toContain('Rema por la bahía de Paracas.');
    expect(wrapper.find('[data-test="ai-writer-generate"]').text()).toContain('Generar otra');
  });

  it('"Usar esta descripción" emite el texto y cierra el panel', async () => {
    const wrapper = mount(AiDescriptionHelper, { props: { publication: form() } });
    await openPanel(wrapper);
    await wrapper.find('[data-test="ai-writer-generate"]').trigger('click');
    await flushPromises();
    await wrapper.find('[data-test="ai-writer-use"]').trigger('click');

    expect(wrapper.emitted('use')).toEqual([['Rema por la bahía de Paracas.']]);
    expect(wrapper.find('[data-test="ai-writer-notes"]').exists()).toBe(false);
  });

  it('muestra el mensaje del backend si la IA no está configurada (503)', async () => {
    http.post.mockRejectedValue(httpError(503, { description: null, message: 'El redactor con IA todavía no está configurado en el servidor.' }));
    const wrapper = mount(AiDescriptionHelper, { props: { publication: form() } });
    await openPanel(wrapper);
    await wrapper.find('[data-test="ai-writer-generate"]').trigger('click');
    await flushPromises();

    expect(wrapper.find('[data-test="ai-writer-error"]').text()).toContain('no está configurado');
    expect(wrapper.find('[data-test="ai-writer-draft"]').exists()).toBe(false);
  });

  it('ningún botón es de tipo submit, para no enviar el formulario de la actividad', async () => {
    const wrapper = mount(AiDescriptionHelper, { props: { publication: form() } });
    await openPanel(wrapper);
    await wrapper.find('[data-test="ai-writer-generate"]').trigger('click');
    await flushPromises();

    for (const button of wrapper.findAll('button')) {
      expect(button.attributes('type')).toBe('button');
    }
  });
});
