/**
 * Setup de pruebas unitarias (Vitest + jsdom).
 * Node >= 25 define `localStorage`/`sessionStorage` globales sin almacenamiento configurado (Web Storage
 * nativo), que ocultan los de jsdom y valen `undefined`. Se reponen los de jsdom para que las pruebas
 * no dependan de la versión de Node.
 *
 * jsdom no implementa `showModal()` ni `close()`. Se emulan aquí, una sola vez, porque los archivos
 * comparten proceso y una emulación incompleta en uno rompería a los demás según el orden.
 */
const jsdomWindow = (globalThis as { jsdom?: { window: Window } }).jsdom?.window;
if (jsdomWindow) {
  for (const key of ['localStorage', 'sessionStorage'] as const) {
    Object.defineProperty(globalThis, key, { configurable: true, value: jsdomWindow[key] });
  }
}

const dialogPrototype = globalThis.HTMLDialogElement?.prototype as
  | Partial<Pick<HTMLDialogElement, 'showModal' | 'close'>>
  | undefined;
if (dialogPrototype) {
  dialogPrototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  dialogPrototype.close ??= function (this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}
