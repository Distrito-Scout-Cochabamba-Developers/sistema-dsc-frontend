import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormField, form, required, submit, validate } from '@angular/forms/signals';
import { type Observable, firstValueFrom, map } from 'rxjs';

import { problemDetailMessage } from '@core/utils/http-error.utils';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { CheckboxComponent } from '@shared/components/form-controls/checkbox/checkbox.component';
import { DatePickerComponent } from '@shared/components/form-controls/date-picker/date-picker.component';
import {
  SelectComponent,
  type SelectOption,
} from '@shared/components/form-controls/select/select.component';

import type {
  BranchCode,
  BranchRecordDto,
  WriteBranchRecordDto,
} from '../../branch-history.models';
import { BranchHistoryError } from '../../branch-history.errors';
import { BranchHistoryService } from '../../services/branch-history.service';

/** Acción del diálogo: alta, corrección de un registro o cierre de un registro vigente. */
export type BranchRecordDialogMode = 'create' | 'edit' | 'close';

/** Resultado emitido tras guardar con éxito. */
export interface BranchRecordSaved {
  /** Acción realizada. */
  readonly mode: BranchRecordDialogMode;
  /** Registro devuelto por la API. */
  readonly record: BranchRecordDto;
}

/** Valores editables del formulario; los ids viajan como texto por los `<select>`. */
interface BranchRecordFormModel {
  scoutGroupId: string;
  branchCode: string;
  positionId: string;
  startDate: string;
  endDate: string;
  isPrimary: boolean;
}

const EMPTY_MODEL: BranchRecordFormModel = {
  scoutGroupId: '',
  branchCode: '',
  positionId: '',
  startDate: '',
  endDate: '',
  isPrimary: true,
};

// TODO(#179): migrar el `<dialog>` local a `app-dialog`.
/**
 * Diálogo para agregar, corregir o cerrar un registro del historial de rama propio.
 *
 * @remarks
 * Cambiar de rama es cerrar el registro vigente (`mode = 'close'`) y luego crear uno nuevo
 * (`mode = 'create'`). Persiste vía {@link BranchHistoryService}, muestra los errores de la API en
 * línea y emite `saved` para que la página muestre el aviso de éxito.
 */
@Component({
  selector: 'app-branch-record-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, ButtonComponent, CheckboxComponent, DatePickerComponent, SelectComponent],
  templateUrl: './branch-record-dialog.html',
  styles: `
    :host {
      display: contents;
    }
  `,
})
export class BranchRecordDialog {
  private readonly service = inject(BranchHistoryService);
  private readonly destroyRef = inject(DestroyRef);

  /** Controla la visibilidad del `<dialog>`. */
  readonly open = input(false);

  /** Acción a realizar. */
  readonly mode = input<BranchRecordDialogMode>('create');

  /** Registro a corregir o cerrar; se ignora en alta. */
  readonly record = input<BranchRecordDto | null>(null);

  // TODO(#182): la página puede reemplazar su banner por un toast al recibir este evento.
  /** La API confirmó la acción; la página muestra el aviso de éxito y recarga. */
  readonly saved = output<BranchRecordSaved>();

  /** Cierre sin guardar (cancelar, backdrop o Escape). */
  readonly closed = output<void>();

  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly scoutGroupOptions = toSignal(
    this.service
      .listScoutGroups()
      .pipe(
        map((items): SelectOption[] =>
          items.map((item) => ({ value: String(item.id), label: item.name })),
        ),
      ),
    { initialValue: [] as SelectOption[] },
  );

  protected readonly branchOptions = toSignal(
    this.service
      .listBranches()
      .pipe(
        map((items): SelectOption[] =>
          items.map((item) => ({ value: item.code, label: item.name })),
        ),
      ),
    { initialValue: [] as SelectOption[] },
  );

  protected readonly positionOptions = toSignal(
    this.service
      .listScoutPositions()
      .pipe(
        map((items): SelectOption[] =>
          items.map((item) => ({ value: String(item.id), label: item.name })),
        ),
      ),
    { initialValue: [] as SelectOption[] },
  );

  protected readonly model = signal<BranchRecordFormModel>({ ...EMPTY_MODEL });

