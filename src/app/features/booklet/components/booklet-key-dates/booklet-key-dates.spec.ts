import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { NEW_BOOKLET, SUBMITTED_BOOKLET, keyDate } from '../../booklet.fixtures';
import type { BookletKeyDatesDto, DeadlineRulesDto } from '../../booklet.models';
import { BookletKeyDates } from './booklet-key-dates';

const LOBATOS_DATES = SUBMITTED_BOOKLET.keyDates!;

describe('BookletKeyDates', () => {
  let fixture: ComponentFixture<BookletKeyDates>;
  let root: HTMLElement;

  function render(rules: DeadlineRulesDto, keyDates?: BookletKeyDatesDto | null): void {
    fixture = TestBed.createComponent(BookletKeyDates);
    fixture.componentRef.setInput('rules', rules);
    fixture.componentRef.setInput('keyDates', keyDates);
    fixture.detectChanges();
    root = fixture.nativeElement as HTMLElement;
  }

  function byTestId(testId: string): HTMLElement | null {
    return root.querySelector(`[data-testid="${testId}"]`);
  }

  function rule(name: string): string {
    return root.querySelector(`[data-rule="${name}"]`)?.textContent ?? '';
  }

  function rows(): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>('[data-testid="data-table-row"]'));
  }

  function statuses(): (string | null | undefined)[] {
    return rows().map((row) =>
      row.querySelector('[data-testid="status-badge"]')?.getAttribute('data-status'),
    );
  }

  it('antes del primer envío muestra las reglas con los plazos configurados y ninguna fecha', () => {
    render({
      deadlineMeeting: 5,
      meetingsPerCycle: 14,
      cycles: 1,
      secondSubmissionDays: 25,
      thirdSubmissionYears: 2,
    });

    expect(byTestId('deadline-rules')).not.toBeNull();
    expect(rows()).toHaveLength(0);
    expect(rule('first-submission')).toContain('5');
    expect(rule('cycle')).toContain('14');
    expect(rule('second-submission')).toContain('25');
    expect(rule('third-submission')).toContain('2');
  });

  it('sin rama indica también la reunión límite de Rovers', () => {
    render(NEW_BOOKLET.deadlineRules, null);

    expect(rule('first-submission')).toContain('6');
    expect(rule('first-submission')).toContain('8');
  });

  it('con más de un ciclo configurado los plazos se cuentan desde el último', () => {
    const rules = { ...NEW_BOOKLET.deadlineRules, cycles: 3 };
    render(rules, null);
    expect(rule('first-submission')).toContain('último ciclo');
    expect(rule('second-submission')).toContain('último ciclo');

    render(rules, LOBATOS_DATES);
    expect(rows()[0]!.textContent).toContain('último ciclo');
  });

  it('después del primer envío muestra las fechas con su estado en lugar de las reglas', () => {
    render(SUBMITTED_BOOKLET.deadlineRules, LOBATOS_DATES);

    expect(byTestId('deadline-rules')).toBeNull();
    expect(byTestId('key-dates-start')?.textContent).toContain('sáb 30/01/27');
    expect(rows().map((row) => row.querySelector('[data-column="date"]')?.textContent?.trim())).toEqual(
      ['sáb 17/04/27', 'sáb 08/05/27', 'dom 30/01/28'],
    );
    expect(statuses()).toEqual(['MET', 'DUE_SOON', 'UPCOMING']);
  });

  it('una fecha vencida sigue marcada como vencida aunque el envío ya se haya hecho', () => {
    render(SUBMITTED_BOOKLET.deadlineRules, {
      ...LOBATOS_DATES,
      secondSubmission: keyDate('2027-05-08', 'MET', true),
      thirdSubmission: keyDate('2028-01-30', 'OVERDUE'),
    });

    expect(statuses()).toEqual(['MET', 'OVERDUE', 'OVERDUE']);
    expect(rows().map((row) => row.querySelector('[data-testid="met-late"]') !== null)).toEqual([
      false,
      true,
      false,
    ]);
  });
});
