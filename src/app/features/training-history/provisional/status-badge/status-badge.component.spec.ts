import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { StatusBadgeComponent, type StatusBadgeCode } from './status-badge.component';
import { STATUS_BADGE_MAP } from './status-badge.map';

@Component({
  imports: [StatusBadgeComponent],
  template: `<app-status-badge [status]="status()" />`,
})
class HostComponent {
  readonly status = signal<StatusBadgeCode>('PRESENTABLE');
}

describe('StatusBadgeComponent (provisional #187)', () => {
  function render(status: StatusBadgeCode): HTMLElement {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.status.set(status);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('[data-testid="status-badge"]')!;
  }

  it('expone el código del estado en data-status', () => {
    expect(render('NOT_PRESENTABLE').getAttribute('data-status')).toBe('NOT_PRESENTABLE');
  });

  it('muestra la etiqueta del mapeo centralizado', () => {
    const badge = render('MANUAL_REGISTRATION');
    expect(badge.textContent?.trim()).toBe(STATUS_BADGE_MAP.MANUAL_REGISTRATION.label);
  });

  it('distingue por color los estados opuestos', () => {
    expect(STATUS_BADGE_MAP.APPROVED.color).not.toBe(STATUS_BADGE_MAP.NOT_APPROVED.color);
    expect(STATUS_BADGE_MAP.PRESENTABLE.color).not.toBe(STATUS_BADGE_MAP.NOT_PRESENTABLE.color);
  });
});
