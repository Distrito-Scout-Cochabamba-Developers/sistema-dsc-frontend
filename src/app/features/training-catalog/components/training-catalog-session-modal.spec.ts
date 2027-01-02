import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import type { TrainingModuleApiDto } from '@core/models/attendance-api.models';
import { nativeDateInput } from '@shared/components/form-controls/date-picker/date-picker.testing';
import { pressEnter, pressEscape } from '@shared/components/overlays/dialog/dialog.testing';

import type {
  AdminModuleSessionApiDto,
  FacilityApiDto,
  TrainingSessionDraft,
} from '../training-catalog.models';
import { TrainingCatalogSessionModal } from './training-catalog-session-modal';

@Component({
  standalone: true,
  imports: [TrainingCatalogSessionModal],
  template: `
    <app-training-catalog-session-modal
      [open]="open()"
      [module]="module()"
      [session]="session()"
      [facilities]="facilities()"
      [saveError]="saveError()"
      [submitting]="submitting()"
      (closed)="onClosed()"
      (saved)="onSaved($event)"
      (cancelRequested)="lastCancelRequested.set($event)"
    />
  `,
})
class TestHostComponent {
  readonly open = signal(true);
  readonly module = signal<TrainingModuleApiDto>({
    id: 1,
    name: 'Módulo de Liderazgo',
    description: 'Desc',
    trainingLines: [{ id: 1, code: 'AE', name: 'Adultos en el Escultismo', description: null }],
  });
  readonly session = signal<AdminModuleSessionApiDto | null>(null);
  readonly facilities = signal<readonly FacilityApiDto[]>([
    {
      id: 5,
      name: 'Casa Distrital',
      capacity: 25,
      isActive: true,
      isUsed: true,
    },
    {
      id: 6,
      name: 'Campo Escuela',
      capacity: null,
      isActive: true,
      isUsed: true,
    },
    { id: 7, name: 'Salón Pequeño', capacity: 10, isActive: true, isUsed: true },
    { id: 8, name: 'Local Antiguo', capacity: 5, isActive: false, isUsed: true },
  ]);
  readonly saveError = signal('');
  readonly submitting = signal(false);
  readonly lastSaved = signal<TrainingSessionDraft | null>(null);
  savedCount = 0;
  closedCount = 0;
  readonly lastCancelRequested = signal<AdminModuleSessionApiDto | null>(null);

  onSaved(draft: TrainingSessionDraft): void {
    this.savedCount++;
    this.lastSaved.set(draft);
  }

  onClosed(): void {
    this.closedCount++;
    this.open.set(false);
  }
}

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
});

