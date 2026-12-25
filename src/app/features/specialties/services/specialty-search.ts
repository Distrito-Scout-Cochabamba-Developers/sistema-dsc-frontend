import type { Specialty } from '../specialty.models';

/**
 * Indica si una especialidad responde a lo escrito en el buscador.
 *
 * Ignora mayúsculas, tildes y signos, y exige todos los términos. En el nombre vale cualquier parte;
 * en las palabras clave, solo el inicio de una palabra: «astro» no debe encontrar «rastros».
 *
 * @param query - Texto del buscador; sin letras ni números coincide con todas.
 */
export function matchesSearch(
  { name, keywords }: Pick<Specialty, 'name' | 'keywords'>,
  query: string,
): boolean {
  const nameWords = toWords(name);
  const keywordWords = keywords.flatMap(toWords);
  return toWords(query).every(
    (term) =>
      nameWords.some((word) => word.includes(term)) ||
      keywordWords.some((word) => word.startsWith(term)),
  );
}

function toWords(text: string): string[] {
  return (
    text
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? []
  );
}
