import { Injectable } from '@angular/core';

import type { Specialty } from '../specialty.models';
import { BADGE_EASING, canAnimate } from './motion';

/** Una ficha que tarda más en abrirse ya no se percibe como continuación del toque. */
const MAX_WAIT_MS = 3000;

/** Lleva la insignia tocada hasta su lugar en la ficha que se abre. */
@Injectable({ providedIn: 'root' })
export class BadgeFlightService {
  private departure: { readonly id: string; readonly from: DOMRect; readonly at: number } | null =
    null;

  /** Recuerda de dónde sale la insignia, justo antes de navegar a su ficha. */
  depart({ id }: Pick<Specialty, 'id'>, badge: Element): void {
    this.departure = { id, from: badge.getBoundingClientRect(), at: performance.now() };
  }

  /** Anima la insignia de la ficha desde donde salió; sin salida reciente no hace nada. */
  arrive({ id }: Pick<Specialty, 'id'>, badge: Element): void {
    const departure = this.departure;
    this.departure = null;
    if (departure?.id !== id || performance.now() - departure.at > MAX_WAIT_MS) return;
    if (!canAnimate()) return;

    const { from } = departure;
    const to = badge.getBoundingClientRect();
    if (!to.width) return;
    const x = from.x + from.width / 2 - (to.x + to.width / 2);
    // El router aún no ha subido la página: el destino se mide como si ya estuviera arriba.
    const y = from.y + from.height / 2 - (to.y + window.scrollY + to.height / 2);
    badge.animate(
      [
        {
          transform: `translate(${x}px, ${y}px) scale(${from.width / to.width}) rotate(-10deg)`,
          zIndex: 5,
        },
        { transform: 'none', zIndex: 5 },
      ],
      { duration: 600, easing: BADGE_EASING },
    );
  }
}
