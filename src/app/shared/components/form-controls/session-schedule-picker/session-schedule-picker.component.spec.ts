import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  SessionSchedulePickerComponent,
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
    errorMessage?: string;
  }): HTMLElement {
    fixture = TestBed.createComponent(SessionSchedulePickerComponent);
    fixture.componentRef.setInput('idPrefix', 'session');
    if (options?.value) {
      fixture.componentRef.setInput('value', options.value);
    }
    if (options?.minDate !== undefined) {
      fixture.componentRef.setInput('minDate', options.minDate);
    }
    if (options?.errorMessage !== undefined) {
      fixture.componentRef.setInput('errorMessage', options.errorMessage);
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
    expect(root.querySelectorAll('svg').length).toBe(1);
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

  it('muestra el mensaje de error cuando se provee errorMessage', () => {
    const root = setup({ errorMessage: 'Horario inválido' });
    const alert = root.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('Horario inválido');
  });
});
