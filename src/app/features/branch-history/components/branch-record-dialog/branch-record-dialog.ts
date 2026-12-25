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
import { type FieldState, FormField, form, required, submit, validate } from '@angular/forms/signals';
import { type Observable, firstValueFrom, map, throwError } from 'rxjs';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { CheckboxComponent } from '@shared/components/form-controls/checkbox/checkbox.component';
import { DatePickerComponent } from '@shared/components/form-controls/date-picker/date-picker.component';
import {
  SelectComponent,
  type SelectOption,
} from '@shared/components/form-controls/select/select.component';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';
import { boliviaToday } from '@shared/utils/bolivia-today';

import type {
  BranchCode,
  BranchRecordDto,
  WriteBranchRecordDto,
} from '../../branch-history.models';
import { branchHistoryErrorMessage } from '../../branch-history.errors';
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
  imports: [
    FormField,
    ButtonComponent,
    CheckboxComponent,
    DatePickerComponent,
    DscDatePipe,
    SelectComponent,
  ],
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

  protected readonly scoutGroupOptions = toOptions(this.service.listScoutGroups(), (item) => ({
    value: String(item.id),
    label: item.name,
  }));

  protected readonly branchOptions = toOptions(this.service.listBranches(), (item) => ({
    value: item.code,
    label: item.name,
  }));

  private readonly positions = toSignal(this.service.listScoutPositions(), {
    initialValue: [],
  });

  protected readonly positionOptions = computed<SelectOption[]>(() =>
    this.positions().map((item) => ({ value: String(item.id), label: item.name })),
  );

  /** Aclaración del cargo elegido (D11). */
  protected readonly positionHint = computed(
    () =>
      this.positions().find((item) => String(item.id) === this.model().positionId)?.description ??
      '',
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

  protected readonly startDateError = computed(() => visibleError(this.recordForm.startDate()));
  protected readonly endDateError = computed(() => visibleError(this.recordForm.endDate()));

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
      document.body.style.overflow = 'hidden';
      if (!el.open && typeof el.showModal === 'function') {
        el.showModal();
      }
    });
  }

  /** El usuario cerró el diálogo nativo. */
  protected onNativeClose(): void {
    this.closed.emit();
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
        this.apiError.set(branchHistoryErrorMessage(error, 'No se pudo guardar el registro.'));
      } finally {
        this.submitting.set(false);
      }
    });
  }

  private persist(mode: BranchRecordDialogMode): Observable<BranchRecordDto> {
    const value = this.model();
    if (mode === 'create') {
      return this.service.createRecord(toWriteDto(value));
    }
    const id = this.record()?.id;
    if (id === undefined) {
      return throwError(() => new Error(`Falta el registro para la acción ${mode}.`));
    }
    return mode === 'edit'
      ? this.service.updateRecord(id, toWriteDto(value))
      : this.service.closeRecord(id, value.endDate);
  }
}

function visibleError(field: FieldState<string>): string {
  return field.touched() ? (field.errors()[0]?.message ?? '') : '';
}

function toOptions<T>(source: Observable<readonly T[]>, toOption: (item: T) => SelectOption) {
  return toSignal(source.pipe(map((items) => items.map(toOption))), {
    initialValue: [] as SelectOption[],
  });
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
