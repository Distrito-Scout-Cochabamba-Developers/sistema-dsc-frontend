import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { BadgeFlightService } from '../../services/badge-flight.service';
import { RANDOM_SOURCE } from '../../services/random-specialty';
import type { Specialty } from '../../specialty.models';
import { SurpriseMe } from './surprise-me';

interface ControlledAnimation {
  readonly finished: Promise<void>;
  readonly cancelSpy: ReturnType<typeof vi.fn>;
  cancel(): void;
  resolve(): void;
  reject(reason?: unknown): void;
}

function createControlledAnimation(): ControlledAnimation {
  let resolveFinished!: () => void;
  let rejectFinished!: (reason?: unknown) => void;
  let settled = false;
  const finished = new Promise<void>((resolve, reject) => {
    resolveFinished = resolve;
    rejectFinished = reject;
  });
  // Evita rechazos sin capturar si el test comprueba el rechazo tras el ciclo de microtasks.
  finished.catch(() => undefined);

  const cancelSpy = vi.fn(() => {
    if (settled) return;
    settled = true;
    rejectFinished(new DOMException('The user aborted a request.', 'AbortError'));
  });

  return {
    finished,
    cancel: cancelSpy,
    cancelSpy,
    resolve() {
      if (settled) return;
      settled = true;
      resolveFinished();
    },
    reject(reason: unknown = new DOMException('Animation failed', 'NotSupportedError')) {
      if (settled) return;
      settled = true;
      rejectFinished(reason);
    },
  };
}

const makeSpecialty = (slug: string, name: string): Specialty => ({
  id: `cubs-${slug}`,
  slug,
  name,
  branch: 'CUBS',
  category: 'nature',
  badge: `${slug}.svg`,
  description: `Descripción de ${name}.`,
  keywords: [slug],
  requirements: [{ id: 'req', text: 'Requisito.' }],
});

const SPECIALTIES: readonly Specialty[] = [
  makeSpecialty('cabuyeria', 'Cabuyería'),
  makeSpecialty('fotografo', 'Fotógrafo'),
  makeSpecialty('campismo', 'Campismo'),
];

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

