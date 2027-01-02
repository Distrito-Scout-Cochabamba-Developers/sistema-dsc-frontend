import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { MAX_FILE_SIZE_MB } from '@core/tokens/max-file-size.token';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ErrorNotice } from '@shared/components/feedback/error-notice/error-notice';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import { CheckboxComponent } from '@shared/components/form-controls/checkbox/checkbox.component';
import { FileUpload } from '@shared/components/form-controls/file-upload/file-upload';
import { ProgressBarComponent } from '@shared/components/indicators/progress-bar/progress-bar.component';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';

import {
  ModuleNotPresentableError,
  bookletErrorMessage,
  isOutdatedBookletError,
} from '../../booklet.errors';
import type { BookletDto, BookletBranchDto, KeyDateDto, NextSubmissionDto } from '../../booklet.models';
import { SubmissionService } from '../../services/submission.service';
import { submissionGuide, submissionTitle } from '../../submission-guide';
import { ModuleSelection, type ModuleToggle } from '../module-selection/module-selection';

const BOOKLET_INPUT_ID = 'submission-booklet';
const PROGRAM_CYCLE_INPUT_ID = 'submission-program-cycle';

/**
 * Formulario del asesor para hacer el siguiente envío: confirma la rama (solo en el primero),
 * muestra la guía de contenido, elige los módulos (solo en el tercero) y sube los archivos.
 *
 * @remarks
 * Emite `changed` cuando el padre debe volver a pedir el cuadernillo; mientras lo hace debe pasar
 * `refreshing` para que no se pueda repetir el envío.
 */
@Component({
  selector: 'app-submission-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    CheckboxComponent,
    DialogComponent,
    DscDatePipe,
    ErrorNotice,
    FileUpload,
    ModuleSelection,
    ProgressBarComponent,
    SkeletonComponent,
  ],
  host: { class: 'block' },
  templateUrl: './submission-form.html',
})
export class SubmissionForm {
  /** Cuadernillo al que corresponde el envío. */
  readonly booklet = input.required<BookletDto>();

  /** Envío que se va a hacer. */
  readonly next = input.required<NextSubmissionDto>();

  /** El padre está actualizando el cuadernillo. */
  readonly refreshing = input(false);

  /** El cuadernillo cambió o quedó desactualizado: hay que volver a pedirlo. */
  readonly changed = output<void>();

  private readonly service = inject(SubmissionService);
  private readonly toasts = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly branchCheckbox = viewChild(CheckboxComponent);

  protected readonly bookletInputId = BOOKLET_INPUT_ID;
  protected readonly programCycleInputId = PROGRAM_CYCLE_INPUT_ID;
  protected readonly maxFileSizeMb = inject(MAX_FILE_SIZE_MB);

  protected readonly bookletFile = signal<File | null>(null);
  protected readonly programCycleFile = signal<File | null>(null);
  protected readonly attachments = signal<readonly File[]>([]);

  /** El asesor ya intentó enviar: se muestran los datos que faltan. */
  private readonly attempted = signal(false);

  protected readonly sending = signal(false);
  protected readonly percent = signal<number | null>(0);
  protected readonly submitError = signal('');

  /** Rama que vio el asesor al abrir la confirmación; `null` con el diálogo cerrado. */
  protected readonly incorrectBranch = signal<BookletBranchDto | null>(null);
  protected readonly reportingBranch = signal(false);
  protected readonly reportError = signal('');

  protected readonly busy = computed(
    () => this.sending() || this.reportingBranch() || this.refreshing(),
  );

  protected readonly title = computed(() => {
    const { number, version } = this.next();
    return version > 1 ? `${submissionTitle(number)}, versión ${version}` : submissionTitle(number);
  });

  protected readonly guide = computed(() =>
    submissionGuide(this.booklet().levelCode, this.next().number, this.next().version),
  );

  /** Rama por confirmar; solo en el primer envío. */
  protected readonly branch = computed(() =>
    this.next().number === 1 ? (this.booklet().leaderCurrentBranch ?? null) : null,
  );

  private readonly branchCode = computed(() => this.branch()?.code);

  /** Confirmación de la rama; se pierde si la rama cambia. */
  protected readonly branchConfirmed = linkedSignal<string | undefined, boolean>({
    source: this.branchCode,
    computation: () => false,
  });

  protected readonly deadline = computed<KeyDateDto | null>(() => {
    const { number, version } = this.next();
    const { keyDates } = this.booklet();
    if (version > 1 || !keyDates) {
      return null;
    }
    return { 2: keyDates.secondSubmission, 3: keyDates.thirdSubmission }[number] ?? null;
  });

  protected readonly presentsModules = computed(() => this.next().number === 3);

  /** Cuadernillo del que se piden módulos; estable aunque el padre actualice sus datos. */
  private readonly modulesBookletId = computed(() =>
    this.presentsModules() ? this.booklet().id : undefined,
  );

