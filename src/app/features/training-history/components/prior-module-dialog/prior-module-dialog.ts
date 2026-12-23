import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormField,
  type TreeValidationResult,
  form,
  maxLength,
  required,
  submit,
} from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { MAX_FILE_SIZE_MB } from '@core/tokens/max-file-size.token';
import { TrainingModulesService } from '@core/services/training-modules.service';
import { problemDetailMessage } from '@core/utils/http-error.utils';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { DatePickerComponent } from '@shared/components/form-controls/date-picker/date-picker.component';
import { FileUpload } from '@shared/components/form-controls/file-upload/file-upload';
import {
  SelectComponent,
  type SelectOption,
} from '@shared/components/form-controls/select/select.component';
import { TextareaComponent } from '@shared/components/form-controls/textarea/textarea.component';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';
import { boliviaToday } from '@shared/utils/bolivia-today';
import { notFuture } from '@shared/utils/not-future.validator';

import { TrainingHistoryService } from '../../services/training-history.service';
import {
  ApprovalDateInFutureError,
  CertificateAlreadyUsedError,
  CertificateRequiredError,
  InvalidCertificateError,
  PriorModuleNotFoundError,
  trainingHistoryErrorMessage,
} from '../../training-history.errors';
import type { PriorModuleRecordDto } from '../../training-history.models';

/** Tipos de certificado que acepta `POST /api/v1/files` para `PRIOR_MODULE_CERTIFICATE`. */
const CERTIFICATE_ACCEPT = 'application/pdf,image/jpeg,image/png';
const NOTES_MAX_LENGTH = 500;

/** Valores del formulario; el módulo viaja como texto por el `<select>`. */
interface PriorModuleFormModel {
  moduleId: string;
  approvalDate: string;
  certificate: File | null;
  notes: string;
}

type ModulesState = 'idle' | 'loading' | 'ready' | 'error';

function emptyModel(): PriorModuleFormModel {
  return { moduleId: '', approvalDate: '', certificate: null, notes: '' };
}

/**
 * Diálogo para que el Responsable de Formación Distrital registre a mano un módulo aprobado
 * antes del sistema en el historial formativo de un dirigente.
 *
 * @remarks
 * Pide módulo, fecha de aprobación (no futura en hora de Bolivia), certificado obligatorio y
 * observaciones opcionales. Sube el certificado con {@link TrainingHistoryService.uploadCertificate}
 * y registra con {@link TrainingHistoryService.registerPriorModule}; si el registro falla por una
 * causa ajena al certificado, el reintento reutiliza el archivo ya subido. Los errores del
 * contrato se muestran en su campo o como alerta general. Al registrar muestra un toast de éxito
 * y emite `registered`; el padre cierra el diálogo y recarga el historial. Es controlado: el padre
 * pone `open` en `false` al recibir `registered` o `closed`.
 *
 * @example
 * <app-prior-module-dialog
 *   [open]="registrando()"
 *   [personId]="historial().leader.personId"
 *   [leaderName]="historial().leader.fullName"
 *   (registered)="registrando.set(false); recargar()"
 *   (closed)="registrando.set(false)"
 * />
 */
