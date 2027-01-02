import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  inject,
} from '@angular/core';

/**
 * Motivo por el que falló la acción de un diálogo, anunciado como `alert` (presentational).
 *
 * Va dentro del diálogo, que tapa los toasts. El mensaje se proyecta y el padre lo crea con `@if`
 * solo cuando hay error, para que el lector de pantalla lo anuncie al aparecer. También se desplaza
 * hasta quedar a la vista: en celular el formulario suele ser más alto que el diálogo.
 *
 * @example
 * @if (error()) {
 *   <app-error-notice class="mt-3">{{ error() }}</app-error-notice>
 * }
 */
@Component({
  selector: 'app-error-notice',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'alert',
    class: 'block rounded-lg bg-danger-soft px-3 py-2 text-sm text-dsc-danger',
  },
  template: '<ng-content />',
})
export class ErrorNotice {
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => host.scrollIntoView?.({ block: 'nearest' }));
  }
}