  protected readonly recordForm = form(this.model, (p) => {
    const editsRecord = () => !this.isClose();
    required(p.scoutGroupId, { message: 'Elige el grupo scout.', when: editsRecord });
    required(p.branchCode, { message: 'Elige la rama.', when: editsRecord });
    required(p.positionId, { message: 'Elige el cargo.', when: editsRecord });
    required(p.startDate, { message: 'Indica la fecha de inicio.', when: editsRecord });
    required(p.endDate, { message: 'Indica la fecha de fin.', when: () => this.isClose() });
    validate(p.startDate, ({ value }) =>
      value() > this.today()
        ? { kind: 'futureDate', message: 'La fecha de inicio no puede ser futura.' }
        : undefined,
    );
    validate(p.endDate, ({ value, valueOf }) => {
      const end = value();
      if (!end) {
        return undefined;
      }
      if (end > this.today()) {
        return { kind: 'futureDate', message: 'La fecha de fin no puede ser futura.' };
      }
      const start = valueOf(p.startDate);
      return start && end < start
        ? {
            kind: 'endBeforeStart',
            message: 'La fecha de fin no puede ser anterior a la de inicio.',
          }
        : undefined;
    });
  });

  protected readonly submitting = signal(false);

  /** Error de la API del último intento de guardar. */
  protected readonly apiError = signal('');

  /** Hoy en Bolivia (`yyyy-MM-dd`): tope de las fechas; se recalcula al abrir. */
  protected readonly today = signal(boliviaToday());

  protected readonly isClose = computed(() => this.mode() === 'close');

  protected readonly title = computed(() => TITLES[this.mode()]);

  constructor() {
    this.destroyRef.onDestroy(() => document.body.style.removeProperty('overflow'));

    effect(() => {
      if (!this.open()) {
        return;
      }
      const record = this.mode() === 'create' ? null : this.record();
      untracked(() => {
        this.today.set(boliviaToday());
        this.apiError.set('');
        this.model.set(record ? toFormModel(record) : { ...EMPTY_MODEL });
        this.recordForm().reset();
      });
    });

    effect(() => {
      const el = this.dialog()?.nativeElement;
      if (!el) {
        return;
      }
      if (this.open()) {
        document.body.style.overflow = 'hidden';
        if (!el.open && typeof el.showModal === 'function') {
          el.showModal();
        }
      } else {
        document.body.style.removeProperty('overflow');
        if (el.open && typeof el.close === 'function') {
          el.close();
        }
      }
    });
  }

  /** El usuario cerró el diálogo nativo. */
  protected onNativeClose(): void {
    if (this.open()) {
      this.closed.emit();
    }
  }

  /**
   * Valida el formulario y persiste la acción del modo actual.
   *
   * @param event - Submit del formulario.
   */
  protected onSubmit(event: Event): void {
    event.preventDefault();
    void submit(this.recordForm, async () => {
      this.submitting.set(true);
      this.apiError.set('');
      try {
        const mode = this.mode();
        const record = await firstValueFrom(this.persist(mode));
        this.saved.emit({ mode, record });
      } catch (error: unknown) {
        this.apiError.set(
          error instanceof BranchHistoryError
            ? error.message
            : problemDetailMessage(error, 'No se pudo guardar el registro.'),
        );
      } finally {
        this.submitting.set(false);
      }
    });
  }

  private persist(mode: BranchRecordDialogMode): Observable<BranchRecordDto> {
    const value = this.model();
    const id = this.record()?.id;
    if (mode === 'create' || id === undefined) {
      return this.service.createRecord(toWriteDto(value));
    }
    return mode === 'edit'
      ? this.service.updateRecord(id, toWriteDto(value))
      : this.service.closeRecord(id, value.endDate);
  }
}

const TITLES: Record<BranchRecordDialogMode, string> = {
  create: 'Agregar registro',
  edit: 'Editar registro',
  close: 'Cerrar registro',
};

function toFormModel(record: BranchRecordDto): BranchRecordFormModel {
  return {
    scoutGroupId: String(record.scoutGroupId),
    branchCode: record.branchCode,
    positionId: String(record.positionId),
    startDate: record.startDate,
    endDate: record.endDate ?? '',
    isPrimary: record.isPrimary,
  };
}

function toWriteDto(value: BranchRecordFormModel): WriteBranchRecordDto {
  return {
    scoutGroupId: Number(value.scoutGroupId),
    branchCode: value.branchCode as BranchCode,
    positionId: Number(value.positionId),
    startDate: value.startDate,
    endDate: value.endDate || null,
    isPrimary: value.isPrimary,
  };
}

// TODO(#190): reemplazar por la utilidad de fecha compartida.
/**
 * Fecha de hoy en Bolivia, la misma referencia que usa el backend para rechazar fechas futuras.
 *
 * @returns Fecha en formato `yyyy-MM-dd`.
 */
function boliviaToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz' }).format(new Date());
}
