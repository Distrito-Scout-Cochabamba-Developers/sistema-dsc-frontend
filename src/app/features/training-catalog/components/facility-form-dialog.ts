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
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { Observable } from 'rxjs';

import { problemDetailMessage } from '@core/utils/http-error.utils';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ErrorNotice } from '@shared/components/feedback/error-notice/error-notice';
import { CapacitySelectorComponent } from '@shared/components/form-controls/capacity-selector/capacity-selector.component';
import { TextFieldComponent } from '@shared/components/form-controls/text-field/text-field.component';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';
import { foldText } from '@shared/utils/matches-search';

import { FacilityService } from '../services/facility';
import type { FacilityApiDto, UpdatedFacilityApiDto } from '../training-catalog.models';

/** Alta y edición de un lugar; si el nombre ya existe desactivado, ofrece reactivarlo. */
@Component({
  selector: 'app-facility-form-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    CapacitySelectorComponent,
    DialogComponent,
    ErrorNotice,
    TextFieldComponent,
  ],
  templateUrl: './facility-form-dialog.html',
  host: { class: 'contents' },
})
export class FacilityFormDialog {
  private readonly service = inject(FacilityService);
  private readonly destroyRef = inject(DestroyRef);

  /** Muestra el diálogo. */
  readonly open = input(false);

  /** Lugar a editar; `null` para registrar uno. */
  readonly facility = input<FacilityApiDto | null>(null);

  /** Lugares registrados, también los desactivados, para detectar nombres repetidos. */
  readonly facilities = input<readonly FacilityApiDto[]>([]);

  /** Lugar creado, editado o reactivado. */
  readonly saved = output<UpdatedFacilityApiDto>();

  /** Cierre sin guardar. */
  readonly closed = output<void>();

  private readonly capacitySelector = viewChild(CapacitySelectorComponent);
  private readonly nameField = viewChild(TextFieldComponent);

  protected readonly name = signal('');
  protected readonly capacity = signal<number | null>(null);
  protected readonly capacityInvalid = signal(false);
  protected readonly submitting = signal(false);
  protected readonly saveError = signal('');
  private readonly attempted = signal(false);

  private readonly match = computed(() => {
    const name = foldText(this.name());
    return this.facilities().find(
      (item) => item.id !== this.facility()?.id && foldText(item.name) === name,
    );
  });

  protected readonly inactiveMatch = computed(() => {
    const match = this.match();
    return match && !match.isActive ? match : null;
  });

  protected readonly nameError = computed(() => {
    if (this.match()?.isActive) {
      return 'Ya hay un lugar con este nombre.';
    }
    return this.attempted() && !this.name().trim() ? 'Escribe el nombre del lugar.' : '';
  });

  protected readonly capacityError = computed(() =>
    this.capacity() === 0 ? 'Debe ser al menos 1. Si no hay límite, deja el campo vacío.' : '',
  );

  constructor() {
    effect(() => {
      if (!this.open()) {
        return;
      }
      const facility = this.facility();
      untracked(() => {
        this.name.set(facility?.name ?? '');
        this.capacity.set(facility?.capacity ?? null);
        this.capacitySelector()?.reset(facility?.capacity ?? null);
        this.saveError.set('');
        this.attempted.set(false);
      });
    });
  }

  protected onNameChange(name: string): void {
    this.name.set(name);
    this.saveError.set('');
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.save();
  }

  protected save(): void {
    if (this.submitting()) {
      return;
    }
    this.attempted.set(true);
    if (this.nameError() || this.inactiveMatch()) {
      this.nameField()?.focus();
      return;
    }
    if (this.capacityInvalid() || this.capacityError()) {
      this.capacitySelector()?.focus();
      return;
    }

    const body = { name: this.name().trim(), capacity: this.capacity() };
    const current = this.facility();
    this.send(current ? this.service.update(current.id, body) : this.service.create(body));
  }

  protected reactivate(facility: FacilityApiDto): void {
    if (this.submitting()) {
      return;
    }
    this.send(
      this.service.update(facility.id, {
        name: facility.name,
        capacity: facility.capacity,
        isActive: true,
      }),
    );
  }

  private send(request: Observable<UpdatedFacilityApiDto>): void {
    this.submitting.set(true);
    this.saveError.set('');
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (facility) => {
        this.submitting.set(false);
        this.saved.emit(facility);
      },
      error: (error: unknown) => {
        this.submitting.set(false);
        this.saveError.set(
          problemDetailMessage(error, 'No se pudo guardar el lugar. Intenta de nuevo.'),
        );
      },
    });
  }
}
