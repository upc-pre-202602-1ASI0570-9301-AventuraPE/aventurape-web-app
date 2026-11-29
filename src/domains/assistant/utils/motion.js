// Ayudas de movimiento para los componentes de IA.

// sibling-index() escalona las entradas solo con CSS. Donde aún no existe, el componente
// pasa el índice en --sibling-index; donde sí existe no se escribe nada en el elemento.
const supportsSiblingIndex =
  typeof CSS !== 'undefined' &&
  typeof CSS.supports === 'function' &&
  CSS.supports('animation-delay: calc(sibling-index() * 0.1s)');

/** Estilo para el hijo número `index` (desde 0) de un contenedor .ai-stagger. */
export function staggerStyle(index) {
  return supportsSiblingIndex ? undefined : { '--sibling-index': index + 1 };
}

/**
 * Mueve la luz de una superficie .ai-surface--night hacia el puntero.
 * Solo responde al movimiento del usuario; no anima nada por su cuenta.
 */
export function followPointer(event) {
  const el = event.currentTarget;
  if (!el || event.pointerType === 'touch') return;
  const rect = el.getBoundingClientRect();
  el.style.setProperty('--ai-mx', `${Math.round(event.clientX - rect.left)}px`);
  el.style.setProperty('--ai-my', `${Math.round(event.clientY - rect.top)}px`);
}
