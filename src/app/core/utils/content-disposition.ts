function decoded(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

/**
 * Lee el nombre de archivo de una cabecera `Content-Disposition` (RFC 6266).
 *
 * @param header - Valor de la cabecera, o `null` si no llegó.
 * @returns El nombre, con preferencia por `filename*`, que conserva tildes y eñes; `null` si no hay.
 */
export function contentDispositionFileName(header: string | null): string | null {
  const encoded = header?.match(/;\s*filename\*\s*=\s*UTF-8'[^']*'([^;\s]+)/i)?.[1];
  const plain = header?.match(/;\s*filename\s*=\s*(?:"((?:\\.|[^"\\])*)"|([^;\s]+))/i);
  return (encoded && decoded(encoded)) || plain?.[1]?.replace(/\\(.)/g, '$1') || plain?.[2] || null;
}
