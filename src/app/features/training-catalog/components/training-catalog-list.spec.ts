import { TestBed } from '@angular/core/testing';

import { TrainingCatalogList } from './training-catalog-list';

describe('TrainingCatalogList (búsqueda y filtros)', () => {
  const line = (id: number, code: string) => ({ id, code, name: `Línea ${code}`, description: null });
  const modules = [
    { id: 1, name: 'Administración de proyectos', description: null, trainingLines: [line(1, 'GI')] },
    { id: 2, name: 'Amarres y ensambles', description: 'Técnica', trainingLines: [line(2, 'PJ')] },
    { id: 3, name: 'Campismo', description: null, trainingLines: [line(1, 'GI'), line(2, 'PJ')] },
  ];
  function setup() {
    const fixture = TestBed.createComponent(TrainingCatalogList);
    fixture.componentRef.setInput('modules', modules);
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

  it('combina la búsqueda con la línea', () => {
    const { names, filter } = setup();
    filter('line', 'PJ');
    expect(names()).toEqual(['Amarres y ensambles', 'Campismo']);

    filter('search', 'camp');
    expect(names()).toEqual(['Campismo']);
  });

  it('muestra un estado vacío cuando nada coincide', () => {
    const { root, names, filter } = setup();
    filter('search', 'zzz');
    expect(names()).toEqual([]);
    expect(root.querySelector('[data-testid="empty-state"]')).not.toBeNull();
  });
});
