/**
 * Indica si nada útil tiene el foco: el elemento que lo tenía desapareció, se deshabilitó o quedó en
 * un diálogo cerrado.
 */
export function isFocusLost(): boolean {
  const active = document.activeElement;
  return (
    !active ||
    active === document.body ||
    active.matches(':disabled') ||
    active.closest('dialog:not([open])') !== null
  );
}