@Component({
  selector: 'app-prior-module-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormField,
    ButtonComponent,
    DatePickerComponent,
    DialogComponent,
    FileUpload,
    SelectComponent,
    TextareaComponent,
  ],
  templateUrl: './prior-module-dialog.html',
  host: { class: 'contents' },
})
export class PriorModuleDialog {
  private readonly history = inject(TrainingHistoryService);
  private readonly modules = inject(TrainingModulesService);
  private readonly toast = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);

  /** Muestra (`true`) u oculta (`false`) el diálogo; al abrirse el formulario empieza vacío. */
  readonly open = input(false);

  /** Dirigente al que se agrega el módulo. */
  readonly personId = input.required<number>();

  /** Nombre del dirigente, para el encabezado y el aviso de éxito. */
  readonly leaderName = input('');

  /** La API registró el módulo previo. */
  readonly registered = output<PriorModuleRecordDto>();

  /** El usuario cerró sin registrar (cancelar, Esc, botón de cerrar o clic en el fondo). */
  readonly closed = output<void>();

  protected readonly certificateAccept = CERTIFICATE_ACCEPT;
  protected readonly certificateMaxSizeMb = inject(MAX_FILE_SIZE_MB);
  protected readonly notesMaxLength = NOTES_MAX_LENGTH;

  protected readonly modulesState = signal<ModulesState>('idle');
  protected readonly moduleOptions = signal<SelectOption[]>([]);

  protected readonly model = signal<PriorModuleFormModel>(emptyModel());
  protected readonly priorForm = form(this.model, (p) => {
    required(p.moduleId, { message: 'Elige el módulo aprobado.' });
    required(p.approvalDate, { message: 'Indica la fecha de aprobación.' });
    notFuture(p.approvalDate, { message: 'La fecha de aprobación no puede ser futura.' });
    required(p.certificate, { message: 'Adjunta el certificado del módulo.' });
    maxLength(p.notes, NOTES_MAX_LENGTH, {
      message: `Las observaciones admiten hasta ${NOTES_MAX_LENGTH} caracteres.`,
    });
  });

  protected readonly submitting = signal(false);

  /** Error de la API que no corresponde a un campo. */
  protected readonly apiError = signal('');

  /** Hoy en Bolivia (`yyyy-MM-dd`): tope de la fecha de aprobación; se recalcula al abrir. */
  protected readonly today = signal(boliviaToday());

  protected readonly moduleError = computed(() => this.visibleError(this.priorForm.moduleId()));
  protected readonly dateError = computed(() => this.visibleError(this.priorForm.approvalDate()));
  protected readonly certificateError = computed(() =>
    this.visibleError(this.priorForm.certificate()),
  );
  protected readonly notesError = computed(() => this.visibleError(this.priorForm.notes()));

  /** Certificado ya subido en un intento anterior, reutilizable mientras no cambie el archivo. */
  private uploaded: { readonly file: File; readonly id: number } | null = null;

  constructor() {
    effect(() => {
      if (this.open()) {
        untracked(() => this.prepare());
      }
    });
  }

  protected onCertificateChange(files: readonly File[]): void {
    this.priorForm.certificate().value.set(files[0] ?? null);
    this.priorForm.certificate().markAsTouched();
  }

  protected cancel(): void {
    if (!this.submitting()) {
      this.closed.emit();
    }
  }

  protected loadModules(): void {
    this.modulesState.set('loading');
    this.modules
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (modules) => {
          this.moduleOptions.set(
            modules.map((module) => ({ value: String(module.id), label: module.name })),
          );
          this.modulesState.set('ready');
        },
        error: () => this.modulesState.set('error'),
      });
  }

  /**
   * Valida el formulario, sube el certificado si hace falta y registra el módulo previo.
   *
   * @param event - Submit del formulario (Enter); el botón de registrar llama sin evento.
   */
  protected onSubmit(event?: Event): void {
    event?.preventDefault();
    if (this.submitting()) {
      return;
    }
    void submit(this.priorForm, async () => {
      this.submitting.set(true);
      this.apiError.set('');
      try {
        return await this.register();
      } finally {
        this.submitting.set(false);
      }
    });
  }

  private async register(): Promise<TreeValidationResult> {
    const value = this.model();
    let certificateFileId: number;
    try {
      certificateFileId = await this.certificateFileId(value.certificate!);
    } catch (error: unknown) {
      this.apiError.set(problemDetailMessage(error, 'No se pudo subir el certificado.'));
      return undefined;
    }

    try {
      const record = await firstValueFrom(
        this.history.registerPriorModule(this.personId(), {
          moduleId: Number(value.moduleId),
          approvalDate: value.approvalDate,
          certificateFileId,
          notes: value.notes.trim() || null,
        }),
      );
      this.toast.success(this.successMessage(value.moduleId));
      this.registered.emit(record);
      return undefined;
    } catch (error: unknown) {
      return this.toFormErrors(error);
    }
  }

  private async certificateFileId(file: File): Promise<number> {
    if (this.uploaded?.file === file) {
      return this.uploaded.id;
    }
    const uploaded = await firstValueFrom(this.history.uploadCertificate(file));
    this.uploaded = { file, id: uploaded.id };
    return uploaded.id;
  }

  private toFormErrors(error: unknown): TreeValidationResult {
    const message = trainingHistoryErrorMessage(error, 'No se pudo registrar el módulo.');
    if (error instanceof ApprovalDateInFutureError) {
      return { kind: 'server', message, fieldTree: this.priorForm.approvalDate };
    }
    if (error instanceof PriorModuleNotFoundError) {
      return { kind: 'server', message, fieldTree: this.priorForm.moduleId };
    }
    if (
      error instanceof CertificateRequiredError ||
      error instanceof InvalidCertificateError ||
      error instanceof CertificateAlreadyUsedError
    ) {
      this.uploaded = null;
      return { kind: 'server', message, fieldTree: this.priorForm.certificate };
    }
    this.apiError.set(message);
    return undefined;
  }

  private prepare(): void {
    this.today.set(boliviaToday());
    this.apiError.set('');
    this.uploaded = null;
    this.priorForm().reset(emptyModel());
    if (this.modulesState() === 'idle' || this.modulesState() === 'error') {
      this.loadModules();
    }
  }

  private successMessage(moduleId: string): string {
    const moduleName = this.moduleOptions().find((option) => option.value === moduleId)?.label;
    const subject = moduleName ? `Módulo «${moduleName}» registrado` : 'Módulo registrado';
    const leader = this.leaderName();
    return leader
      ? `${subject} en el historial formativo de ${leader}.`
      : `${subject} en el historial formativo.`;
  }

  private visibleError(field: {
    touched(): boolean;
    errors(): readonly { message?: string }[];
  }): string {
    return field.touched() ? (field.errors()[0]?.message ?? '') : '';
  }
}
