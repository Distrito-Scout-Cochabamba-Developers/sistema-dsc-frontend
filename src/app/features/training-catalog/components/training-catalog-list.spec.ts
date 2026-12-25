import { TestBed } from '@angular/core/testing';

import type { AdminModuleSessionApiDto } from '../training-catalog.models';
import { TrainingCatalogList } from './training-catalog-list';

describe('TrainingCatalogList (búsqueda y filtros)', () => {
  const line = (id: number, code: string) => ({ id, code, name: `Línea ${code}`, description: null });
  const modules = [
    { id: 1, name: 'Administración de proyectos', description: null, trainingLines: [line(1, 'GI')] },
    { id: 2, name: 'Amarres y ensambles', description: 'Técnica', trainingLines: [line(2, 'PJ')] },
    { id: 3, name: 'Campismo', description: null, trainingLines: [line(1, 'GI'), line(2, 'PJ')] },
  ];
  const session = (moduleId: number, status: string): AdminModuleSessionApiDto => ({
    id: moduleId * 10,
    trainingModuleId: moduleId,
    moduleName: '',
    capacity: null,
    enrolledCount: 0,
    status,
    isRegistrationOpen: true,
    startsAt: '2099-12-05T08:30:00-04:00',
    endsAt: '2099-12-05T12:30:00-04:00',
    isEditable: status !== 'CANCELLED',
    schedules: [],
  });

  function setup() {
    const fixture = TestBed.createComponent(TrainingCatalogList);
    fixture.componentRef.setInput('modules', modules);
    fixture.componentRef.setInput('sessions', [session(2, 'SCHEDULED'), session(3, 'CANCELLED')]);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const names = () =>
      [...root.querySelectorAll('[data-testid="data-table-row"] [data-column="name"]')].map((cell) =>
        cell.textContent?.trim(),
      );
    const filter = (key: string, value: string) => {
      const control = root.querySelector<HTMLInputElement | HTMLSelectElement>(
        `[data-filter-key="${key}"] :is(input, select)`,
      )!;
      control.value = value;
      control.dispatchEvent(new Event(key === 'search' ? 'input' : 'change'));
      fixture.detectChanges();
    };
    return { root, names, filter };
  }

  it('busca por palabras sin distinguir tildes ni mayúsculas', () => {
    const { names, filter } = setup();
    filter('search', 'PROYECTOS administracion');
    expect(names()).toEqual(['Administración de proyectos']);

    filter('search', 'tecnica');
    expect(names()).toEqual(['Amarres y ensambles']);
  });

  it('combina línea y programación vigente; una cancelada no cuenta', () => {
    const { names, filter } = setup();
    filter('line', 'PJ');
    expect(names()).toEqual(['Amarres y ensambles', 'Campismo']);

    filter('programming', 'none');
    expect(names()).toEqual(['Campismo']);

    filter('programming', 'active');
    expect(names()).toEqual(['Amarres y ensambles']);
  });

  it('muestra un estado vacío cuando nada coincide', () => {
    const { root, names, filter } = setup();
    filter('search', 'zzz');
    expect(names()).toEqual([]);
    expect(root.querySelector('[data-testid="empty-state"]')).not.toBeNull();
  });
});
