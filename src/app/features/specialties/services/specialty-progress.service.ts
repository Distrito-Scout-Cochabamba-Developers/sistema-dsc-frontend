import { DestroyRef, Injectable, InjectionToken, inject, signal } from '@angular/core';

import { SPECIALTY_SUMMARY } from '../specialty-summary.generated';
import type { Specialty, SpecialtyBranchCode } from '../specialty.models';

const FORMAT_VERSION = 2;
const LEGACY_PREFIX = 'dsc.especialidades.progreso.';
// El cliente ya desplegado interpreta cualquier versión desconocida como una ficha sin marcas.
const KEY_PREFIX = `dsc.especialidades.progreso-v${FORMAT_VERSION}.`;

/** Revisión editorial de la rama en esta aplicación, independiente del formato de almacenamiento. */
export const SPECIALTY_REVISION = new InjectionToken<(branch: SpecialtyBranchCode) => number>(
  'SPECIALTY_REVISION',
  { providedIn: 'root', factory: () => (branch) => SPECIALTY_SUMMARY[branch].revision },
);

/** Datos de la ficha que identifican su progreso. */
type ProgressCard = Pick<Specialty, 'branch' | 'id' | 'requirements'>;

/** Progreso de una ficha tal como se guarda: solo ids de contenido, nada de quien la usa. */
export interface StoredProgress {
  readonly version: typeof FORMAT_VERSION;
  /** Revisión más reciente que modificó las marcas o confirmó el aviso, incluso en otra pestaña. */
  readonly revision: number;
  /** Última edición que el visitante dio por vista; frente a la vigente revela altas y retiros. */
  readonly requirementIds: readonly string[];
  readonly markedIds: readonly string[];
}

/** «Todos marcados» no implica aprobación oficial. */
export type ProgressState = 'not-started' | 'in-progress' | 'all-marked';

/** Estado de una ficha con al menos una marca. */
export type StartedState = Exclude<ProgressState, 'not-started'>;

/** Texto de cada estado; nunca sugiere que la insignia se haya otorgado. */
export const PROGRESS_LABELS: Readonly<Record<StartedState, string>> = {
  'in-progress': 'En progreso',
  'all-marked': 'Todos marcados',
};

/** Avance de una ficha respecto de sus requisitos vigentes. */
export interface ProgressSummary {
  readonly marked: number;
  readonly total: number;
  readonly state: ProgressState;
}

/** Diferencia entre la última edición vista y la vigente; una sustitución suma un alta y un retiro. */
export interface RequirementsUpdate {
  readonly added: number;
  readonly removed: number;
}

/** Clave de una ficha en `localStorage`; hay una por ficha para que dos pestañas no se pisen. */
export function progressStorageKey({ branch, id }: Pick<Specialty, 'branch' | 'id'>): string {
  return `${KEY_PREFIX}${branch}.${id}`;
}

/** Las dos claves de una ficha corresponden a una sola entrada reactiva. */
function currentKey(key: string | null): string | undefined {
  if (key?.startsWith(KEY_PREFIX)) return key;
  if (key?.startsWith(LEGACY_PREFIX)) return KEY_PREFIX + key.slice(LEGACY_PREFIX.length);
  return undefined;
}

/** Clave que solo entiende el cliente anterior al despliegue de la versión 2. */
function legacyKey(key: string): string {
  return LEGACY_PREFIX + key.slice(KEY_PREFIX.length);
}

/**
 * Marcas personales del beneficiario, guardadas solo en este navegador.
 *
 * @remarks
 * Las lecturas son reactivas y sirven para cualquier ficha, no solo la abierta. Si no se puede
 * guardar, las marcas siguen en memoria hasta recargar e `isTemporary` lo indica.
 */
@Injectable({ providedIn: 'root' })
export class SpecialtyProgressService {
  private readonly revision = inject(SPECIALTY_REVISION);
  private readonly cards = signal<ReadonlyMap<string, StoredProgress>>(new Map());
  private readonly blocked = signal(false);
  private readonly unsaved = signal<ReadonlySet<string>>(new Set());

