/** Fases visuales y transiciones de un sorteo animado. */
export interface DrawSequence {
  readonly parade: () => Pick<Animation, 'finished' | 'cancel'>;
  readonly onLanded: () => void;
  readonly celebration: () => Pick<Animation, 'finished' | 'cancel'>;
  readonly onDepart?: () => void;
}

/**
 * Ciclo de vida de un sorteo individual de «¡Sorpréndeme!».
 *
 * Centraliza el desenlace alrededor de la ficha ya elegida: garantiza que un sorteo termine una
 * sola vez (abriendo la ficha o cancelándose), que cancelar impida navegación posterior y que un
 * fallo de animación permita continuar abriendo la ficha.
 */
export class SurpriseDrawSession<T> {
  private settled = false;
  private animation: Pick<Animation, 'finished' | 'cancel'> | null = null;

  constructor(
    private readonly chosen: T,
    private readonly callbacks: {
      readonly onOpen: (chosen: T) => void;
      readonly onCancel: () => void;
    },
  ) {}

  /**
   * Abre inmediatamente la ficha elegida si el sorteo sigue activo.
   *
   * @param beforeOpen - Preparación visual previa a abrir (por ejemplo, salida de la insignia).
   */
  open(beforeOpen?: () => void): void {
    if (this.settled) return;
    this.settled = true;
    this.stopAnimation();
    try {
      beforeOpen?.();
    } catch {
      // Un fallo al preparar la transición visual no impide abrir la ficha elegida.
    }
    this.callbacks.onOpen(this.chosen);
  }

  /** Cancela el sorteo si sigue activo e impide cualquier apertura posterior. */
  cancel(): void {
    if (this.settled) return;
    this.settled = true;
    this.stopAnimation();
    this.callbacks.onCancel();
  }

  /**
   * Ejecuta desfile y celebración para la ficha elegida.
   *
   * Si alguna fase falla sin cancelación del usuario, abre la ficha para no bloquear el diálogo.
   */
  async play(sequence: DrawSequence): Promise<void> {
    if (!(await this.runPhase(sequence.parade))) return;
    sequence.onLanded();
    if (!(await this.runPhase(sequence.celebration))) return;
    this.open(sequence.onDepart);
  }

  private async runPhase(start: () => Pick<Animation, 'finished' | 'cancel'>): Promise<boolean> {
    if (this.settled) return false;
    let animation: Pick<Animation, 'finished' | 'cancel'>;
    try {
      animation = start();
    } catch {
      this.open();
      return false;
    }
    this.animation = animation;
    try {
      await animation.finished;
      return !this.settled;
    } catch {
      // Si ya se cerró por cancelación o salto, `open()` no hace nada; si falló, continúa.
      this.open();
      return false;
    } finally {
      if (this.animation === animation) {
        this.animation = null;
      }
    }
  }

  private stopAnimation(): void {
    const animation = this.animation;
    this.animation = null;
    try {
      animation?.cancel();
    } catch {
      // Ignora errores si la animación ya estaba descartada por el navegador.
    }
  }
}
