/**
 * Une nombre y apellidos del DTO de lookup.
 *
 * @param firstName - Nombre.
 * @param lastName - Apellidos.
 */
export function joinPersonName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`.trim();
}
