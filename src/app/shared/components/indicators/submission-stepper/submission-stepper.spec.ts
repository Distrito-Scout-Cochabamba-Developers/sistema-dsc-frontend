import { TestBed } from '@angular/core/testing';

import { type StepperOrientation } from '@shared/components/indicators/stepper/stepper.component';

import { SubmissionStepper, type SubmissionStepInput } from './submission-stepper';

function setup(
  submissions: readonly SubmissionStepInput[] = [],
  orientation?: StepperOrientation,
) {
  const fixture = TestBed.createComponent(SubmissionStepper);
  fixture.componentRef.setInput('submissions', submissions);
  if (orientation) {
    fixture.componentRef.setInput('orientation', orientation);
  }
  fixture.detectChanges();
  return { fixture, root: fixture.nativeElement as HTMLElement };
}

function steps(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>('[data-testid="submission-step"]'));
}

function listItems(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>('[role="listitem"]'));
}

function badges(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>('[data-testid="status-badge"]'));
}

/** Indica, por paso, si es el actual. */
function currentSteps(root: HTMLElement): boolean[] {
  return listItems(root).map((item) => item.getAttribute('aria-current') === 'step');
}

describe('SubmissionStepper', () => {
  it('renderiza los tres envíos sobre app-stepper como pendientes cuando no hay envíos', () => {
    const { root } = setup([]);

    expect(root.querySelector('app-stepper')).not.toBeNull();
    expect(listItems(root)).toHaveLength(3);
    expect(steps(root).map((el) => el.getAttribute('data-submission-number'))).toEqual([
      '1',
      '2',
      '3',
    ]);
    expect(badges(root).map((el) => el.getAttribute('data-status'))).toEqual([
      'PENDING',
      'PENDING',
      'PENDING',
    ]);
    expect(root.querySelectorAll('[data-testid="submission-step-version"]')).toHaveLength(0);
    expect(listItems(root)[0]!.getAttribute('aria-current')).toBe('step');
  });

  it('muestra el estado con app-status-badge y la versión actual de cada envío', () => {
    const { root } = setup([
      { number: 1, status: 'APPROVED', version: 1 },
      { number: 2, status: 'OBSERVED', version: 2 },
    ]);

    expect(badges(root).map((el) => el.getAttribute('data-status'))).toEqual([
      'APPROVED',
      'OBSERVED',
      'PENDING',
    ]);

    const stepEls = steps(root);
    expect(
      stepEls[0]!.querySelector('[data-testid="submission-step-version"]')?.getAttribute(
        'data-version',
      ),
    ).toBe('1');
    expect(
      stepEls[1]!.querySelector('[data-testid="submission-step-version"]')?.getAttribute(
        'data-version',
      ),
    ).toBe('2');
    expect(stepEls[2]!.querySelector('[data-testid="submission-step-version"]')).toBeNull();

    // Primer envío aprobado, segundo envío es el paso activo
    expect(listItems(root)[0]!.getAttribute('aria-current')).toBeNull();
    expect(listItems(root)[1]!.getAttribute('aria-current')).toBe('step');
    expect(listItems(root)[2]!.getAttribute('aria-current')).toBeNull();
  });

  it('elige la versión más reciente cuando recibe varias versiones del mismo envío', () => {
    const { root } = setup([
      { number: 1, status: 'OBSERVED', version: 1 },
      { number: 1, status: 'UNDER_REVIEW', version: 2 },
    ]);

    expect(badges(root)[0]!.getAttribute('data-status')).toBe('UNDER_REVIEW');
    expect(
      steps(root)[0]!.querySelector('[data-testid="submission-step-version"]')?.getAttribute(
        'data-version',
      ),
    ).toBe('2');
  });

  it('marca todos los pasos completados cuando los tres envíos están aprobados', () => {
    const { root } = setup([
      { number: 1, status: 'APPROVED', version: 1 },
      { number: 2, status: 'APPROVED', version: 1 },
      { number: 3, status: 'APPROVED', version: 2 },
    ]);

    expect(badges(root).map((el) => el.getAttribute('data-status'))).toEqual([
      'APPROVED',
      'APPROVED',
      'APPROVED',
    ]);
    expect(listItems(root).every((item) => item.getAttribute('aria-current') === null)).toBe(true);
  });

  it('avanza al segundo envío cuando el primero queda observado', () => {
    const { root } = setup([{ number: 1, status: 'OBSERVED', version: 1 }]);

    expect(currentSteps(root)).toEqual([false, true, false]);
  });

  it('mantiene activo el primer envío mientras está en revisión', () => {
    const { root } = setup([{ number: 1, status: 'UNDER_REVIEW', version: 1 }]);

    expect(currentSteps(root)).toEqual([true, false, false]);
  });

  it('avanza al tercer envío solo cuando el segundo queda aprobado', () => {
    const { root, fixture } = setup([
      { number: 1, status: 'OBSERVED', version: 1 },
      { number: 2, status: 'OBSERVED', version: 1 },
    ]);
    expect(currentSteps(root)).toEqual([false, true, false]);

    fixture.componentRef.setInput('submissions', [
      { number: 1, status: 'OBSERVED', version: 1 },
      { number: 2, status: 'APPROVED', version: 2 },
    ]);
    fixture.detectChanges();
    expect(currentSteps(root)).toEqual([false, false, true]);
  });

  it('no deja paso activo con el primero observado y los otros dos aprobados', () => {
    const { root } = setup([
      { number: 1, status: 'OBSERVED', version: 1 },
      { number: 2, status: 'APPROVED', version: 1 },
      { number: 3, status: 'APPROVED', version: 1 },
    ]);

    expect(currentSteps(root)).toEqual([false, false, false]);
  });

  it('en un cuadernillo cerrado no deja paso actual ni envíos pendientes', () => {
    const { root, fixture } = setup([
      { number: 1, status: 'OBSERVED', version: 1 },
      { number: 2, status: 'APPROVED', version: 1 },
    ]);
    expect(currentSteps(root)).toEqual([false, false, true]);

    fixture.componentRef.setInput('closed', true);
    fixture.detectChanges();

    expect(currentSteps(root)).toEqual([false, false, false]);
    expect(badges(root).map((el) => el.getAttribute('data-status'))).toEqual([
      'OBSERVED',
      'APPROVED',
      'NOT_SUBMITTED',
    ]);
  });

  it('en un cuadernillo cerrado sin envíos no marca el primero como actual', () => {
    const { root, fixture } = setup([]);
    fixture.componentRef.setInput('closed', true);
    fixture.detectChanges();

    expect(currentSteps(root)).toEqual([false, false, false]);
  });
});
