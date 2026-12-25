import { TestBed } from '@angular/core/testing';
import { encode } from 'uqr';

import { DEFAULT_PUBLIC_ORIGIN } from '@core/utils/public-url.utils';

import { SpecialtyCatalogService, findSpecialty } from '../../services/specialty-catalog.service';
import type { SpecialtyBranchCode } from '../../specialty.models';
import { SpecialtyPrint } from './specialty-print';

const QUIET_ZONE = 4;

async function specialty(branch: SpecialtyBranchCode, slug: string) {
  const catalog = await TestBed.inject(SpecialtyCatalogService).loadBranch(branch);
  return findSpecialty(catalog, slug)!.specialty;
}

async function render(branch: SpecialtyBranchCode, slug: string) {
  const value = await specialty(branch, slug);
  const fixture = TestBed.createComponent(SpecialtyPrint);
  fixture.componentRef.setInput('specialty', value);
  const root = fixture.nativeElement as HTMLElement;
  const find = (id: string) => root.querySelector(`[data-testid="${id}"]`);
  return {
    fixture,
    address: () => find('print-address')!.textContent!.trim(),
    qr: () => find('print-qr'),
    print: () => {
      find('print-button')!.querySelector('button')!.click();
      fixture.detectChanges();
    },
  };
}

/** Reconstruye los módulos negros dibujados en el SVG, sin la zona blanca. */
function drawnModules(svg: Element): boolean[][] {
  const size = Number(svg.getAttribute('viewBox')!.split(' ')[2]) - QUIET_ZONE * 2;
  const modules = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const path = svg.querySelector('path')!.getAttribute('d')!;
  for (const [, x, y, width] of path.matchAll(/M(\d+) (\d+)h(\d+)/g)) {
    for (let i = 0; i < Number(width); i++) {
      modules[Number(y) - QUIET_ZONE]![Number(x) - QUIET_ZONE + i] = true;
    }
  }
  return modules;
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
  ] as const)('%s/%s: el QR y la dirección llevan a %s', async (branch, slug, path) => {
    const sheet = await render(branch, slug);
    await sheet.fixture.whenStable();

    const url = DEFAULT_PUBLIC_ORIGIN + path;
    expect(sheet.address()).toBe(url);
    expect(drawnModules(sheet.qr()!)).toEqual(encode(url, { ecc: 'M', border: 0 }).data);
  });

  it('prepara el QR al abrir la ficha, sin pulsar el botón', async () => {
    const sheet = await render('CUBS', 'fotografo');
    await sheet.fixture.whenStable();
    expect(sheet.qr()).not.toBeNull();
    expect(print).not.toHaveBeenCalled();
  });

  it('si se pulsa antes de tener el QR, imprime una sola vez cuando ya está en la hoja', async () => {
    const sheet = await render('CUBS', 'fotografo');
    let qrAtPrint: Element | null = null;
    print.mockImplementation(() => (qrAtPrint = sheet.qr()));
    sheet.fixture.detectChanges();
    expect(sheet.qr()).toBeNull();

    sheet.print();
    await sheet.fixture.whenStable();
    expect(print).toHaveBeenCalledTimes(1);
    expect(qrAtPrint).not.toBeNull();

    sheet.print();
    await sheet.fixture.whenStable();
    expect(print).toHaveBeenCalledTimes(2);
  });

  it('al cambiar de ficha, el QR y la dirección son los de la nueva', async () => {
    const sheet = await render('CUBS', 'fotografo');
    await sheet.fixture.whenStable();
    const before = drawnModules(sheet.qr()!);

    sheet.fixture.componentRef.setInput('specialty', await specialty('SCOUTS', 'fotografo'));
    await sheet.fixture.whenStable();
    expect(sheet.address()).toContain('/exploradores/');
    expect(drawnModules(sheet.qr()!)).not.toEqual(before);
  });
});
