import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormField, form, required, submit } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { MAX_FILE_SIZE_MB } from '@core/tokens/max-file-size.token';
import { problemDetailMessage } from '@core/utils/http-error.utils';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { DatePickerComponent } from '@shared/components/form-controls/date-picker/date-picker.component';
import { FileUpload } from '@shared/components/form-controls/file-upload/file-upload';
import type { PersonSearchOption } from '@shared/components/form-controls/person-search/person-search';
import {
  SelectComponent,
  type SelectOption,
} from '@shared/components/form-controls/select/select.component';
import { boliviaToday } from '@shared/utils/bolivia-today';
import { notFuture } from '@shared/utils/not-future.validator';

import { LeaderPicker } from './components/leader-picker/leader-picker';
import { TrainingHistoryService } from './services/training-history.service';
import { TrainingLevelGrantsService } from './services/training-level-grants.service';
import {
  CertificateAlreadyUsedError,
  GrantedOnInFutureError,
  InvalidCertificateError,
  LevelAlreadyGrantedError,
  LevelNotFoundError,
  TrainingLeaderNotFoundError,
  trainingHistoryErrorMessage,
} from './training-history.errors';

/** Tipos de certificado que acepta `POST /api/v1/files` para `TRAINING_LEVEL_CERTIFICATE`. */
const CERTIFICATE_ACCEPT = 'application/pdf,image/jpeg,image/png';

/** Nombres de las líneas de formación; el catálogo de niveles solo trae el código. */
const LINE_NAMES: Readonly<Record<string, string>> = {
  PJ: 'Programa de Jóvenes',
  GI: 'Gestión Institucional',
  AE: 'Adultos en el Escultismo',
};

/** Valores del formulario. */
interface RegisterLevelFormModel {
  leader: PersonSearchOption | null;
  lineCode: string;
  levelCode: string;
  grantedOn: string;
  certificate: File | null;
}

type RegisterLevelField = keyof RegisterLevelFormModel;

/** Rechazo de la API; sin `field` corresponde al formulario entero. */
interface ServerError {
  readonly field: RegisterLevelField | null;
  readonly message: string;
}

/**
 * Registro manual de un nivel de formación ya obtenido (ruta
 * `/formacion/dirigentes/registrar-nivel`, protegida con `TRAINING_LEVEL_GRANT_ROLES`).
 *
 * @remarks
 * Con `?personId=` llega con el dirigente elegido. Si el registro falla por una causa ajena al
 * certificado, el reintento reutiliza el archivo ya subido mientras no se cambie por otro. Al
 * registrar muestra un toast y abre la lista de niveles del dirigente.
 */
@Component({
  selector: 'app-register-level-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    DatePickerComponent,
    FileUpload,
    FormField,
    LeaderPicker,
    RouterLink,
    SelectComponent,
  ],
  templateUrl: './register-level-page.html',
})
export class RegisterLevelPage {
  private readonly grants = inject(TrainingLevelGrantsService);
  private readonly history = inject(TrainingHistoryService);
  private readonly toast = inject(NotificationToastService);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Dirigente ya elegido al llegar (parámetro de consulta opcional). */
  readonly personId = input<number | null, unknown>(null, { transform: toPersonId });

  protected readonly certificateAccept = CERTIFICATE_ACCEPT;
  protected readonly certificateMaxSizeMb = inject(MAX_FILE_SIZE_MB);
  protected readonly today = boliviaToday();

  protected readonly preselected = rxResource({
    params: () => this.personId() ?? undefined,
    stream: ({ params }) => this.history.getLeaderHistory(params),
  });

  protected readonly levels = rxResource({ stream: () => this.grants.listGrantableLevels() });

  protected readonly model = signal<RegisterLevelFormModel>({
    leader: null,
    lineCode: '',
    levelCode: '',
    grantedOn: '',
    certificate: null,
  });

  protected readonly grantForm = form(this.model, (p) => {
    required(p.leader, { message: 'Elige al dirigente.' });
    required(p.lineCode, { message: 'Elige la línea de formación.' });
    required(p.levelCode, { message: 'Elige el nivel de formación.' });
    required(p.grantedOn, { message: 'Indica la fecha de obtención.' });
    notFuture(p.grantedOn, { message: 'La fecha de obtención no puede ser futura.' });
  });

  protected readonly submitting = signal(false);

  /** Fuera de Signal Forms: allí el rechazo impediría reintentar hasta editar ese mismo campo. */
  private readonly serverError = linkedSignal<RegisterLevelFormModel, ServerError | null>({
    source: this.model,
    computation: () => null,
  });