describe('SurpriseMe', () => {
  const originalAnimate = Element.prototype.animate;
  const originalMatchMedia = globalThis.matchMedia;

  let animations: ControlledAnimation[];
  let animateSpy: ReturnType<typeof vi.fn>;
  let reducedMotion: boolean;
  let randomValues: number[];

  function setMatchMedia(reduced: boolean): void {
    reducedMotion = reduced;
    Object.defineProperty(globalThis, 'matchMedia', {
      configurable: true,
      value: vi.fn((query: string) => ({
        matches: query.includes('prefers-reduced-motion: reduce') ? reducedMotion : false,
        media: query,
      })),
    });
  }

  function setup(specialties: readonly Specialty[] = SPECIALTIES, picks: readonly number[] = [0.5]) {
    randomValues = [...picks];
    let index = 0;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: RANDOM_SOURCE,
          useValue: () => {
            const value = randomValues[index] ?? 0;
            index += 1;
            return value;
          },
        },
      ],
    });
    const router = TestBed.inject(Router);
    const navigateByUrl = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const depart = vi.spyOn(TestBed.inject(BadgeFlightService), 'depart');

    const fixture = TestBed.createComponent(SurpriseMe);
    fixture.componentRef.setInput('specialties', specialties);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const trigger = () => root.querySelector<HTMLButtonElement>('[data-testid="surprise-me"] button')!;
    const skip = () => root.querySelector<HTMLButtonElement>('[data-testid="surprise-skip"] button');
    const result = () => root.querySelector<HTMLElement>('[data-testid="surprise-result"]');
    const drawEl = () => root.querySelector<HTMLElement>('[data-testid="surprise-draw"]');
    const closeBtn = () =>
      root.querySelector<HTMLButtonElement>('dialog button[aria-label="Cancelar"]');

    return {
      fixture,
      root,
      navigateByUrl,
      depart,
      trigger,
      skip,
      result,
      drawEl,
      closeBtn,
      async openDraw() {
        trigger().click();
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
      },
    };
  }

  beforeEach(() => {
    animations = [];
    setMatchMedia(false);
    animateSpy = vi.fn(() => {
      const animation = createControlledAnimation();
      animations.push(animation);
      return animation as unknown as Animation;
    });
    Object.defineProperty(Element.prototype, 'animate', {
      configurable: true,
      value: animateSpy,
    });
  });

  afterEach(() => {
    if (originalAnimate) {
      Object.defineProperty(Element.prototype, 'animate', {
        configurable: true,
        value: originalAnimate,
      });
    } else {
      Reflect.deleteProperty(Element.prototype, 'animate');
    }
    if (originalMatchMedia) {
      Object.defineProperty(globalThis, 'matchMedia', {
        configurable: true,
        value: originalMatchMedia,
      });
    } else {
      Reflect.deleteProperty(globalThis, 'matchMedia');
    }
  });

  it('completa desfile y celebración, anuncia la ficha elegida, despega la insignia y navega una sola vez', async () => {
    const view = setup(SPECIALTIES, [0.5]); // elige índice 1: Fotógrafo
    await view.openDraw();

    expect(view.drawEl()).not.toBeNull();
    expect(view.result()?.textContent?.trim()).toBe('¿Cuál te tocará?');
    expect(animations).toHaveLength(1);

    animations[0]!.resolve();
    await flushMicrotasks();
    view.fixture.detectChanges();

    expect(view.result()?.textContent?.trim()).toBe('Fotógrafo');
    expect(animations).toHaveLength(2);
    expect(view.navigateByUrl).not.toHaveBeenCalled();

    animations[1]!.resolve();
    await flushMicrotasks();
    view.fixture.detectChanges();

    expect(view.depart).toHaveBeenCalledOnce();
    expect(view.navigateByUrl).toHaveBeenCalledExactlyOnceWith('/especialidades/lobatos/fotografo');
    expect(view.drawEl()).toBeNull();
  });

  it('«Ver ya» durante el desfile abre de inmediato la misma ficha una única vez sin pasar a celebración', async () => {
    const view = setup(SPECIALTIES, [0.5]); // Fotógrafo
    await view.openDraw();
    expect(animations).toHaveLength(1);

    const skipButton = view.skip()!;
    skipButton.click();
    skipButton.click();
    view.fixture.detectChanges();
    await flushMicrotasks();

    expect(animations[0]!.cancelSpy).toHaveBeenCalledOnce();
    expect(animations).toHaveLength(1);
    expect(view.drawEl()).toBeNull();
    expect(view.navigateByUrl).toHaveBeenCalledExactlyOnceWith('/especialidades/lobatos/fotografo');

    // Resolver tarde no provoca otra navegación.
    animations[0]!.resolve();
    await flushMicrotasks();
    expect(view.navigateByUrl).toHaveBeenCalledOnce();
  });

  it('«Ver ya» durante la celebración abre de inmediato la misma ficha una única vez', async () => {
    const view = setup(SPECIALTIES, [0.8]); // Campismo
    await view.openDraw();

    animations[0]!.resolve();
    await flushMicrotasks();
    view.fixture.detectChanges();
    expect(animations).toHaveLength(2);
    expect(view.result()?.textContent?.trim()).toBe('Campismo');

    view.skip()!.click();
    view.fixture.detectChanges();
    await flushMicrotasks();

    expect(animations[1]!.cancelSpy).toHaveBeenCalledOnce();
    expect(view.drawEl()).toBeNull();
    expect(view.navigateByUrl).toHaveBeenCalledExactlyOnceWith('/especialidades/lobatos/campismo');

    animations[1]!.resolve();
    await flushMicrotasks();
    expect(view.navigateByUrl).toHaveBeenCalledOnce();
  });

  it('cancelar durante el desfile impide cualquier navegación posterior', async () => {
    const view = setup(SPECIALTIES, [0.5]);
    await view.openDraw();

    view.closeBtn()!.click();
    view.fixture.detectChanges();
    await flushMicrotasks();

    expect(animations[0]!.cancelSpy).toHaveBeenCalledOnce();
    expect(view.drawEl()).toBeNull();
    expect(view.navigateByUrl).not.toHaveBeenCalled();
    expect(view.depart).not.toHaveBeenCalled();
  });

  it('cancelar durante la celebración impide cualquier navegación posterior incluso si la fase ya terminaba', async () => {
    const view = setup(SPECIALTIES, [0.5]);
    await view.openDraw();

    animations[0]!.resolve();
    await flushMicrotasks();
    view.fixture.detectChanges();
    expect(animations).toHaveLength(2);

    // Incluso si la promesa de celebración se resuelve justo antes de procesarse la cancelación.
    animations[1]!.resolve();
    view.closeBtn()!.click();
    view.fixture.detectChanges();
    await flushMicrotasks();

    expect(view.drawEl()).toBeNull();
    expect(view.navigateByUrl).not.toHaveBeenCalled();
    expect(view.depart).not.toHaveBeenCalled();
  });

  it('permite reabrir tras cancelar en celebración sin mezclar ni navegar a la ficha anterior', async () => {
    // 1er sorteo: pickRandom=0.1 -> Cabuyería, luego 2 llamadas en drawStrip(others.length=2) -> 0.1, 0.2.
    // 2do sorteo: pickRandom=0.8 -> Campismo.
    const view = setup(SPECIALTIES, [0.1, 0.1, 0.2, 0.8]);
    await view.openDraw();
    animations[0]!.resolve();
    await flushMicrotasks();
    view.fixture.detectChanges();
    expect(view.result()?.textContent?.trim()).toBe('Cabuyería');

    view.closeBtn()!.click();
    view.fixture.detectChanges();
    await flushMicrotasks();
    expect(view.navigateByUrl).not.toHaveBeenCalled();

    // Reapertura: reinicia el encabezado y abre la nueva elección.
    await view.openDraw();
    expect(view.drawEl()).not.toBeNull();
    expect(view.result()?.textContent?.trim()).toBe('¿Cuál te tocará?');

    view.skip()!.click();
    view.fixture.detectChanges();
    await flushMicrotasks();

    expect(view.navigateByUrl).toHaveBeenCalledExactlyOnceWith('/especialidades/lobatos/campismo');
  });

  it('con movimiento reducido abre directamente la ficha elegida sin abrir el diálogo ni animar', async () => {
    setMatchMedia(true);
    const view = setup(SPECIALTIES, [0.5]);
    await view.openDraw();

    expect(view.drawEl()).toBeNull();
    expect(animateSpy).not.toHaveBeenCalled();
    expect(view.navigateByUrl).toHaveBeenCalledExactlyOnceWith('/especialidades/lobatos/fotografo');
  });

  it('con una sola especialidad abre directamente sin diálogo', async () => {
    const view = setup([SPECIALTIES[0]!], [0]);
    await view.openDraw();

    expect(view.drawEl()).toBeNull();
    expect(animateSpy).not.toHaveBeenCalled();
    expect(view.navigateByUrl).toHaveBeenCalledExactlyOnceWith('/especialidades/lobatos/cabuyeria');
  });

  it('si la animación o la salida de la insignia fallan, cierra el diálogo y abre la ficha elegida', async () => {
    animateSpy.mockImplementationOnce(() => {
      throw new DOMException('Unsupported animation', 'NotSupportedError');
    });
    const viewSyncError = setup(SPECIALTIES, [0.5]);
    await viewSyncError.openDraw();
    await flushMicrotasks();
    viewSyncError.fixture.detectChanges();

    expect(viewSyncError.drawEl()).toBeNull();
    expect(viewSyncError.navigateByUrl).toHaveBeenCalledExactlyOnceWith(
      '/especialidades/lobatos/fotografo',
    );

    TestBed.resetTestingModule();
    animations = [];
    const viewDepartError = setup(SPECIALTIES, [0.8]);
    viewDepartError.depart.mockImplementation(() => {
      throw new Error('DOM unavailable');
    });
    await viewDepartError.openDraw();
    animations[0]!.resolve();
    await flushMicrotasks();
    viewDepartError.fixture.detectChanges();
    animations[1]!.resolve();
    await flushMicrotasks();
    viewDepartError.fixture.detectChanges();

    expect(viewDepartError.drawEl()).toBeNull();
    expect(viewDepartError.navigateByUrl).toHaveBeenCalledExactlyOnceWith(
      '/especialidades/lobatos/campismo',
    );
  });

  it('si la animación rechaza por error en desfile o celebración, permite continuar abriendo la ficha una sola vez', async () => {
    const viewParadeFail = setup(SPECIALTIES, [0.1]); // Cabuyería
    await viewParadeFail.openDraw();
    animations[0]!.reject(new Error('Compositor error'));
    await flushMicrotasks();
    viewParadeFail.fixture.detectChanges();

    expect(viewParadeFail.drawEl()).toBeNull();
    expect(viewParadeFail.navigateByUrl).toHaveBeenCalledExactlyOnceWith(
      '/especialidades/lobatos/cabuyeria',
    );

    TestBed.resetTestingModule();
    animations = [];
    const viewCelebrationFail = setup(SPECIALTIES, [0.8]); // Campismo
    await viewCelebrationFail.openDraw();
    animations[0]!.resolve();
    await flushMicrotasks();
    viewCelebrationFail.fixture.detectChanges();

    animations[1]!.reject(new Error('Celebration error'));
    await flushMicrotasks();
    viewCelebrationFail.fixture.detectChanges();

    expect(viewCelebrationFail.drawEl()).toBeNull();
    expect(viewCelebrationFail.navigateByUrl).toHaveBeenCalledExactlyOnceWith(
      '/especialidades/lobatos/campismo',
    );
  });

  it('al destruirse el componente en medio del sorteo cancela la animación y no navega', async () => {
    const view = setup(SPECIALTIES, [0.5]);
    await view.openDraw();

    view.fixture.destroy();
    await flushMicrotasks();

    expect(animations[0]!.cancelSpy).toHaveBeenCalledOnce();
    expect(view.navigateByUrl).not.toHaveBeenCalled();
  });
});