describe('TrainingCatalogSessionModal (modo edición y bloqueo)', () => {
  it('precarga horarios, lugar, cupo y disertante en modo edición y valida cupo >= inscritos', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.componentInstance.session.set({
      id: 42,
      trainingModuleId: 1,
      moduleName: 'Módulo de Liderazgo',
      capacity: 30,
      enrolledCount: 5,
      status: 'SCHEDULED',
      isRegistrationOpen: true,
      startsAt: '2099-12-05T08:30:00-04:00',
      endsAt: '2099-12-05T12:30:00-04:00',
      isEditable: true,
      schedules: [
        {
          id: 100,
          partNumber: 1,
          partTitle: null,
          sessionDate: '2099-12-05',
          startTime: '08:30:00',
          endTime: '12:30:00',
          facilityId: 5,
          facilityName: 'Casa Distrital',
          customLocation: 'Salón 2',
          modality: 'IN_PERSON',
          status: 'SCHEDULED',
          cancelledAt: null,
          cancelledBy: null,
          cancellationReason: null,
          instructor: {
            type: 'INTERNAL',
            fullName: 'Daniel Vargas',
            phone: null,
            institution: null,
            personId: 7,
            userId: 7,
            partNumber: 1,
          },
        },
      ],
    });
    fixture.detectChanges();

    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLElement;
    expect(dialog.textContent).toContain('Editar programación');
    expect(nativeDateInput(dialog, 'session-date').value).toBe('2099-12-05');
    expect((dialog.querySelector('#session-start') as HTMLInputElement).value).toBe('08:30');
    expect((dialog.querySelector('#session-end') as HTMLInputElement).value).toBe('12:30');
    expect((dialog.querySelector('#session-facility') as HTMLSelectElement).value).toBe('5');
    expect((dialog.querySelector('#session-custom-location') as HTMLInputElement).value).toBe('Salón 2');
    expect((dialog.querySelector('#session-capacity') as HTMLInputElement).value).toBe('30');
    expect(dialog.textContent).toContain('Daniel Vargas');

    // Cupo menor a inscritos (5) rechazado en cliente
    const capacityInput = dialog.querySelector('#session-capacity') as HTMLInputElement;
    capacityInput.value = '4';
    capacityInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const submit = [...dialog.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Guardar cambios'),
    )!;
    submit.click();
    fixture.detectChanges();
    expect(dialog.querySelector('[role="alert"]')?.textContent).toContain('5');
    expect(fixture.componentInstance.lastSaved()).toBeNull();

    // Cupo válido (8 >= 5) emite draft con id de bloque
    capacityInput.value = '8';
    capacityInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    submit.click();
    fixture.detectChanges();

    const saved = fixture.componentInstance.lastSaved();
    expect(saved).not.toBeNull();
    expect(saved?.capacity).toBe(8);
    expect(saved?.schedules[0]?.id).toBe(100);
  });

  it('bloquea edición con aviso claro cuando la programación ya finalizó o está cerrada', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.componentInstance.session.set({
      id: 43,
      trainingModuleId: 1,
      moduleName: 'Módulo de Liderazgo',
      capacity: 20,
      enrolledCount: 2,
      status: 'FINISHED',
      isRegistrationOpen: false,
      startsAt: '2026-11-01T08:30:00-04:00',
      endsAt: '2026-11-01T12:30:00-04:00',
      isEditable: false,
      schedules: [
        {
          id: 101,
          partNumber: 1,
          partTitle: null,
          sessionDate: '2026-11-01',
          startTime: '08:30:00',
          endTime: '12:30:00',
          facilityId: 5,
          facilityName: 'Casa Distrital',
          customLocation: null,
          modality: 'IN_PERSON',
          status: 'SCHEDULED',
          cancelledAt: null,
          cancelledBy: null,
          cancellationReason: null,
          instructor: null,
        },
      ],
    });
    fixture.detectChanges();

    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLElement;
    expect(dialog.textContent).toContain('inmutab');
    const submit = [...dialog.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Guardar cambios'),
    ) as HTMLButtonElement | undefined;
    expect(submit?.disabled).toBe(true);
    const cancelBtn = [...dialog.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Cancelar programación'),
    );
    expect(cancelBtn).toBeUndefined();
  });

  it('permite solicitar cancelación desde el modal cuando está en edición y vigente', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    const editableSession: AdminModuleSessionApiDto = {
      id: 44,
      trainingModuleId: 1,
      moduleName: 'Módulo de Liderazgo',
      capacity: 20,
      enrolledCount: 1,
      status: 'SCHEDULED',
      isRegistrationOpen: true,
      startsAt: '2099-12-05T08:30:00-04:00',
      endsAt: '2099-12-05T12:30:00-04:00',
      isEditable: true,
      schedules: [
        {
          id: 102,
          partNumber: 1,
          partTitle: null,
          sessionDate: '2099-12-05',
          startTime: '08:30:00',
          endTime: '12:30:00',
          facilityId: 5,
          facilityName: 'Casa Distrital',
          customLocation: null,
          modality: 'IN_PERSON',
          status: 'SCHEDULED',
          cancelledAt: null,
          cancelledBy: null,
          cancellationReason: null,
          instructor: null,
        },
      ],
    };
    fixture.componentInstance.session.set(editableSession);
    fixture.detectChanges();

    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLElement;
    const cancelBtn = [...dialog.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Cancelar programación'),
    ) as HTMLButtonElement | undefined;
    expect(cancelBtn).toBeTruthy();
    cancelBtn!.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.lastCancelRequested()?.id).toBe(44);
  });

  it('conserva y permite editar ubicaciones distintas por bloque en sesiones multibloque', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.componentInstance.session.set({
      id: 45,
      trainingModuleId: 1,
      moduleName: 'Módulo de Liderazgo',
      capacity: 20,
      enrolledCount: 1,
      status: 'SCHEDULED',
      isRegistrationOpen: true,
      startsAt: '2099-12-05T08:30:00-04:00',
      endsAt: '2099-12-06T18:00:00-04:00',
      isEditable: true,
      schedules: [
        {
          id: 201,
          partNumber: 1,
          partTitle: null,
          sessionDate: '2099-12-05',
          startTime: '08:30:00',
          endTime: '12:30:00',
          facilityId: 5,
          facilityName: 'Casa Distrital',
          customLocation: 'Salón 1',
          modality: 'IN_PERSON',
          status: 'SCHEDULED',
          cancelledAt: null,
          cancelledBy: null,
          cancellationReason: null,
          instructor: {
            type: 'INTERNAL',
            fullName: 'Daniel Vargas',
            phone: null,
            institution: null,
            personId: 7,
            userId: 7,
            partNumber: 1,
          },
        },
        {
          id: 202,
          partNumber: 2,
          partTitle: null,
          sessionDate: '2099-12-06',
          startTime: '14:00:00',
          endTime: '18:00:00',
          facilityId: 6,
          facilityName: 'Campo Escuela',
          customLocation: 'Patio Norte',
          modality: 'IN_PERSON',
          status: 'SCHEDULED',
          cancelledAt: null,
          cancelledBy: null,
          cancellationReason: null,
          instructor: {
            type: 'EXTERNAL',
            fullName: 'Dra. Elena Morales',
            phone: '70712345',
            institution: 'ASB',
            personId: null,
            userId: null,
            partNumber: 2,
          },
        },
      ],
    });
    fixture.detectChanges();

    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLElement;
    expect((dialog.querySelector('#session-facility') as HTMLSelectElement).value).toBe('5');
    expect((dialog.querySelector('#session-custom-location') as HTMLInputElement).value).toBe('Salón 1');
    expect((dialog.querySelector('#extra-block-0-facility') as HTMLSelectElement).value).toBe('6');
    expect((dialog.querySelector('#extra-block-0-custom-location') as HTMLInputElement).value).toBe(
      'Patio Norte',
    );

    const primaryLoc = dialog.querySelector('#session-custom-location') as HTMLInputElement;
    primaryLoc.value = 'Salón Principal';
    primaryLoc.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const submit = [...dialog.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Guardar cambios'),
    )!;
    submit.click();
    fixture.detectChanges();

    const saved = fixture.componentInstance.lastSaved();
    expect(saved?.schedules[0]).toMatchObject({
      id: 201,
      facilityId: 5,
      customLocation: 'Salón Principal',
    });
    expect(saved?.schedules[1]).toMatchObject({
      id: 202,
      facilityId: 6,
      customLocation: 'Patio Norte',
    });
  });

  it('impide un cupo sin límite o mayor que la capacidad del lugar', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.componentInstance.session.set({
      id: 46,
      trainingModuleId: 1,
      moduleName: 'Módulo de Liderazgo',
      capacity: 20,
      enrolledCount: 0,
      status: 'SCHEDULED',
      isRegistrationOpen: true,
      startsAt: '2099-12-05T08:30:00-04:00',
      endsAt: '2099-12-05T12:30:00-04:00',
      isEditable: true,
      schedules: [
        {
          id: 203,
          partNumber: 1,
          partTitle: null,
          sessionDate: '2099-12-05',
          startTime: '08:30:00',
          endTime: '12:30:00',
          facilityId: 5,
          facilityName: 'Casa Distrital',
          customLocation: null,
          modality: 'IN_PERSON',
          status: 'SCHEDULED',
          cancelledAt: null,
          cancelledBy: null,
          cancellationReason: null,
          instructor: {
            type: 'EXTERNAL',
            fullName: 'Dra. Elena',
            phone: '70712345',
            institution: null,
            personId: null,
            userId: null,
            partNumber: 1,
          },
        },
      ],
    });
    fixture.detectChanges();

    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLElement;
    const capacityInput = dialog.querySelector('#session-capacity') as HTMLInputElement;
    capacityInput.value = '30';
    capacityInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const submit = [...dialog.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Guardar cambios'),
    )!;
    submit.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.lastSaved()).toBeNull();
    expect(dialog.querySelector('[role="alert"]')?.textContent).toContain('25');

    capacityInput.value = '';
    capacityInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    submit.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.lastSaved()).toBeNull();
    expect(capacityInput.getAttribute('aria-invalid')).toBe('true');
  });
});

