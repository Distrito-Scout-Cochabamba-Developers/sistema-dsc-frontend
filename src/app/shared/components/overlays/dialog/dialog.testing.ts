/**
 * Pulsa Escape como el navegador: lanza `cancel` y, si nadie lo evita, cierra el `<dialog>`.
 *
 * @param dialog - Diálogo abierto.
 */
export function pressEscape(dialog: HTMLDialogElement): void {
  if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) {
    dialog.close();
  }
}

/**
 * Pulsa Enter en un campo con el envío implícito de HTML, que jsdom no implementa: activa el botón
 * de envío del formulario; sin él, solo envía si hay un único campo de texto.
 *
 * @param field - Campo de una línea que tiene el foco.
 */
export function pressEnter(field: HTMLInputElement): void {
  const form = field.form!;
  const controls = Array.from(form.elements);
  const submitButton = controls.find(
    (control): control is HTMLButtonElement =>
      control instanceof HTMLButtonElement && control.type === 'submit',
  );
  if (submitButton) {
    submitButton.click();
    return;
  }
  const blocking = controls.filter(
    (control) =>
      control instanceof HTMLInputElement && !['checkbox', 'radio', 'hidden'].includes(control.type),
  );
  if (blocking.length === 1) {
    form.requestSubmit();
  }
}
