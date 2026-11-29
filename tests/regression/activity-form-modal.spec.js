import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';

vi.mock('@/shared/services/http-common.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }
}));

import http from '@/shared/services/http-common.js';
import ActivityFormModal from '@/domains/postManagement/entrepreneur/components/activity-form-modal.component.vue';

const mountForm = (props = {}) => mount(ActivityFormModal, { props: { show: true, ...props } });

async function fillForm(wrapper) {
  await wrapper.find('#title').setValue('Kayak en Paracas');
  await wrapper.find('#description').setValue('Rema al amanecer');
  await wrapper.find('#duration').setValue('120');
  await wrapper.find('#capacity').setValue('6');
  await wrapper.find('#price').setValue('80');
}

describe('Regresión: Formulario de actividad del emprendedor', () => {
  beforeEach(() => {
    http.post.mockResolvedValue({ data: { description: 'Vivirás el amanecer en Paracas.', message: null } });
  });

  it('no se muestra cuando show es false', () => {
    const wrapper = mountForm({ show: false });
    expect(wrapper.find('form').exists()).toBe(false);
  });

  it('sigue emitiendo "save" con los datos del formulario', async () => {
    const wrapper = mountForm();
    await fillForm(wrapper);
    await wrapper.find('form').trigger('submit');

    expect(wrapper.emitted('save')).toHaveLength(1);
    expect(wrapper.emitted('save')[0][0]).toMatchObject({
      nameActivity: 'Kayak en Paracas', description: 'Rema al amanecer', timeDuration: 120, cantPeople: 6, cost: 80
    });
  });

  it('al editar sigue precargando la actividad y el título dice "Editar Actividad"', async () => {
    const wrapper = mountForm({ editingPublication: null });
    await wrapper.setProps({ editingPublication: { nameActivity: 'Rafting', description: 'Río', timeDuration: 90, cantPeople: 8, cost: 120, image: 'img' } });

    expect(wrapper.find('.modal-title').text()).toBe('Editar Actividad');
    expect(wrapper.find('#title').element.value).toBe('Rafting');
    expect(wrapper.find('.btn-primary').text()).toBe('Actualizar');
  });

  it('Cancelar sigue emitiendo "close" y al cerrarse limpia el formulario', async () => {
    const wrapper = mountForm();
    await fillForm(wrapper);
    await wrapper.find('.btn-secondary').trigger('click');
    expect(wrapper.emitted('close')).toHaveLength(1);

    await wrapper.setProps({ show: false });
    await wrapper.setProps({ show: true });
    expect(wrapper.find('#title').element.value).toBe('');
  });

  it('la descripción respeta el límite de 600 caracteres del backend', () => {
    expect(mountForm().find('#description').attributes('maxlength')).toBe('600');
  });

  it('usar el redactor con IA no envía el formulario y llena la descripción', async () => {
    const wrapper = mountForm();
    await fillForm(wrapper);

    await wrapper.find('[data-test="ai-writer-open"]').trigger('click');
    await wrapper.find('[data-test="ai-writer-generate"]').trigger('click');
    await flushPromises();
    expect(wrapper.emitted('save')).toBeUndefined();
    expect(http.post).toHaveBeenCalledWith('/assistant/publication-description', expect.objectContaining({
      nameActivity: 'Kayak en Paracas', timeDuration: 120, cantPeople: 6, cost: 80
    }));

    await wrapper.find('[data-test="ai-writer-use"]').trigger('click');
    expect(wrapper.find('#description').element.value).toBe('Vivirás el amanecer en Paracas.');
    expect(wrapper.emitted('save')).toBeUndefined();

    await wrapper.find('form').trigger('submit');
    expect(wrapper.emitted('save')[0][0].description).toBe('Vivirás el amanecer en Paracas.');
  });
});