describe('TrainingCatalogSessionModal (alta)', () => {
  function setup() {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const type = (id: string, value: string, event = 'input') => {
      const control = root.querySelector<HTMLInputElement | HTMLSelectElement>(id)!;
      control.value = value;
      control.dispatchEvent(new Event(event));
      fixture.detectChanges();
    };
    const valueOf = (id: string) => root.querySelector<HTMLInputElement>(id)?.value;
    const submit = () => {
      root.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
      fixture.detectChanges();
      return fixture.componentInstance.lastSaved();
    };
    const fillExternal = () => {
      root.querySelectorAll<HTMLButtonElement>('[role="radio"]')[1]!.click();
      fixture.detectChanges();
      type('#session-instructor-external-name', 'Dra. Elena');
      type('#session-instructor-external-phone', '70712345');
    };
    const addBlock = () => {
      root.querySelector<HTMLButtonElement>('[data-testid="add-session-block"] button')!.click();
      fixture.detectChanges();
    };
    return { fixture, root, type, valueOf, submit, fillExternal, addBlock };
  }

  it('publica con inscripciones abiertas y sin límite sin pedir esas decisiones', () => {
    const { root, submit, fillExternal } = setup();
    fillExternal();

    expect(root.querySelector('[data-testid="registration-open"]')).toBeNull();
    expect(submit()).toMatchObject({ isRegistrationOpen: true, capacity: null });
  });

  it('marca cada campo incompleto y retira el error al corregirlo', () => {
    const { root, fixture, submit, type } = setup();
    root.querySelectorAll<HTMLButtonElement>('[role="radio"]')[1]!.click();
    fixture.detectChanges();
    const invalid = () =>
      [...root.querySelectorAll('[aria-invalid="true"]')].map((field) => field.id);

    expect(submit()).toBeNull();
    expect(invalid()).toEqual([
      'session-instructor-external-name',
      'session-instructor-external-phone',
    ]);
    const field = root.querySelector('#session-instructor-external-name')!;
    expect(root.querySelector(`#${field.getAttribute('aria-describedby')}`)).not.toBeNull();

    type('#session-instructor-external-name', 'Dra. Elena');
    expect(invalid()).toEqual(['session-instructor-external-phone']);
  });

  it('descarta el lugar y su cupo al pasar la sesión a virtual', () => {
    const { root, type, valueOf, submit, fillExternal } = setup();
    fillExternal();
    type('#session-facility', '5', 'change');
    expect(valueOf('#session-capacity')).toBe('25');

    type('#session-modality', 'VIRTUAL', 'change');
    expect(root.querySelector('#session-facility')).toBeNull();
    const saved = submit();
    expect(saved?.capacity).toBeNull();
    expect(saved?.schedules[0]).toMatchObject({ modality: 'VIRTUAL', facilityId: null });
  });

  it('limita el cupo al lugar más pequeño y no ofrece los desactivados', () => {
    const { root, type, valueOf, submit, fillExternal, addBlock } = setup();
    fillExternal();
    const offered = [...root.querySelectorAll<HTMLOptionElement>('#session-facility option')];
    expect(offered.map((option) => option.value)).not.toContain('8');

    type('#session-facility', '5', 'change');
    addBlock();
    type('#extra-block-0-facility', '7', 'change');
    expect(valueOf('#session-capacity')).toBe('10');

    type('#session-capacity', '11');
    expect(submit()).toBeNull();
    type('#session-capacity', '6');
    expect(submit()?.capacity).toBe(6);
  });

  it('pide los detalles solo cuando hay un lugar elegido', () => {
    const { root, type } = setup();
    expect(root.querySelector('#session-custom-location')).toBeNull();

    type('#session-facility', '5', 'change');
    expect(root.querySelector('#session-custom-location')).not.toBeNull();
  });

  it('registra un lugar sin salir del formulario y lo deja elegido con su capacidad', () => {
    const { root, fixture, type, valueOf, submit, fillExternal } = setup();
    fillExternal();
    root.querySelector<HTMLButtonElement>('[data-testid="add-facility"] button')!.click();
    fixture.detectChanges();
    type('#facility-name', 'Parque Tunari');
    type('#facility-capacity', '15');
    root.querySelector<HTMLButtonElement>('[data-testid="facility-save"] button')!.click();

    const req = TestBed.inject(HttpTestingController).expectOne('/api/v1/admin/facilities');
    expect(req.request.body).toEqual({ name: 'Parque Tunari', capacity: 15 });
    req.flush({ id: 9, name: 'Parque Tunari', capacity: 15, isActive: true, isUsed: false });
    fixture.detectChanges();

    expect(valueOf('#session-facility')).toBe('9');
    expect(valueOf('#session-capacity')).toBe('15');
    expect(submit()?.schedules[0]?.facilityId).toBe(9);
  });

  it('añade otra sesión con el lugar y el disertante de la anterior, y permite quitarla', () => {
    const { root, fixture, type, submit, fillExternal, addBlock } = setup();
    fillExternal();
    type('#session-facility', '6', 'change');
    addBlock();

    const saved = submit();
    expect(saved?.schedules).toHaveLength(2);
    expect(saved?.schedules[1]).toMatchObject({
      facilityId: 6,
      instructor: { type: 'EXTERNAL', externalName: 'Dra. Elena' },
    });

    root.querySelector<HTMLButtonElement>('[data-testid="remove-session-block"] button')!.click();
    fixture.detectChanges();
    expect(submit()?.schedules).toHaveLength(1);
  });
});