  protected readonly modules = rxResource({
    params: () => this.modulesBookletId(),
    stream: ({ params: id }) => this.service.getPresentableModules(id),
  });

  protected readonly modulesError = computed(() => {
    const error = this.modules.error();
    return error
      ? bookletErrorMessage(error, 'No se pudieron cargar los módulos presentables. Inténtalo de nuevo.')
      : '';
  });

  /** Módulos que el asesor desmarcó: así los demás siguen elegidos si la lista se recarga. */
  private readonly deselectedIds = signal<ReadonlySet<number>>(new Set());

  protected readonly selectedModuleIds = computed<ReadonlySet<number>>(() => {
    const listed = this.modules.hasValue() ? this.modules.value().modules : [];
    const deselected = this.deselectedIds();
    return new Set(listed.map(({ moduleId }) => moduleId).filter((id) => !deselected.has(id)));
  });

  /** Falta la lista vigente de módulos, sin la que no se puede hacer el tercer envío. */
  protected readonly modulesPending = computed(
    () => this.presentsModules() && (this.modules.isLoading() || !this.modules.hasValue()),
  );

  protected readonly branchMissing = computed(() => this.branch() !== null && !this.branchConfirmed());
  protected readonly branchError = computed(() => this.attempted() && this.branchMissing());
  protected readonly bookletError = computed(() =>
    this.attempted() && !this.bookletFile() ? 'Falta el cuadernillo en PDF.' : '',
  );
  protected readonly programCycleError = computed(() =>
    this.attempted() && !this.programCycleFile() ? 'Falta el ciclo de programa en Excel.' : '',
  );

  protected toggleModule({ moduleId, selected }: ModuleToggle): void {
    this.deselectedIds.update((current) => {
      const next = new Set(current);
      if (selected) {
        next.delete(moduleId);
      } else {
        next.add(moduleId);
      }
      return next;
    });
  }

  protected send(): void {
    if (this.busy() || this.modulesPending()) {
      return;
    }
    this.attempted.set(true);
    this.submitError.set('');
    const booklet = this.bookletFile();
    const programCycle = this.programCycleFile();
    if (this.branchMissing() || !booklet || !programCycle) {
      this.focusFirstMissing();
      return;
    }

    const { number, version } = this.next();
    this.sending.set(true);
    this.percent.set(0);
    this.service
      .submit(this.booklet().id, {
        expectedNumber: number,
        expectedVersion: version,
        booklet,
        programCycle,
        attachments: this.attachments(),
        confirmedBranchCode: this.branch()?.code,
        presentedModuleIds: this.presentsModules() ? [...this.selectedModuleIds()] : undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (upload) => {
          if (upload.kind === 'uploading') {
            this.percent.set(upload.percent);
            return;
          }
          this.toasts.success(`${this.title()}: registrado y en revisión.`);
          // Primero se avisa al padre: `refreshing` toma el relevo de `sending` sin dejar un hueco.
          this.changed.emit();
          this.sending.set(false);
        },
        error: (error: unknown) => {
          const message = bookletErrorMessage(error, 'No se pudo hacer el envío. Inténtalo de nuevo.');
          if (isOutdatedBookletError(error)) {
            this.toasts.error(message);
            this.changed.emit();
          } else {
            this.submitError.set(message);
            if (error instanceof ModuleNotPresentableError) {
              this.modules.reload();
            }
          }
          this.sending.set(false);
        },
      });
  }

  protected closeIncorrectBranch(): void {
    if (!this.reportingBranch()) {
      this.incorrectBranch.set(null);
      this.reportError.set('');
    }
  }

  protected reportIncorrectBranch(): void {
    const branch = this.incorrectBranch();
    if (!branch || this.busy()) {
      return;
    }
    this.reportingBranch.set(true);
    this.reportError.set('');
    this.service
      .reportIncorrectBranch(this.booklet().id, branch.code)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.toasts.success(`Avisamos a ${this.booklet().leader.fullName} que actualice su rama.`);
          this.incorrectBranch.set(null);
          this.changed.emit();
          this.reportingBranch.set(false);
        },
        error: (error: unknown) => {
          const message = bookletErrorMessage(
            error,
            'No se pudo avisar al dirigente. Inténtalo de nuevo.',
          );
          if (isOutdatedBookletError(error)) {
            this.toasts.error(message);
            this.incorrectBranch.set(null);
            this.changed.emit();
          } else {
            this.reportError.set(message);
          }
          this.reportingBranch.set(false);
        },
      });
  }

  /** Lleva al primer dato que falta: en móvil queda fuera de la vista. */
  private focusFirstMissing(): void {
    if (this.branchMissing()) {
      this.branchCheckbox()?.focus();
      return;
    }
    const inputId = this.bookletFile() ? PROGRAM_CYCLE_INPUT_ID : BOOKLET_INPUT_ID;
    this.host.nativeElement.querySelector<HTMLInputElement>(`#${inputId}`)?.focus();
  }
}
