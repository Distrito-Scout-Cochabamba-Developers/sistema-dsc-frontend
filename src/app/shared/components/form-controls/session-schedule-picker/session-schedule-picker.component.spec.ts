import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  SessionSchedulePickerComponent,
  type SessionScheduleErrors,
  type SessionScheduleValue,
} from './session-schedule-picker.component';

describe('SessionSchedulePickerComponent', () => {
  let fixture: ComponentFixture<SessionSchedulePickerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SessionSchedulePickerComponent],
    }).compileComponents();
  });

  function setup(options?: {
    value?: SessionScheduleValue;
    minDate?: string;
    errors?: SessionScheduleErrors;
  }): HTMLElement {
    fixture = TestBed.createComponent(SessionSchedulePickerComponent);
    fixture.componentRef.setInput('idPrefix', 'session');
    if (options?.value) {
      fixture.componentRef.setInput('value', options.value);
    }
    if (options?.minDate !== undefined) {
      fixture.componentRef.setInput('minDate', options.minDate);
    }
    if (options?.errors) {
      fixture.componentRef.setInput('errors', options.errors);
    }
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('renderiza el selector de fecha único y los campos de hora inicio/fin con minDate', () => {
    const root = setup({
      value: { sessionDate: '2099-12-05', startTime: '08:30', endTime: '12:30' },
      minDate: '2099-12-01',
    });

    const dateInput = root.querySelector<HTMLInputElement>('#session-date')!;
    const startInput = root.querySelector<HTMLInputElement>('#session-start')!;
    const endInput = root.querySelector<HTMLInputElement>('#session-end')!;

    expect(dateInput.value).toBe('2099-12-05');
    expect(dateInput.min).toBe('2099-12-01');
    expect(startInput.value).toBe('08:30');
    expect(endInput.value).toBe('12:30');
    expect(root.querySelectorAll('app-date-picker svg').length).toBe(1);
  });

  it('actualiza el valor y emite scheduleChange cuando cambian fecha u horas', () => {
    const root = setup({
      value: { sessionDate: '2099-12-05', startTime: '08:30', endTime: '12:30' },
    });
    const emitted: SessionScheduleValue[] = [];
    fixture.componentInstance.scheduleChange.subscribe((val) => emitted.push(val));

    const startInput = root.querySelector<HTMLInputElement>('#session-start')!;
    startInput.value = '09:00';
    startInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const endInput = root.querySelector<HTMLInputElement>('#session-end')!;
    endInput.value = '13:00';
    endInput.dispatchEvent(new Event('input'));

    const dateInput = root.querySelector<HTMLInputElement>('#session-date')!;
    dateInput.value = '2099-12-06';
    dateInput.dispatchEvent(new Event('input'));

    expect(fixture.componentInstance.value()).toEqual({
      sessionDate: '2099-12-06',
      startTime: '09:00',
      endTime: '13:00',
    });
    expect(emitted.at(-1)).toEqual({
      sessionDate: '2099-12-06',
      startTime: '09:00',
      endTime: '13:00',
    });
  });

  it.each([
    ['14:00', '15:30'],
    ['14:07', '15:37'],
    ['23:00', '23:59'],
  ])('con inicio %s propone el fin %s y solo ofrece horas posteriores', (start, end) => {
    const root = setup({
      value: { sessionDate: '2099-12-05', startTime: '08:30', endTime: '12:30' },
    });
    const startInput = root.querySelector<HTMLInputElement>('#session-start')!;
    startInput.value = start;
    startInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const endSelect = root.querySelector<HTMLSelectElement>('#session-end')!;
    expect(endSelect.value).toBe(end);
    const offered = [...endSelect.options].filter((o) => !o.disabled).map((o) => o.value);
    expect(offered.every((option) => option > start)).toBe(true);
  });

  it('conserva un fin guardado fuera de los intervalos ofrecidos', () => {
    const root = setup({
      value: { sessionDate: '2099-12-05', startTime: '08:30', endTime: '12:37' },
    });
    expect(root.querySelector<HTMLSelectElement>('#session-end')!.value).toBe('12:37');
  });

  it('marca solo el campo con error y lo asocia a su mensaje', () => {
    const root = setup({ errors: { start: 'Hora inválida' } });
    const invalid = [...root.querySelectorAll('[aria-invalid="true"]')];
    expect(invalid.map((field) => field.id)).toEqual(['session-start']);
    const message = root.querySelector(`#${invalid[0]!.getAttribute('aria-describedby')}`);
    expect(message?.textContent).toContain('Hora inválida');
  });
});
