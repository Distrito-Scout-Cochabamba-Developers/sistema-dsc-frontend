/** Clave de los bloques de navegación que la persona abrió o cerró. */
export const NAV_CHOICES_STORAGE_KEY = 'dsc.nav.groups';

/** Bloques abiertos (`true`) o cerrados (`false`) por elección propia. */
export type NavChoices = Readonly<Record<string, boolean>>;

/** Lee las elecciones guardadas; vacío si no hay o no se pueden leer. */
export function readNavChoices(): NavChoices {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(NAV_CHOICES_STORAGE_KEY) ?? '{}');
    return parsed && typeof parsed === 'object'
      ? Object.fromEntries(
          Object.entries(parsed).filter(
            (entry): entry is [string, boolean] => typeof entry[1] === 'boolean',
          ),
        )
      : {};
  } catch {
    return {};
  }
}

/** Guarda las elecciones; sin almacenamiento disponible solo duran la sesión. */
export function writeNavChoices(choices: NavChoices): void {
  try {
    localStorage.setItem(NAV_CHOICES_STORAGE_KEY, JSON.stringify(choices));
  } catch {
    return;
  }
}
