import { ComponentFixture, TestBed } from '@angular/core/testing';

import { STATUS_BADGE_MAP } from '@shared/components/ui-elements/status-badge/status-badge.map';

import { UIElementsComponent } from './ui-elements.component';

describe('UIElementsComponent', () => {
  let fixture: ComponentFixture<UIElementsComponent>;
  let root: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(UIElementsComponent);
    fixture.detectChanges();
    root = fixture.nativeElement as HTMLElement;
  });

  const text = (testId: string): string =>
    root.querySelector(`[data-testid="${testId}"]`)!.textContent!;

  it('muestra todos los códigos de estado del mapeo', () => {
    const codes = Array.from(
      root.querySelectorAll('[data-testid="status-badge-catalog"] [data-testid="status-badge"]'),
    ).map((badge) => badge.getAttribute('data-status'));

    expect(codes).toEqual(Object.keys(STATUS_BADGE_MAP));
  });

  it('refleja el orden y la selección que emite la tabla', () => {
    const table = root.querySelector('[data-testid="data-table-example"]')!;

    table.querySelector<HTMLButtonElement>('[data-sort-column="enrolled"] button')!.click();
    fixture.detectChanges();
    table.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click();
    fixture.detectChanges();

    const first = table.querySelector('[data-testid="data-table-row"] [data-column="name"]')!;
    expect(text('data-table-sort-event')).toContain('enrolled');
    expect(text('data-table-selection-event')).toContain(first.textContent!.trim());
  });
});
