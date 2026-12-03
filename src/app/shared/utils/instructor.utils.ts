import type { InstructorBadgeType } from '@shared/components/ui-elements/instructor-badge/instructor-badge.component';

/**
 * Forma mínima de disertante requerida para deduplicar asignaciones repetidas entre bloques.
 */
export interface DeduplicableInstructor {
  readonly type: InstructorBadgeType;
  readonly userId: number | null;
  readonly fullName: string;
  readonly institution: string | null;
}

/**
 * Devuelve la lista de disertantes sin duplicados preservando el orden de aparición.
 *
 * @param instructors - Secuencia de disertantes asignados (admite nulos o indefinidos).
 * @returns Arreglo deduplicado de disertantes.
 */
export function deduplicateInstructors<T extends DeduplicableInstructor>(
  instructors: readonly (T | null | undefined)[],
): readonly T[] {
  const seen = new Set<string>();
  const result: T[] = [];

  for (const item of instructors) {
    if (!item) {
      continue;
    }
    const key = `${item.type}|${item.userId ?? ''}|${item.fullName}|${item.institution ?? ''}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  }

  return result;
}
