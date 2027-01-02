import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { StatusBadge, type StatusBadgeCode } from './status-badge';
import { STATUS_BADGE_MAP } from './status-badge.map';

@Component({
  imports: [StatusBadge],
  template: `<app-status-badge [status]="status()" />`,
})
class HostComponent {
  readonly status = signal<StatusBadgeCode>('PRESENTABLE');
}

describe('StatusBadge', () => {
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
    expect(STATUS_BADGE_MAP.ACCEPTED.color).not.toBe(STATUS_BADGE_MAP.REJECTED.color);
    expect(STATUS_BADGE_MAP.MET.color).not.toBe(STATUS_BADGE_MAP.OVERDUE.color);
    expect(STATUS_BADGE_MAP.APPROVED.color).not.toBe(STATUS_BADGE_MAP.OBSERVED.color);
  });

  it('cubre todos los códigos de estado de cuadernillo, vínculo, comisión, asignación, envío y fecha clave', () => {
    const contractCodes: readonly StatusBadgeCode[] = [
      // Booklet.status
      'AWAITING_ADVISOR',
      'IN_PROGRESS',
      'THIRD_SUBMISSION_APPROVED',
      'LEVEL_CONFIRMED',
      'NOT_APPROVED',
      // Advisory.status
      'REQUESTED',
      'ACCEPTED',
      'REJECTED',
      'TERMINATED',
      'CANCELLED',
      // Membership.status & Assignment.status
      'PENDING',
      'INVITATION_CANCELLED',
      'EXPIRED',
      'REMOVED',
      'REPLACED',
      // Submission.status
      'UNDER_REVIEW',
      'OBSERVED',
      'APPROVED',
      // KeyDate.status
      'UPCOMING',
      'DUE_SOON',
      'OVERDUE',
      'MET',
      // BranchRecord.isCurrent & isPrimary
      'CURRENT',
      'PRIMARY',
    ];

    for (const code of contractCodes) {
      const badge = render(code);
      expect(badge.getAttribute('data-status')).toBe(code);
      expect(badge.textContent?.trim()).toBeTruthy();
    }
  });

  it('usa el vocabulario del glosario sin abreviaciones evitadas', () => {
    expect(STATUS_BADGE_MAP.AWAITING_ADVISOR.label).toContain('Asesor Personal de Formación');
    expect(STATUS_BADGE_MAP.THIRD_SUBMISSION_APPROVED.label.toLowerCase()).toContain('tercer envío');
    expect(STATUS_BADGE_MAP.LEVEL_CONFIRMED.label.toLowerCase()).toContain('confirmado');
  });
});
