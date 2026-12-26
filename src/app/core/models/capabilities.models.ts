/** Funciones de la persona que no dependen de un rol (`GET /api/v1/me/capabilities`). */
export interface MyCapabilities {
  /** Puede ser Asesor Personal de Formación o ya tiene asesorías. */
  readonly canAdvise: boolean;
  /** Es miembro de la Comisión Revisora o ya tiene cuadernillos asignados. */
  readonly canReview: boolean;
  /** Anota asistencia por su rol o como Disertante de alguna sesión. */
  readonly canTakeAttendance: boolean;
}
