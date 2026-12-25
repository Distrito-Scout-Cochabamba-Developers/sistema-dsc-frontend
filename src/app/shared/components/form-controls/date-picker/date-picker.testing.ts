/**
 * Escribe una fecha en un `app-date-picker` y la confirma, como al salir del campo.
 *
 * @param root - Contenedor del campo.
 * @param inputId - `inputId` del selector.
 * @param text - Texto a escribir; admite `yyyy-MM-dd`.
 */
export function typeDate(root: ParentNode, inputId: string, text: string): void {
  const input = root.querySelector<HTMLInputElement>(`input#${inputId}`)!;
  input.value = text;
  input.dispatchEvent(new Event('input'));
  input.dispatchEvent(new Event('change'));
}

/**
 * Campo nativo que abre el calendario; lleva los límites `min` y `max`.
 *
 * @param root - Contenedor del campo.
 * @param inputId - `inputId` del selector.
 */
export function nativeDateInput(root: ParentNode, inputId: string): HTMLInputElement {
  return root
    .querySelector(`input#${inputId}`)!
    .parentElement!.querySelector<HTMLInputElement>('[data-testid="date-picker-native"]')!;
}
