import type { BranchCatalog, Specialty } from '../specialty.models';
import { listSpecialties } from './branch-specialties';

/** Máximo de sugerencias al final de una ficha. */
export const MAX_RELATED_SPECIALTIES = 3;

const CONNECTORS: ReadonlySet<string> = new Set([
  'a',
  'de',
  'del',
  'el',
  'en',
  'la',
  'las',
  'los',
  'y',
]);

/**
 * Especialidades de la misma rama que comparten categoría o intereses con la consultada, de más a
 * menos afín.
 *
 * Un interés idéntico en común vale lo mismo que compartir la categoría. En los empates gana quien
 * comparte intereses, luego el interés que la ficha nombra antes y, por último, la que sigue en el
 * manual, para que las fichas sin intereses en común no sugieran siempre las mismas.
 *
 * Es determinista: depende solo del catálogo, nunca de marcas, perfiles ni historial.
 *
 * @param catalog - Catálogo de la rama de la ficha.
 * @param current - Ficha consultada; nunca aparece en el resultado.
 * @returns Entre cero y {@link MAX_RELATED_SPECIALTIES} especialidades distintas.
 */
export function relatedSpecialties(
  catalog: BranchCatalog,
  current: Specialty,
): readonly Specialty[] {
  const all = listSpecialties(catalog);
  const start = all.findIndex(({ id }) => id === current.id) + 1;
  const interests = current.keywords.map(significantWords);

  return [...all.slice(start), ...all.slice(0, start)]
    .filter(({ id, branch }) => id !== current.id && branch === current.branch)
    .map((specialty) => {
      const shared = sharedInterests(interests, specialty.keywords.map(significantWords));
      const sameCategory = specialty.category === current.category;
      return { specialty, ...shared, affinity: shared.score + (sameCategory ? 1 : 0) };
    })
    .filter(({ affinity }) => affinity > 0)
    .sort((a, b) => b.affinity - a.affinity || b.score - a.score || a.first - b.first)
    .slice(0, MAX_RELATED_SPECIALTIES)
    .map(({ specialty }) => specialty);
}

type Words = ReadonlySet<string>;

/**
 * Suma los intereses en común, una vez cada uno aunque una ficha lo nombre de varias formas.
 *
 * Una coincidencia parcial vale la mitad: «papel» y «papel y cartón» son afines, pero también
 * coinciden «árboles» y «árbol genealógico».
 */
function sharedInterests(
  own: readonly Words[],
  other: readonly Words[],
): { readonly score: number; readonly first: number } {
  const matching = own.filter((words) => other.some((candidate) => contains(words, candidate)));
  const matched = other.filter((words) => own.some((candidate) => contains(words, candidate)));
  const total = Math.min(matching.length, matched.length);
  const exact = own.filter((words) => other.some((candidate) => equals(words, candidate))).length;
  return {
    score: (total + Math.min(exact, total)) / 2,
    first: matching.length > 0 ? own.indexOf(matching[0]!) : own.length,
  };
}

function equals(a: Words, b: Words): boolean {
  return a.size === b.size && contains(a, b);
}

/** Si todas las palabras de una expresión están en la otra. */
function contains(a: Words, b: Words): boolean {
  const [short, long] = a.size <= b.size ? [a, b] : [b, a];
  return short.size > 0 && [...short].every((word) => long.has(word));
}

/** Palabras sin tildes, mayúsculas, conectores ni marca de plural; «ordeñar» no es «ordenar». */
function significantWords(keyword: string): Words {
  const words = keyword
    .toLowerCase()
    .normalize('NFD')
    .replace(/(?<!n)\u0303|(?!\u0303)\p{M}/gu, '')
    .normalize('NFC')
    .split(/[^a-zñ0-9]+/);
  return new Set(
    words.filter((word) => word && !CONNECTORS.has(word)).map((word) => word.replace(/e?s?$/, '')),
  );
}
