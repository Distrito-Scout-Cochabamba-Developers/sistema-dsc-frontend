/**
 * Indica si un texto contiene todas las palabras buscadas, sin distinguir mayúsculas ni tildes.
 *
 * @param text - Texto donde buscar.
 * @param query - Palabras separadas por espacios; vacío coincide siempre.
 */
export function matchesSearch(text: string, query: string): boolean {
  const haystack = foldText(text);
  return foldText(query)
    .split(' ')
    .every((term) => haystack.includes(term));
}

/** Texto sin tildes, mayúsculas ni espacios repetidos, para comparar nombres. */
export function foldText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}