describe('TrainingCatalogSessionModal (inscripciones)', () => {
  it('permite cerrar las inscripciones de una programación existente', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.componentInstance.session.set({
      id: 50,
      trainingModuleId: 1,
      moduleName: 'Módulo de Liderazgo',
      capacity: null,
      enrolledCount: 0,
      status: 'SCHEDULED',
      isRegistrationOpen: true,
      startsAt: '2099-12-05T08:30:00-04:00',
      endsAt: '2099-12-05T12:30:00-04:00',
      isEditable: true,
      schedules: [
        {
          id: 300,
          partNumber: 1,
          partTitle: null,
          sessionDate: '2099-12-05',
          startTime: '08:30:00',
          endTime: '12:30:00',
          facilityId: null,
          facilityName: null,
          customLocation: null,
          modality: 'IN_PERSON',
          status: 'SCHEDULED',
          cancelledAt: null,
          cancelledBy: null,
          cancellationReason: null,
          instructor: {
            type: 'INTERNAL',
            fullName: 'Daniel Vargas',
            phone: null,
            institution: null,
            personId: 7,
            userId: 7,
            partNumber: 1,
          },
        },
      ],
    });
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLInputElement>('[data-testid="registration-open"] input')!.click();
    fixture.detectChanges();
    root.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));

    expect(fixture.componentInstance.lastSaved()?.isRegistrationOpen).toBe(false);
  });

  it('conserva un lugar desactivado y un cupo que ya superaba su capacidad hasta que se cambien', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.componentInstance.session.set({
      id: 50,
      trainingModuleId: 1,
      moduleName: 'Módulo de Liderazgo',
      capacity: 30,
      enrolledCount: 0,
      status: 'SCHEDULED',
      isRegistrationOpen: true,
      startsAt: '2099-12-05T08:30:00-04:00',
      endsAt: '2099-12-05T12:30:00-04:00',
      isEditable: true,
      schedules: [
        {
          id: 300,
          partNumber: 1,
          partTitle: null,
          sessionDate: '2099-12-05',
          startTime: '08:30:00',
          endTime: '12:30:00',
          facilityId: 8,
          facilityName: 'Local Antiguo',
          customLocation: null,
          modality: 'IN_PERSON',
          status: 'SCHEDULED',
          cancelledAt: null,
          cancelledBy: null,
          cancellationReason: null,
          instructor: {
            type: 'INTERNAL',
            fullName: 'Daniel Vargas',
            phone: null,
            institution: null,
            personId: 7,
            userId: 7,
            partNumber: 1,
          },
        },
      ],
    });
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const submit = () => {
      root.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
      fixture.detectChanges();
    };
    expect(root.querySelector<HTMLSelectElement>('#session-facility')!.value).toBe('8');
    submit();
    expect(fixture.componentInstance.lastSaved()?.capacity).toBe(30);

    fixture.componentInstance.lastSaved.set(null);
    const capacity = root.querySelector<HTMLInputElement>('#session-capacity')!;
    capacity.value = '20';
    capacity.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    submit();
    expect(fixture.componentInstance.lastSaved()).toBeNull();
  });
});