  constructor() {
    this.loadAll();

    const onStorage = ({ key }: StorageEvent) => {
      if (key === null) return this.loadAll();
      const current = currentKey(key);
      if (current && (current === key || !this.unsaved().has(current))) this.loadCard(current);
    };
    // Una página restaurada con «Atrás» no recibió los eventos de las otras pestañas.
    const onPageShow = ({ persisted }: PageTransitionEvent) => {
      if (persisted && !this.blocked() && this.unsaved().size === 0) this.loadAll();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('pageshow', onPageShow);
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pageshow', onPageShow);
    });
  }

  /** Requisitos vigentes de la ficha que tienen marca personal. */
  markedIds(card: ProgressCard): ReadonlySet<string> {
    const marked = new Set(this.cards().get(progressStorageKey(card))?.markedIds);
    return new Set(card.requirements.map(({ id }) => id).filter((id) => marked.has(id)));
  }

  /** Contador y estado de la ficha. */
  summary(card: ProgressCard): ProgressSummary {
    const marked = this.markedIds(card).size;
    const total = card.requirements.length;
    const state = marked === 0 ? 'not-started' : marked < total ? 'in-progress' : 'all-marked';
    return { marked, total, state };
  }

  /** Indica que las marcas de la ficha se perderán al recargar porque no se pueden guardar. */
  isTemporary(card: Pick<Specialty, 'branch' | 'id'>): boolean {
    return this.blocked() || this.unsaved().has(progressStorageKey(card));
  }

  /** Cambio de requisitos que el visitante con progreso aún no dio por visto; `null` si no hay. */
  pendingUpdate(card: ProgressCard): RequirementsUpdate | null {
    const stored = this.cards().get(progressStorageKey(card));
    if (!stored || stored.revision > this.revision(card.branch)) return null;
    const known = new Set(stored.requirementIds);
    const current = new Set(card.requirements.map(({ id }) => id));
    const added = [...current].filter((id) => !known.has(id)).length;
    const removed = [...known].filter((id) => !current.has(id)).length;
    return added || removed ? { added, removed } : null;
  }

  /** Solo una edición vigente puede confirmar el aviso y retirar marcas. */
  acknowledgeUpdate(card: ProgressCard): void {
    this.refresh(card);
    // El aviso pudo quedar abierto mientras otra pestaña ya avanzó a una edición posterior.
    if (!this.pendingUpdate(card)) return;
    const markedIds = [...this.markedIds(card)];
    const requirementIds = card.requirements.map(({ id }) => id);
    const revision = this.revision(card.branch);
    this.save(card, markedIds.length ? { revision, requirementIds, markedIds } : undefined);
  }

  /** Pone o quita la marca personal de un requisito. */
  setMark(card: ProgressCard, requirementId: string, marked: boolean): void {
    this.refresh(card);
    const stored = this.cards().get(progressStorageKey(card));
    const revision = this.revision(card.branch);
    // Una pestaña anterior aún puede editar los requisitos comunes, sin reponer los retirados.
    if (stored && revision < stored.revision && !stored.requirementIds.includes(requirementId)) {
      return;
    }
    // Se conservan los ids ajenos a esta edición: otra pestaña puede tener abierta una más nueva.
    const markedIds = new Set(stored?.markedIds);
    if (marked) markedIds.add(requirementId);
    else markedIds.delete(requirementId);
    const newest = Math.max(revision, stored?.revision ?? 0);
    const keep = markedIds.size > 0 || newest > revision || this.pendingUpdate(card) !== null;
    const requirementIds = stored?.requirementIds ?? card.requirements.map(({ id }) => id);
    this.save(
      card,
      keep ? { revision: newest, requirementIds, markedIds: [...markedIds] } : undefined,
    );
  }

  /** Quita todas las marcas de la ficha sin tocar las demás. */
  reset(card: ProgressCard): void {
    this.save(card, undefined);
  }

  /** Al recuperar el almacenamiento, tampoco se puede sobrescribir una revisión posterior. */
  private refresh(card: ProgressCard): void {
    const protectThrough = this.isTemporary(card) ? this.revision(card.branch) : undefined;
    this.loadCard(progressStorageKey(card), protectThrough);
  }

  private save(card: ProgressCard, content: Omit<StoredProgress, 'version'> | undefined): void {
    const key = progressStorageKey(card);
    const progress: StoredProgress | undefined = content && { version: FORMAT_VERSION, ...content };
    this.setCard(key, progress);
    try {
      // `null` distingue un vaciado de una ficha sin migrar, incluso si v1 vuelve a escribir.
      // El original solo se retira tras guardar con éxito; una cuota agotada lo deja intacto.
      localStorage.setItem(key, JSON.stringify(progress ?? null));
      localStorage.removeItem(legacyKey(key));
      this.blocked.set(false);
      this.setUnsaved(key, false);
    } catch {
      this.setUnsaved(key, true);
    }
  }

  private loadAll(): void {
    try {
      const cards = new Map<string, StoredProgress>();
      for (let i = 0; i < localStorage.length; i++) {
        const key = currentKey(localStorage.key(i));
        if (!key || cards.has(key)) continue;
        const progress = readProgress(key);
        if (progress) cards.set(key, progress);
      }
      this.cards.set(cards);
      this.unsaved.set(new Set());
    } catch {
      this.blocked.set(true);
    }
  }

  /** Respeta las marcas temporales hasta que otra pestaña avance a una revisión más reciente. */
  private loadCard(key: string, protectThrough?: number): void {
    try {
      const progress = readProgress(key);
      if (protectThrough !== undefined && (!progress || progress.revision <= protectThrough))
        return;
      this.setCard(key, progress);
      this.setUnsaved(key, false);
    } catch {
      this.blocked.set(true);
    }
  }

  private setCard(key: string, progress: StoredProgress | undefined): void {
    this.cards.update((current) => {
      const next = new Map(current);
      if (progress) next.set(key, progress);
      else next.delete(key);
      return next;
    });
  }

  private setUnsaved(key: string, unsaved: boolean): void {
    if (this.unsaved().has(key) === unsaved) return;
    this.unsaved.update((current) => {
      const next = new Set(current);
      if (unsaved) next.add(key);
      else next.delete(key);
      return next;
    });
  }
}

/** Solo se consulta v1 mientras no se haya guardado o vaciado la ficha en v2. */
function readProgress(key: string): StoredProgress | undefined {
  const current = localStorage.getItem(key);
  const raw = current ?? localStorage.getItem(legacyKey(key));
  if (!raw) return undefined;
  try {
    const { version, revision, requirementIds, markedIds } = (JSON.parse(raw) ?? {}) as Partial<
      Record<keyof StoredProgress, unknown>
    >;
    if (!isIdList(requirementIds) || !isIdList(markedIds)) return undefined;
    // La versión 1 precede a las revisiones numeradas. Se migra al escribir, nunca al leer.
    if (current === null) {
      return version === 1
        ? { version: FORMAT_VERSION, revision: 0, requirementIds, markedIds }
        : undefined;
    }
    if (version !== FORMAT_VERSION || typeof revision !== 'number') return undefined;
    if (!Number.isSafeInteger(revision) || revision < 1) return undefined;
    return { version, revision, requirementIds, markedIds };
  } catch {
    return undefined;
  }
}

function isIdList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}
