import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';

/**
 * Enlace a la página anterior en la jerarquía del catálogo.
 *
 * @remarks
 * Si se llegó desde ella, retrocede en el historial para recuperar su posición de desplazamiento.
 */
@Component({
  selector: 'app-back-link',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <a
      data-testid="back-link"
      [href]="to()"
      class="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-sm font-semibold text-dsc-primary-hover no-underline underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dsc-primary"
      (click)="open($event)"
    >
      <svg
        class="size-5 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m15 18-6-6 6-6" />
      </svg>
      <ng-content />
    </a>
  `,
})
export class BackLink {
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  /** Ruta absoluta de destino. */
  readonly to = input.required<string>();

  protected open(event: MouseEvent): void {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    if (this.cameFromTarget()) {
      this.location.back();
    } else {
      void this.router.navigateByUrl(this.to());
    }
  }

  private cameFromTarget(): boolean {
    const last = this.router.lastSuccessfulNavigation();
    const previous = last?.previousNavigation?.finalUrl?.toString().split(/[?#]/, 1)[0];
    // Tras un «atrás» o «adelante» del navegador, la entrada anterior puede ser otra.
    return last?.trigger === 'imperative' && !last.extras.replaceUrl && previous === this.to();
  }
}