describe('TrainingCatalogSessionModal (ventana)', () => {
  function setup() {
    const fixture = TestBed.createComponent(TestHostComponent);
    const root = fixture.nativeElement as HTMLElement;
    // Fuera del documento, un botón no envía su formulario.
    document.body.append(root);
    fixture.detectChanges();
    const host = fixture.componentInstance;
    const dialog = root.querySelector('dialog')!;
    const run = (action: () => void) => {
      action();
      fixture.detectChanges();
    };
    const field = (id: string) => root.querySelector<HTMLInputElement>(id)!;
    const button = (id: string) =>
      root.querySelector<HTMLButtonElement>(`[data-testid="${id}"] button`)!;
    const type = (id: string, value: string) =>
      run(() => {
        field(id).value = value;
        field(id).dispatchEvent(new Event('input'));
      });
    const fill = () => {
      run(() => root.querySelectorAll<HTMLButtonElement>('[role="radio"]')[1]!.click());
      type('#session-instructor-external-name', 'Dra. Elena');
      type('#session-instructor-external-phone', '70712345');
    };
    return { host, root, dialog, run, field, button, type, fill };
  }

  it.each([
    ['el botón', ({ button }: ReturnType<typeof setup>) => button('session-form-save').click()],
    [
      'Enter',
      ({ field }: ReturnType<typeof setup>) =>
        pressEnter(field('#session-instructor-external-name')),
    ],
  ])('%s publica una sola vez y queda bloqueado mientras guarda', (_, send) => {
    const view = setup();
    view.fill();
    view.run(() => send(view));
    expect(view.host.savedCount).toBe(1);

    view.run(() => view.host.submitting.set(true));
    view.run(() => send(view));
    expect(view.host.savedCount).toBe(1);
  });

  it('un rechazo conserva la ventana abierta y lo escrito, y permite reintentar', () => {
    const { host, dialog, run, field, button, fill } = setup();
    fill();
    run(() => button('session-form-save').click());
    run(() => host.saveError.set('El lugar está ocupado.'));

    expect(dialog.open).toBe(true);
    expect(dialog.querySelector('[role="alert"]')!.textContent).toContain(host.saveError());
    expect(field('#session-instructor-external-name').value).toBe('Dra. Elena');
    run(() => button('session-form-save').click());
    expect(host.savedCount).toBe(2);
  });

  it('Cerrar y Escape descartan sin publicar, y al reabrir el formulario está limpio', () => {
    const { host, dialog, run, field, button, type } = setup();
    type('#session-capacity', '12');
    run(() => button('session-form-close').click());
    expect([host.closedCount, dialog.open]).toEqual([1, false]);

    run(() => host.open.set(true));
    expect(field('#session-capacity').value).toBe('');
    run(() => pressEscape(dialog));
    expect([host.closedCount, dialog.open]).toEqual([2, false]);
    expect(host.savedCount).toBe(0);
  });

  it('la X descarta sin publicar', () => {
    const { host, dialog, run } = setup();
    run(() => dialog.querySelector<HTMLElement>('[data-testid="dialog-close"]')!.click());
    expect([host.closedCount, host.savedCount]).toEqual([1, 0]);
  });

  it('no se puede cerrar mientras guarda', () => {
    const { host, dialog, run, button } = setup();
    run(() => host.submitting.set(true));
    run(() => button('session-form-close').click());
    run(() => pressEscape(dialog));
    expect(dialog.querySelector('[data-testid="dialog-close"]')).toBeNull();
    expect([host.closedCount, dialog.open]).toEqual([0, true]);
  });
});
