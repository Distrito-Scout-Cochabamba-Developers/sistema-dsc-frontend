const BYTES_PER_MB = 1024 * 1024;

/**
 * Formatea el tamaño de un archivo para mostrarlo.
 *
 * @param bytes - Tamaño en bytes.
 * @returns El tamaño en KB (mínimo 1) o en MB con un decimal.
 */
export function formatFileSize(bytes: number): string {
  return bytes >= BYTES_PER_MB
    ? `${(bytes / BYTES_PER_MB).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