  protected readonly lineOptions = computed<SelectOption[]>(() =>
    [...new Set(this.catalog().map((level) => level.trainingLineCode))]
      .map((code) => ({ value: code, label: LINE_NAMES[code] ?? code }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  );

  protected readonly levelOptions = computed<SelectOption[]>(() =>
    this.catalog()
      .filter((level) => level.trainingLineCode === this.model().lineCode)
      .map((level) => ({ value: level.code, label: level.name })),
  );

  protected readonly leaderError = computed(() => this.fieldError('leader'));
  protected readonly lineError = computed(() => this.fieldError('lineCode'));
  protected readonly levelError = computed(() => this.fieldError('levelCode'));
  protected readonly dateError = computed(() => this.fieldError('grantedOn'));
  protected readonly certificateError = computed(() => this.fieldError('certificate'));
  protected readonly apiError = computed(() => {
    const error = this.serverError();
    return error && !error.field ? error.message : '';
  });

  private readonly catalog = computed(() => (this.levels.hasValue() ? this.levels.value() : []));

  /** Certificado subido en un intento anterior; solo vale para ese mismo archivo. */
  private uploaded: { readonly file: File; readonly id: number } | null = null;

  constructor() {
    effect(() => {
      if (this.preselected.hasValue()) {
        const { leader } = this.preselected.value();
        untracked(() => this.grantForm.leader().value.set(leader));
      }
    });
  }

  protected chooseLeader(leader: PersonSearchOption): void {
    this.grantForm.leader().value.set(leader);
    this.focusAfterRender('[data-testid="grant-level-change-leader"] button');
  }

  protected changeLeader(): void {
    this.grantForm.leader().reset(null);
    this.focusAfterRender('#grant-level-leader');
  }

  protected onLineChange(): void {
    this.grantForm.levelCode().reset('');
  }

  protected onCertificateChange(files: readonly File[]): void {
    this.grantForm.certificate().value.set(files[0] ?? null);
  }

  /**
   * Valida el formulario, sube el certificado si hace falta y registra el nivel.
   *
   * @param event - Submit del formulario.
   */
  protected onSubmit(event: Event): void {
    event.preventDefault();
    if (this.submitting()) {
      return;
    }
    void submit(this.grantForm, async () => {
      this.submitting.set(true);
      this.serverError.set(null);
      try {
        await this.register();
      } finally {
        this.submitting.set(false);
      }
    });
  }

  private async register(): Promise<void> {
    const { leader, levelCode, grantedOn, certificate } = this.model();
    const personId = leader!.personId;

    let certificateFileId: number | undefined;
    if (certificate) {
      try {
        certificateFileId = await this.uploadOnce(certificate);
      } catch (error: unknown) {
        this.serverError.set({
          field: 'certificate',
          message: problemDetailMessage(error, 'No se pudo subir el certificado.'),
        });
        return;
      }
      if (this.destroyRef.destroyed) {
        return;
      }
    }

    try {
      const granted = await firstValueFrom(
        this.grants.grantLevel(personId, {
          levelCode,
          grantedOn,
          ...(certificateFileId !== undefined && { certificateFileId }),
        }),
      );
      this.toast.success(`Nivel «${granted.levelName}» registrado a ${leader!.fullName}.`);
    } catch (error: unknown) {
      this.showRejection(error);
      return;
    }
    if (!this.destroyRef.destroyed) {
      void this.router.navigate(['/formacion/dirigentes', personId, 'niveles']);
    }
  }

  private async uploadOnce(file: File): Promise<number> {
    if (this.uploaded?.file !== file) {
      const { id } = await firstValueFrom(this.grants.uploadCertificate(file));
      this.uploaded = { file, id };
    }
    return this.uploaded.id;
  }

  private showRejection(error: unknown): void {
    const field = rejectedField(error);
    if (field === 'certificate') {
      this.uploaded = null;
    }
    this.serverError.set({
      field,
      message: trainingHistoryErrorMessage(error, 'No se pudo registrar el nivel.'),
    });
  }

  private fieldError(name: RegisterLevelField): string {
    const field = this.grantForm[name]();
    const invalid = field.touched() ? field.errors()[0]?.message : undefined;
    const server = this.serverError();
    return invalid ?? (server?.field === name ? server.message : '');
  }

  private focusAfterRender(selector: string): void {
    afterNextRender(
      { read: () => this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus() },
      { injector: this.injector },
    );
  }
}

/** Campo al que corresponde un rechazo de la API; `null` si es del formulario entero. */
function rejectedField(error: unknown): RegisterLevelField | null {
  if (error instanceof TrainingLeaderNotFoundError) {
    return 'leader';
  }
  if (error instanceof LevelAlreadyGrantedError || error instanceof LevelNotFoundError) {
    return 'levelCode';
  }
  if (error instanceof GrantedOnInFutureError) {
    return 'grantedOn';
  }
  return error instanceof InvalidCertificateError || error instanceof CertificateAlreadyUsedError
    ? 'certificate'
    : null;
}

function toPersonId(raw: unknown): number | null {
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : null;
}
