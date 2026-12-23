/**
 * Guarda un contenido descargado con la sesión como archivo del navegador.
 *
 * @param content - Contenido del archivo.
 * @param name - Nombre con el que se guarda.
 */
export function saveBlob(content: Blob, name: string): void {
  const url = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // Safari lee la URL después del clic.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
