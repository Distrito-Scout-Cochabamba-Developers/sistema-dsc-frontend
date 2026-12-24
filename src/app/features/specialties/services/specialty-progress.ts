import { DestroyRef, Injectable, inject, signal } from '@angular/core';

import type { Specialty } from '../specialty.models';

const KEY_PREFIX = 'dsc.especialidades.progreso.';
const FORMAT_VERSION = 1;

/** Datos de la ficha que identifican su progreso. */
type ProgressCard = Pick<Specialty, 'branch' | 'id' | 'requirements'>;

/** Progreso de una ficha tal como se guarda: solo ids de contenido, nada de quien la usa. */
export interface StoredProgress {
  readonly version: typeof FORMAT_VERSION;
  /** Requisitos vigentes al guardar; comparados con los actuales revelan altas y retiros. */
  readonly requirementIds: readonly string[];
  readonly markedIds: readonly string[];
}

/** «Todos marcados» no implica aprobación oficial. */
export type ProgressState = 'not-started' | 'in-progress' | 'all-marked';

/** Avance de una ficha respecto de sus requisitos vigentes. */
export interface ProgressSummary {
  readonly marked: number;
  readonly total: number;
  readonly state: ProgressState;
}

/** Clave de una ficha en `localStorage`; hay una por ficha para que dos pestañas no se pisen. */
export function progressStorageKey({ branch, id }: Pick<Specialty, 'branch' | 'id'>): string {
  return `${KEY_PREFIX}${branch}.${id}`;
}

/**
 * Marcas personales del beneficiario, guardadas solo en este navegador.
 *
 * @remarks
 * Las lecturas son reactivas y sirven para cualquier ficha, no solo la abierta. Si no se puede
 * guardar, las marcas siguen en memoria hasta recargar e `isTemporary` lo indica.
 */
@Injectable({ providedIn: 'root' })
export class SpecialtyProgress {
  private readonly cards = signal<ReadonlyMap<string, StoredProgress>>(new Map());
  private readonly blocked = signal(false);
  private readonly unsaved = signal<ReadonlySet<string>>(new Set());

  constructor() {
    this.loadAll();

    const onStorage = ({ key }: StorageEvent) => {
      if (key === null) this.loadAll();
      else if (key.startsWith(KEY_PREFIX)) this.loadCard(key);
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

  /** Pone o quita la marca personal de un requisito. */
  setMark(card: ProgressCard, requirementId: string, marked: boolean): void {
    if (!this.isTemporary(card)) this.loadCard(progressStorageKey(card));
    const markedIds = new Set(this.markedIds(card));
    if (marked) markedIds.add(requirementId);
    else markedIds.delete(requirementId);
    this.save(card, markedIds);
  }

  /** Quita todas las marcas de la ficha sin tocar las demás. */
  reset(card: ProgressCard): void {
    this.save(card, new Set());
  }

  private save(card: ProgressCard, markedIds: ReadonlySet<string>): void {
    const key = progressStorageKey(card);
    const progress: StoredProgress | undefined = markedIds.size
      ? {
          version: FORMAT_VERSION,
          requirementIds: card.requirements.map(({ id }) => id),
          markedIds: [...markedIds],
        }
      : undefined;
    this.setCard(key, progress);
    try {
      if (progress) localStorage.setItem(key, JSON.stringify(progress));
      else localStorage.removeItem(key);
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
        const key = localStorage.key(i);
        if (!key?.startsWith(KEY_PREFIX)) continue;
        const progress = parseProgress(localStorage.getItem(key));
        if (progress) cards.set(key, progress);
      }
      this.cards.set(cards);
      this.unsaved.set(new Set());
    } catch {
      this.blocked.set(true);
    }
  }

  private loadCard(key: string): void {
    try {
      this.setCard(key, parseProgress(localStorage.getItem(key)));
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

/** Progreso guardado, o `undefined` si falta, está dañado o es de un formato desconocido. */
function parseProgress(raw: string | null): StoredProgress | undefined {
  if (!raw) return undefined;
  try {
    const { version, requirementIds, markedIds } = (JSON.parse(raw) ?? {}) as Partial<
      Record<keyof StoredProgress, unknown>
    >;
    return version === FORMAT_VERSION && isIdList(requirementIds) && isIdList(markedIds)
      ? { version, requirementIds, markedIds }
      : undefined;
  } catch {
    return undefined;
  }
}

function isIdList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}
