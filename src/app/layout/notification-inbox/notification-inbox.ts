import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { Router } from '@angular/router';

import { NotificationsService } from '@core/services/notifications.service';
import { safeInternalUrl } from '@core/utils/navigation.utils';
import {
  NotificationBell,
  type NotificationBellItem,
} from '@shared/components/feedback/notification-bell/notification-bell';

/**
 * Conecta `app-notification-bell` con las notificaciones de la sesión: carga la lista al abrir la
 * bandeja, marca como leída al abrir una y navega a su enlace, solo si es una ruta interna.
 */
@Component({
  selector: 'app-notification-inbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NotificationBell],
  template: `
    <app-notification-bell
      [notifications]="items()"
      [unreadCount]="service.unreadCount()"
      [loading]="service.loading()"
      [loadFailed]="service.loadFailed()"
      [hasMore]="service.hasOlder()"
      [loadingMore]="service.pagingBlocked()"
      (panelOpenChange)="onPanelChange($event)"
      (retry)="service.loadLatest()"
      (loadMore)="service.loadOlder()"
      (markRead)="service.markAsRead($event)"
      (open)="openItem($event)"
    />
  `,
})
export class NotificationInbox {
  protected readonly service = inject(NotificationsService);
  private readonly router = inject(Router);

  /** Notifica cuando la bandeja se abre o se cierra. */
  readonly panelOpenChange = output<boolean>();

  /** Notificaciones sin los enlaces que no son rutas internas. */
  protected readonly items = computed<readonly NotificationBellItem[]>(() =>
    this.service
      .notifications()
      .map((item) => ({ ...item, link: safeInternalUrl(item.link, '') || null })),
  );

  protected onPanelChange(open: boolean): void {
    this.panelOpenChange.emit(open);
    if (open) {
      this.service.loadLatest();
    }
  }

  protected openItem(item: NotificationBellItem): void {
    this.service.markAsRead(item.id);
    if (item.link) {
      void this.router.navigateByUrl(item.link);
    }
  }
}
