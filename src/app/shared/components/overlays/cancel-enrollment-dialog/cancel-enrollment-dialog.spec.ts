import { TestBed } from '@angular/core/testing';

import { CancelEnrollmentDialog } from './cancel-enrollment-dialog';

describe('CancelEnrollmentDialog', () => {
  function render(busy: boolean) {
    const fixture = TestBed.createComponent(CancelEnrollmentDialog);
    fixture.componentRef.setInput('moduleName', 'Primeros auxilios');
    fixture.componentRef.setInput('dates', ['Viernes 01/01/27, 20:00 a 21:00', 'Lunes 04/01/27, 17:00 a 18:00']);
    fixture.componentRef.setInput('busy', busy);
    const events: string[] = [];
    fixture.componentInstance.confirmed.subscribe(() => events.push('confirmed'));
    fixture.componentInstance.dismissed.subscribe(() => events.push('dismissed'));
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const click = (id: string) =>
      root.querySelector<HTMLButtonElement>(`[data-testid="${id}"] button`)!.click();
    return { root, events, click };
  }

  it('identifica la programación con todas sus fechas y emite la decisión', () => {
    const { root, events, click } = render(false);

    expect(root.textContent).toContain('Primeros auxilios');
    expect(root.textContent).toContain('01/01/27');
    expect(root.textContent).toContain('04/01/27');
    click('cancel-enrollment-keep');
    click('cancel-enrollment-confirm');
    expect(events).toEqual(['dismissed', 'confirmed']);
  });

  it('no admite otra decisión mientras se guarda', () => {
    const { events, click } = render(true);

    click('cancel-enrollment-keep');
    click('cancel-enrollment-confirm');
    expect(events).toEqual([]);
  });
});
