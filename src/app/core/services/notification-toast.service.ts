import { DestroyRef, Injectable, InjectionToken, inject, signal } from '@angular/core';

/** Tipo de toast: define su color e ícono en el contenedor. */
export type NotificationToastKind = 'success' | 'error' | 'info';

/**
 * Toast visible en el contenedor del layout principal.
 */
export interface NotificationToast {
  /** Identificador único dentro de la sesión del navegador. */
  readonly id: number;
  /** Tipo de toast. */
  readonly kind: NotificationToastKind;
  /** Texto que se muestra y se anuncia al lector de pantalla. */
  readonly message: string;
}

/**
 * Opciones de un toast concreto.
 */
export interface NotificationToastOptions {
  /** Milisegundos hasta cerrarse solo; `null` lo deja abierto hasta que se cierre a mano. */
  readonly durationMs?: number | null;
}

/**
 * Duración por defecto (ms) de los toasts antes de cerrarse solos.
 */
export const NOTIFICATION_TOAST_DURATION_MS = new InjectionToken<number>(
  'NOTIFICATION_TOAST_DURATION_MS',
  { providedIn: 'root', factory: () => 5000 },
);

/** Cierre automático pendiente de un toast. */
interface AutoClose {
  /** Milisegundos que faltan, contados desde `startedAt`. */
  remainingMs: number;
  startedAt: number;
  timer?: ReturnType<typeof setTimeout>;
}

/**
 * Cola global de toasts de éxito, error e información (singleton en `core`).
 *
 * @remarks
 * Las páginas publican mensajes aquí; `MainLayout` los pinta con `app-toast-container`.
 * Reemplaza los banners de éxito/error propios de cada página.
 */
@Injectable({ providedIn: 'root' })
export class NotificationToastService {
  private readonly defaultDurationMs = inject(NOTIFICATION_TOAST_DURATION_MS);
  private readonly autoCloses = new Map<number, AutoClose>();
  private readonly items = signal<readonly NotificationToast[]>([]);
  private nextId = 1;
  private paused = false;

  /** Toasts visibles, del más antiguo al más reciente. */
  readonly toasts = this.items.asReadonly();

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.autoCloses.forEach(({ timer }) => clearTimeout(timer));
      this.autoCloses.clear();
    });
  }

  /**
   * Publica un toast de éxito.
   *
   * @param message - Texto del toast.
   * @param options - Duración propia del toast.
   * @returns Id del toast, para cerrarlo con `dismiss`.
   */
  success(message: string, options?: NotificationToastOptions): number {
    return this.show('success', message, options);
  }

  /**
   * Publica un toast de error.
   *
   * @param message - Texto del toast.
   * @param options - Duración propia del toast.
   * @returns Id del toast, para cerrarlo con `dismiss`.
   */
  error(message: string, options?: NotificationToastOptions): number {
    return this.show('error', message, options);
  }

  /**
   * Publica un toast informativo.
   *
   * @param message - Texto del toast.
   * @param options - Duración propia del toast.
   * @returns Id del toast, para cerrarlo con `dismiss`.
   */
  info(message: string, options?: NotificationToastOptions): number {
    return this.show('info', message, options);
  }

  /**
   * Cierra un toast y cancela su cierre automático; no hace nada si ya no está.
   *
   * @param id - Id devuelto al publicarlo.
   */
  dismiss(id: number): void {
    clearTimeout(this.autoCloses.get(id)?.timer);
    this.autoCloses.delete(id);
    this.items.update((toasts) => toasts.filter((toast) => toast.id !== id));
  }

  /** Detiene el cierre automático de todos los toasts, también de los que lleguen después. */
  pause(): void {
    if (this.paused) {
      return;
    }
    this.paused = true;
    this.autoCloses.forEach((autoClose) => {
      clearTimeout(autoClose.timer);
      autoClose.remainingMs -= Date.now() - autoClose.startedAt;
    });
  }

  /** Reanuda el cierre automático con el tiempo que le quedaba a cada toast. */
  resume(): void {
    if (!this.paused) {
      return;
    }
    this.paused = false;
    this.autoCloses.forEach((autoClose, id) => this.start(id, autoClose));
  }

  private show(
    kind: NotificationToastKind,
    message: string,
    options?: NotificationToastOptions,
  ): number {
    const id = this.nextId++;
    this.items.update((toasts) => [...toasts, { id, kind, message }]);

    const durationMs =
      options?.durationMs === undefined ? this.defaultDurationMs : options.durationMs;
    if (durationMs !== null) {
      const autoClose: AutoClose = { remainingMs: durationMs, startedAt: 0 };
      this.autoCloses.set(id, autoClose);
      if (!this.paused) {
        this.start(id, autoClose);
      }
    }
    return id;
  }

  private start(id: number, autoClose: AutoClose): void {
    autoClose.startedAt = Date.now();
    autoClose.timer = setTimeout(() => this.dismiss(id), autoClose.remainingMs);
  }
}
