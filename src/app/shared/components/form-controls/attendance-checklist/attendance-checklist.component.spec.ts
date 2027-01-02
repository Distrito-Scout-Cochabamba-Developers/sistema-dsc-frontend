import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  AttendanceChecklistAttendee,
  AttendanceChecklistAttendeeType,
  AttendanceChecklistComponent,
} from './attendance-checklist.component';

const ATTENDEES: AttendanceChecklistAttendee[] = [
  { id: 41, fullName: 'Ana Quispe Mamani', ci: '6543210 CB', type: 'LEADER', present: true },
  { id: 42, fullName: 'Luis Choque', ci: '7788990', type: 'ROVER_WITHOUT_ACCOUNT', present: false },
  { id: 43, fullName: 'Carla Rojas', ci: '1122334 LP', type: 'LEADER', present: false },
];

const TYPE_LABELS: Record<AttendanceChecklistAttendeeType, string> = {
  LEADER: 'Etiqueta A',
  ROVER: 'Etiqueta B',
  ROVER_WITHOUT_ACCOUNT: 'Etiqueta C',
  UNKNOWN: 'Etiqueta D',
};

describe('AttendanceChecklistComponent', () => {
  let fixture: ComponentFixture<AttendanceChecklistComponent>;
  let emitted: AttendanceChecklistAttendee[][];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AttendanceChecklistComponent],
    }).compileComponents();
  });

  function setup(options?: { attendees?: AttendanceChecklistAttendee[]; readonly?: boolean }): HTMLElement {
    fixture = TestBed.createComponent(AttendanceChecklistComponent);
    fixture.componentRef.setInput('attendees', options?.attendees ?? ATTENDEES);
    fixture.componentRef.setInput('typeLabels', TYPE_LABELS);
    if (options?.readonly !== undefined) {
      fixture.componentRef.setInput('readonly', options.readonly);
    }
    emitted = [];
    fixture.componentInstance.attendanceChange.subscribe((state) => emitted.push(state));
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function rows(root: HTMLElement): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>('[data-testid="attendance-checklist-item"]'));
  }

  function rowOf(root: HTMLElement, id: number): HTMLElement {
    return root.querySelector<HTMLElement>(`[data-testid="attendance-checklist-item"][data-attendee-id="${id}"]`)!;
  }

  function checkboxOf(root: HTMLElement, id: number): HTMLInputElement {
    return rowOf(root, id).querySelector<HTMLInputElement>('input[type="checkbox"]')!;
  }

  function toggleAll(root: HTMLElement): HTMLButtonElement {
    return root.querySelector<HTMLButtonElement>('[data-testid="attendance-checklist-toggle-all"] button')!;
  }

  function counts(root: HTMLElement): { present: string; total: string } {
    return {
      present: root.querySelector('[data-testid="attendance-checklist-present-count"]')!.textContent!.trim(),
      total: root.querySelector('[data-testid="attendance-checklist-total-count"]')!.textContent!.trim(),
    };
  }

  it('muestra una fila por inscrito con su nombre, Carnet de Identidad, tipo y asistencia', () => {
    const root = setup();

    expect(rows(root).length).toBe(3);
    const rover = rowOf(root, 42);
    expect(rover.querySelector('[data-testid="attendance-checklist-name"]')!.textContent).toContain('Luis Choque');
    expect(rover.querySelector('[data-testid="attendance-checklist-ci"]')!.textContent).toContain('7788990');
    expect(rover.querySelector('[data-testid="attendance-checklist-type"]')!.getAttribute('data-attendee-type')).toBe(
      'ROVER_WITHOUT_ACCOUNT',
    );
    expect(rowOf(root, 41).querySelector('[data-testid="attendance-checklist-type"]')!.getAttribute('data-attendee-type')).toBe(
      'LEADER',
    );
    expect(checkboxOf(root, 41).checked).toBe(true);
    expect(checkboxOf(root, 42).checked).toBe(false);
  });

  it('asocia cada casilla al nombre del inscrito como nombre accesible', () => {
    const root = setup();

    const checkbox = checkboxOf(root, 41);
    const label = checkbox.closest('label') ?? root.querySelector(`label[for="${checkbox.id}"]`);
    expect(label?.textContent).toContain('Ana Quispe Mamani');
  });

  it('muestra el contador de presentes sobre el total', () => {
    const root = setup();

    expect(counts(root)).toEqual({ present: '1', total: '3' });
  });

  it('al marcar un inscrito emite el estado completo y actualiza el contador', () => {
    const root = setup();

    checkboxOf(root, 42).click();
    fixture.detectChanges();

    expect(emitted).toEqual([
      [
        { ...ATTENDEES[0], present: true },
        { ...ATTENDEES[1], present: true },
        { ...ATTENDEES[2], present: false },
      ],
    ]);
    expect(counts(root)).toEqual({ present: '2', total: '3' });
  });

  it('al desmarcar un inscrito presente lo emite como ausente', () => {
    const root = setup();

    checkboxOf(root, 41).click();
    fixture.detectChanges();

    expect(emitted.at(-1)!.find((a) => a.id === 41)!.present).toBe(false);
    expect(counts(root).present).toBe('0');
  });

  it('marcar todos deja a todos presentes y emite el estado completo', () => {
    const root = setup();

    toggleAll(root).click();
    fixture.detectChanges();

    expect(emitted.at(-1)!.map((a) => a.present)).toEqual([true, true, true]);
    expect(rows(root).every((row) => row.querySelector<HTMLInputElement>('input[type="checkbox"]')!.checked)).toBe(true);
    expect(counts(root)).toEqual({ present: '3', total: '3' });
    expect(toggleAll(root).getAttribute('aria-pressed')).toBe('true');
  });

  it('con todos presentes, el mismo botón los desmarca a todos', () => {
    const root = setup({ attendees: ATTENDEES.map((a) => ({ ...a, present: true })) });
    expect(toggleAll(root).getAttribute('aria-pressed')).toBe('true');

    toggleAll(root).click();
    fixture.detectChanges();

    expect(emitted.at(-1)!.map((a) => a.present)).toEqual([false, false, false]);
    expect(toggleAll(root).getAttribute('aria-pressed')).toBe('false');
  });

  it('no altera el arreglo recibido por input', () => {
    const attendees = ATTENDEES.map((a) => ({ ...a }));
    const root = setup({ attendees });

    toggleAll(root).click();
    fixture.detectChanges();

    expect(attendees.map((a) => a.present)).toEqual([true, false, false]);
  });

  it('se reinicia cuando el padre entrega una nueva lista', () => {
    const root = setup();
    toggleAll(root).click();
    fixture.detectChanges();

    fixture.componentRef.setInput('attendees', [ATTENDEES[1]]);
    fixture.detectChanges();

    expect(rows(root).length).toBe(1);
    expect(checkboxOf(root, 42).checked).toBe(false);
    expect(counts(root)).toEqual({ present: '0', total: '1' });
  });

  describe('modo solo lectura', () => {
    it('muestra la asistencia sin casillas ni botón de marcar todos', () => {
      const root = setup({ readonly: true });

      expect(rows(root).length).toBe(3);
      expect(root.querySelectorAll('input[type="checkbox"]').length).toBe(0);
      expect(toggleAll(root)).toBeNull();
      const statuses = rows(root).map((row) =>
        row.querySelector('[data-testid="attendance-checklist-status"]')!.getAttribute('data-present'),
      );
      expect(statuses).toEqual(['true', 'false', 'false']);
      expect(counts(root)).toEqual({ present: '1', total: '3' });
    });

    it('al pasar de solo lectura a edición permite marcar y emite', () => {
      const root = setup({ readonly: true });

      fixture.componentRef.setInput('readonly', false);
      fixture.detectChanges();
      checkboxOf(root, 43).click();
      fixture.detectChanges();

      expect(emitted.at(-1)!.find((a) => a.id === 43)!.present).toBe(true);
    });
  });

  it('bloqueada conserva las casillas a la vista sin aceptar cambios, y al desbloquearla vuelve a aceptarlos', () => {
    const root = setup();
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    expect(rows(root).every((row) => row.querySelector<HTMLInputElement>('input[type="checkbox"]')!.disabled)).toBe(true);
    expect(toggleAll(root).disabled).toBe(true);
    checkboxOf(root, 42).click();
    toggleAll(root).click();
    fixture.detectChanges();
    expect(emitted).toEqual([]);
    expect(counts(root)).toEqual({ present: '1', total: '3' });
    expect(checkboxOf(root, 41).checked).toBe(true);

    fixture.componentRef.setInput('disabled', false);
    fixture.detectChanges();
    checkboxOf(root, 42).click();
    fixture.detectChanges();
    expect(counts(root)).toEqual({ present: '2', total: '3' });
  });

  it('muestra en cada tipo la etiqueta que entrega la pantalla', () => {
    const types = ['LEADER', 'ROVER', 'ROVER_WITHOUT_ACCOUNT', 'UNKNOWN'] as const;
    const root = setup({
      attendees: types.map((type, id) => ({ id, fullName: 'Persona', ci: '1234567', type, present: false })),
    });

    const labels = [...root.querySelectorAll('[data-testid="attendance-checklist-type"]')];
    expect(labels.map((label) => label.getAttribute('data-attendee-type'))).toEqual([...types]);
    expect(labels.map((label) => label.textContent?.trim())).toEqual(types.map((type) => TYPE_LABELS[type]));
  });

  it('sin inscritos muestra el aviso de lista vacía y no ofrece marcar todos', () => {
    const root = setup({ attendees: [] });

    expect(rows(root).length).toBe(0);
    expect(root.querySelectorAll('[data-testid="empty-state"]')).toHaveLength(1);
    expect(root.querySelector('[data-testid="attendance-checklist-counter"]')).toBeNull();
    expect(toggleAll(root)).toBeNull();
  });

  it('cada fila mide al menos 44px de alto', () => {
    const root = setup();

    expect(rowOf(root, 41).querySelector('label')!.classList).toContain('min-h-11');
  });
});
