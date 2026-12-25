/**
 * Indica si un texto contiene todas las palabras buscadas, sin distinguir mayúsculas ni tildes.
 *
 * @param text - Texto donde buscar.
 * @param query - Palabras separadas por espacios; vacío coincide siempre.
 */
export function matchesSearch(text: string, query: string): boolean {
  const haystack = fold(text);
  return fold(query)
    .split(/\s+/)
    .every((term) => haystack.includes(term));
}

function fold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}
