import { ViewportScroller } from '@angular/common';
import { Injector, afterNextRender, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, Scroll } from '@angular/router';

/**
 * Recupera la posición de desplazamiento al volver a una página cuyo contenido llega después.
 *
 * El router la aplica al terminar la navegación, cuando la página aún es corta; aquí se repite una
 * vez con el contenido ya pintado. Llamar en el contexto de inyección del componente.
 *
 * @param ready - Indica si el contenido está disponible.
 */
export function restoreScrollWhen(ready: () => boolean): void {
  const scroller = inject(ViewportScroller);
  const injector = inject(Injector);
  const pending = signal<[number, number] | null>(null);

  inject(Router)
    .events.pipe(takeUntilDestroyed())
    .subscribe((event) => {
      if (event instanceof Scroll) pending.set(event.position);
    });

  effect(() => {
    const position = pending();
    if (!position || !ready()) return;
    pending.set(null);
    afterNextRender(() => scroller.scrollToPosition(position, { behavior: 'instant' }), {
      injector,
    });
  });
}
