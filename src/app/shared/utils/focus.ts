/**
 * Indica si nada útil tiene el foco: el elemento que lo tenía desapareció, se deshabilitó, quedó en
 * un diálogo cerrado o lo guarda el propio `<dialog>` a la espera de un control disponible.
 */
export function isFocusLost(): boolean {
  const active = document.activeElement;
  return (
    !active ||
    active === document.body ||
    active.matches(':disabled, dialog') ||
    active.closest('dialog:not([open])') !== null
  );
}
