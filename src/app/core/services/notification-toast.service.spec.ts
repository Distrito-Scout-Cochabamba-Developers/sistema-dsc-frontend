import { TestBed } from '@angular/core/testing';

import {
  NOTIFICATION_TOAST_DURATION_MS,
  NotificationToastService,
} from './notification-toast.service';

describe('NotificationToastService', () => {
  function setup(defaultDurationMs?: number): NotificationToastService {
    TestBed.configureTestingModule({
      providers:
        defaultDurationMs === undefined
          ? []
          : [{ provide: NOTIFICATION_TOAST_DURATION_MS, useValue: defaultDurationMs }],
    });
    return TestBed.inject(NotificationToastService);
  }

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('apila los toasts de éxito, error e información en orden de llegada', () => {
    const service = setup();

    service.success('Lista guardada');
    service.error('No se pudo guardar');
    service.info('Sesión sincronizada');

    expect(service.toasts().map((toast) => [toast.kind, toast.message])).toEqual([
      ['success', 'Lista guardada'],
      ['error', 'No se pudo guardar'],
      ['info', 'Sesión sincronizada'],
    ]);
    expect(new Set(service.toasts().map((toast) => toast.id)).size).toBe(3);
  });

  it('cierra cada toast solo al cumplirse la duración por defecto configurada', () => {
    const service = setup(3000);

    service.success('Primero');
    vi.advanceTimersByTime(1000);
    service.info('Segundo');

    vi.advanceTimersByTime(1999);
    expect(service.toasts().map((toast) => toast.message)).toEqual(['Primero', 'Segundo']);

    vi.advanceTimersByTime(1);
    expect(service.toasts().map((toast) => toast.message)).toEqual(['Segundo']);

    vi.advanceTimersByTime(1000);
    expect(service.toasts()).toEqual([]);
  });

  it('respeta la duración indicada para un toast concreto', () => {
    const service = setup(3000);

    service.error('Persistente', { durationMs: 10_000 });
    vi.advanceTimersByTime(9999);
    expect(service.toasts()).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect(service.toasts()).toEqual([]);
  });

  it('con duración null el toast queda hasta que se cierra a mano', () => {
    const service = setup(3000);

    const id = service.info('Sin cierre automático', { durationMs: null });
    vi.advanceTimersByTime(60_000);
    expect(service.toasts()).toHaveLength(1);

    service.dismiss(id);
    expect(service.toasts()).toEqual([]);
  });

  it('cerrar a mano quita solo ese toast y cancela su cierre automático', () => {
    const service = setup(3000);

    const first = service.success('Primero');
    service.success('Segundo');

    service.dismiss(first);
    expect(service.toasts().map((toast) => toast.message)).toEqual(['Segundo']);

    vi.advanceTimersByTime(3000);
    expect(service.toasts()).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('ignora cerrar un toast que ya no existe', () => {
    const service = setup();

    const id = service.info('Aviso');
    service.dismiss(id);
    service.dismiss(id);

    expect(service.toasts()).toEqual([]);
  });

  it('en pausa no cierra ningún toast y al reanudar les deja el tiempo que les quedaba', () => {
    const service = setup(3000);
    service.success('Primero');
    vi.advanceTimersByTime(2000);

    service.pause();
    service.info('Llegó en pausa');
    vi.advanceTimersByTime(60_000);
    expect(service.toasts()).toHaveLength(2);

    service.resume();
    vi.advanceTimersByTime(999);
    expect(service.toasts()).toHaveLength(2);
    vi.advanceTimersByTime(1);
    expect(service.toasts().map((toast) => toast.message)).toEqual(['Llegó en pausa']);
    vi.advanceTimersByTime(2000);
    expect(service.toasts()).toEqual([]);
  });

  it('un toast cerrado en pausa no vuelve, y uno sin duración sigue abierto al reanudar', () => {
    const service = setup(3000);
    const closed = service.success('Cerrado');
    service.error('Fijo', { durationMs: null });

    service.pause();
    service.dismiss(closed);
    service.resume();
    vi.advanceTimersByTime(60_000);

    expect(service.toasts().map((toast) => toast.message)).toEqual(['Fijo']);
  });
});
