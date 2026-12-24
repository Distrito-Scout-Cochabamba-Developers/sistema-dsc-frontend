import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { ModuleRequirementsDto } from '../curriculum-config.models';
import { CurriculumRequirementsViewer } from './curriculum-requirements-viewer';

describe('CurriculumRequirementsViewer', () => {
  let fixture: ComponentFixture<CurriculumRequirementsViewer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CurriculumRequirementsViewer],
    }).compileComponents();

    fixture = TestBed.createComponent(CurriculumRequirementsViewer);
  });

  /** Muestra un requisito y devuelve las combinaciones de obligatorios y voluntarios en pantalla. */
  function combinationsFor(
    total: number,
    minMandatory: number,
    eligible: number,
    eligibleInLine = eligible,
  ): string[] {
    const requirements: ModuleRequirementsDto = {
      totalModulesCount: total,
      minMandatoryModulesCount: minMandatory,
      mandatoryModules: Array.from({ length: eligible }, (_, index) => ({
        id: index + 1,
        name: `Módulo ${index + 1}`,
        description: null,
      })),
      eligibleInLineCount: eligibleInLine,
      isMinimumReachable: eligibleInLine >= minMandatory,
    };
    fixture.componentRef.setInput('levelName', 'Insignia de Madera I-II');
    fixture.componentRef.setInput('trainingLineCode', 'PJ');
    fixture.componentRef.setInput('requirements', requirements);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    return Array.from(
      root.querySelectorAll<HTMLElement>('[data-testid="module-combination"]'),
      ({ dataset }) => `${dataset['mandatory']}+${dataset['voluntary']}`,
    );
  }

  it.each([
    ['los obligatorios adicionales reducen los voluntarios', 12, 2, 4, ['2+10', '3+9', '4+8']],
    ['sin mínimo obligatorio', 3, 0, 1, ['0+3', '1+2']],
    ['el total limita los obligatorios', 3, 2, 5, ['2+1', '3+0']],
    ['se exigen todos los elegibles', 12, 4, 4, ['4+8']],
  ])('combinaciones: %s', (_caso, total, minMandatory, eligible, expected) => {
    expect(combinationsFor(total, minMandatory, eligible)).toEqual(expected);
  });

  it('solo cuentan los obligatorios elegibles de la línea del nivel', () => {
    expect(combinationsFor(12, 2, 4, 3)).toEqual(['2+10', '3+9']);
    expect(combinationsFor(12, 2, 4, 1)).toEqual([]);
  });

  it('el resumen distingue los elegibles que cuentan para la línea del nivel', () => {
    combinationsFor(12, 2, 3, 1);

    const values = (fixture.nativeElement as HTMLElement).querySelectorAll('app-summary-list dd');
    expect(Array.from(values, (value) => value.textContent?.match(/\d+/g))).toContainEqual(['1', '3']);
  });

  it('muestra los módulos obligatorios elegibles', () => {
    combinationsFor(12, 2, 2);

    const items = (fixture.nativeElement as HTMLElement).querySelectorAll(
      '[data-testid="eligible-module"]',
    );
    expect(Array.from(items, (item) => item.textContent)).toEqual([
      expect.stringContaining('Módulo 1'),
      expect.stringContaining('Módulo 2'),
    ]);
  });

  it('debe distinguir carga y ausencia de requisitos', () => {
    fixture.componentRef.setInput('levelName', 'Insignia de Madera I-II');
    fixture.componentRef.setInput('trainingLineCode', 'PJ');
    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('[role="status"]')).not.toBeNull();
    expect(root.querySelector('[data-testid="requirements-not-configured"]')).toBeNull();
    fixture.componentRef.setInput('loading', false);
    fixture.detectChanges();
    expect(root.querySelector('[data-testid="requirements-not-configured"]')).not.toBeNull();
    expect(root.querySelector('[data-testid="module-combination"]')).toBeNull();
  });
});
