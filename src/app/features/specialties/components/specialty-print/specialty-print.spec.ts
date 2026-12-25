import { TestBed } from '@angular/core/testing';

import { DEFAULT_PUBLIC_ORIGIN } from '@core/utils/public-url.utils';

import { SpecialtyCatalogService, findSpecialty } from '../../services/specialty-catalog.service';
import type { SpecialtyBranchCode } from '../../specialty.models';
import { SpecialtyPrint } from './specialty-print';

async function specialty(branch: SpecialtyBranchCode, slug: string) {
  const catalog = await TestBed.inject(SpecialtyCatalogService).loadBranch(branch);
  return findSpecialty(catalog, slug)!.specialty;
}

async function render(branch: SpecialtyBranchCode, slug: string) {
  const value = await specialty(branch, slug);
  const fixture = TestBed.createComponent(SpecialtyPrint);
  fixture.componentRef.setInput('specialty', value);
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  const find = (id: string) => root.querySelector(`[data-testid="${id}"]`)!;
  return {
    fixture,
    address: () => find('print-address').textContent!.trim(),
    print: () => find('print-button').querySelector('button')!.click(),
  };
}

describe('impresión de una ficha', () => {
  let print: ReturnType<typeof vi.fn<() => void>>;

  beforeEach(() => {
    print = vi.fn<() => void>();
    vi.stubGlobal('print', print);
  });
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ['CUBS', 'fotografo', '/especialidades/lobatos/fotografo'],
    ['SCOUTS', 'fotografo', '/especialidades/exploradores/fotografo'],
    ['CUBS', 'pionerias', '/especialidades/lobatos/pionerias'],
  ] as const)('%s/%s: la dirección es la de %s', async (branch, slug, path) => {
    const sheet = await render(branch, slug);

    expect(sheet.address()).toBe(DEFAULT_PUBLIC_ORIGIN + path);
  });

  it('imprime una vez por pulsación y nunca al abrir la ficha', async () => {
    const sheet = await render('CUBS', 'fotografo');
    expect(print).not.toHaveBeenCalled();

    sheet.print();
    expect(print).toHaveBeenCalledTimes(1);

    sheet.print();
    expect(print).toHaveBeenCalledTimes(2);
  });

  it('al cambiar de ficha, la dirección es la de la nueva', async () => {
    const sheet = await render('CUBS', 'fotografo');

    sheet.fixture.componentRef.setInput('specialty', await specialty('SCOUTS', 'fotografo'));
    await sheet.fixture.whenStable();
    expect(sheet.address()).toContain('/exploradores/');
  });
});
