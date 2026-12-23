/** Avisos de supervisión y cierre; el enlace depende del destinatario. */
export type BookletNotificationType =
  'REVIEWER_REPLACED' | 'BOOKLET_NOT_APPROVED' | 'LEVEL_GRANTED' | 'REVIEW_ASSIGNED';

/** Notificación del usuario autenticado (`GET /api/v1/me/notifications`). */
export interface UserNotification {
  /** Identificador; también cursor (`beforeId`) para pedir las anteriores. */
  readonly id: number;
  /** Código del evento (p. ej. `ADVISORY_REQUESTED`). */
  readonly type: BookletNotificationType | (string & Record<never, never>);
  /** Texto ya redactado por la API. */
  readonly text: string;
  /** Ruta del elemento al que enlaza; puede llevar query params. */
  readonly link?: string | null;
  /** Instante de creación (ISO-8601). */
  readonly createdAt: string;
  /** Ya fue leída. */
  readonly isRead: boolean;
}

/** Respuesta de `GET /api/v1/me/notifications/unread-count`. */
export interface UnreadNotificationsCount {
  /** Cantidad de notificaciones sin leer. */
  readonly unreadCount: number;
}
