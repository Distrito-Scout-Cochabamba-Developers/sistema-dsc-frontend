import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';

let nextNotificationBellId = 0;

/** Notificación mostrada en la bandeja de {@link NotificationBell}. */
export interface NotificationBellItem {
  /** Identificador único de la notificación. */
  readonly id: number;
  /** Texto descriptivo del evento. */
  readonly text: string;
  /** Ruta interna a la que enlaza la notificación. */
  readonly link?: string | null;
  /** Fecha o instante de creación (ISO-8601). */
  readonly createdAt?: string | null;
  /** Indica si la notificación ya fue leída. */
  readonly isRead: boolean;
  /** Tipo de notificación opcional. */
  readonly type?: string;
}

/**
 * Campana y bandeja desplegable de notificaciones para el layout (presentational).
 *
 * @remarks
 * No realiza llamadas HTTP ni navega por cuenta propia: recibe los datos por input y
 * emite `markRead` (id) y `open` (notificación) para que el padre actualice el estado y navegue.
 *
 * @example
 * <app-notification-bell
 *   [notifications]="items()"
 *   [unreadCount]="unread()"
 *   (markRead)="onMarkRead($event)"
 *   (open)="onOpen($event)"
 * />
 */
@Component({
  selector: 'app-notification-bell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, DscDatePipe, EmptyStateComponent, SkeletonComponent],
  templateUrl: './notification-bell.html',
  host: {
    class: 'relative inline-block',
    '(document:click)': 'onDocumentClick($event)',
    '(keydown.escape)': 'onEscape($event)',
  },
})
export class NotificationBell {
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Lista de notificaciones a mostrar en la bandeja. */
  readonly notifications = input<readonly NotificationBellItem[]>([]);

  /** Cantidad de notificaciones sin leer; oculta el contador cuando es 0. */
  readonly unreadCount = input<number>(0);

  /** Muestra un marcador de carga dentro de la bandeja. */
  readonly loading = input<boolean>(false);

  /** La última carga falló: avisa en la bandeja en vez de decir que está vacía. */
  readonly loadFailed = input<boolean>(false);

  /** Hay notificaciones anteriores: muestra el botón para pedirlas. */
  readonly hasMore = input<boolean>(false);

  /** Se están cargando las anteriores. */
  readonly loadingMore = input<boolean>(false);

  /** Pide las notificaciones anteriores a las mostradas. */
  readonly loadMore = output<void>();

  /** Pide repetir la carga inicial que falló. */
  readonly retry = output<void>();

  /** Emite el identificador de la notificación marcada como leída. */
  readonly markRead = output<number>();

  /** Emite la notificación seleccionada al abrirla desde la bandeja. */
  readonly open = output<NotificationBellItem>();

  /** Notifica cuando la bandeja se abre o se cierra. */
  readonly panelOpenChange = output<boolean>();

  protected readonly panelId = `app-notification-bell-panel-${nextNotificationBellId++}`;
  protected readonly panelOpen = signal(false);

  protected readonly safeUnreadCount = computed(() => Math.max(0, Math.trunc(this.unreadCount())));

  protected readonly badgeText = computed(() => {
    const count = this.safeUnreadCount();
    return count > 99 ? '99+' : String(count);
  });

  protected readonly bellAriaLabel = computed(() => {
    const count = this.safeUnreadCount();
    return count === 1
      ? 'Notificaciones: 1 sin leer'
      : `Notificaciones: ${count} sin leer`;
  });

  private readonly triggerButton =
    viewChild.required<ElementRef<HTMLButtonElement>>('triggerButton');

  protected togglePanel(): void {
    const next = !this.panelOpen();
    this.panelOpen.set(next);
    this.panelOpenChange.emit(next);
  }

  protected closePanel(restoreFocus = false): void {
    if (!this.panelOpen()) {
      return;
    }
    this.panelOpen.set(false);
    this.panelOpenChange.emit(false);
    if (restoreFocus) {
      this.triggerButton().nativeElement.focus();
    }
  }

  protected onEscape(event: Event): void {
    if (this.panelOpen()) {
      event.preventDefault();
      event.stopPropagation();
      this.closePanel(true);
    }
  }

  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target;
    if (this.panelOpen() && target instanceof Node && !this.hostRef.nativeElement.contains(target)) {
      this.closePanel(false);
    }
  }

  protected onItemOpen(event: MouseEvent, item: NotificationBellItem): void {
    event.preventDefault();
    this.closePanel(false);
    this.open.emit(item);
  }

  protected onMarkRead(event: MouseEvent, item: NotificationBellItem): void {
    event.stopPropagation();
    if (!item.isRead) {
      this.markRead.emit(item.id);
    }
  }
}
