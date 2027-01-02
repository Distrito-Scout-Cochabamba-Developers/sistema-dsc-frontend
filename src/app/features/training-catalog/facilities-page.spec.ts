import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { pressEnter } from '@shared/components/overlays/dialog/dialog.testing';

import { FacilitiesPage } from './facilities-page';

describe('FacilitiesPage', () => {
  const URL = '/api/v1/admin/facilities';
  const HOUSE = { id: 1, name: 'Casa Distrital', capacity: 40, isActive: true, isUsed: true };
  const PARK = { id: 2, name: 'Parque Tunari', capacity: null, isActive: true, isUsed: false };
  const OLD = { id: 3, name: 'Salón Peña', capacity: 10, isActive: false, isUsed: true };
  let http: HttpTestingController;

  function setup() {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(FacilitiesPage);
    fixture.detectChanges();
    http.expectOne(`${URL}?includeInactive=true`).flush([HOUSE, PARK, OLD]);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    // Fuera del documento, un botón no envía su formulario.
    document.body.append(root);
    const rows = () => [...root.querySelectorAll<HTMLElement>('[data-testid="data-table-row"]')];
    const row = (name: string) => rows().find((item) => item.textContent?.includes(name))!;
    const click = (parent: HTMLElement, testId: string) => {
      parent.querySelector<HTMLButtonElement>(`[data-testid="${testId}"] button`)!.click();
      fixture.detectChanges();
    };
    const type = (selector: string, value: string, event = 'input') => {
      const control = root.querySelector<HTMLInputElement | HTMLSelectElement>(selector)!;
      control.value = value;
      control.dispatchEvent(new Event(event));
      fixture.detectChanges();
    };
    return { fixture, root, rows, row, click, type };
  }

  afterEach(() => {
    http.verify();
    document.body.replaceChildren();
  });

  it('busca por nombre y filtra por estado', () => {
    const { rows, type } = setup();
    type('[data-filter-key="search"] input', 'salon pena');
    expect(rows()).toHaveLength(1);

    type('[data-filter-key="search"] input', '');
    type('[data-filter-key="status"] select', 'active', 'change');
    expect(rows()).toHaveLength(2);
  });

  it('avisa las programaciones que superan la nueva capacidad', () => {
    const { fixture, root, row, click, type } = setup();
    click(row(HOUSE.name), 'edit-facility');
    type('#facility-capacity', '20');
    click(root, 'facility-save');

    const req = http.expectOne(`${URL}/1`);
    expect(req.request.body).toEqual({ name: HOUSE.name, capacity: 20 });
    req.flush({
      ...HOUSE,
      capacity: 20,
      exceedingSessions: [
        { id: 7, moduleName: 'Amarres', startsAt: '2099-12-05T08:30:00-04:00', capacity: 30 },
      ],
    });
    fixture.detectChanges();

    expect(root.querySelectorAll('[data-testid="exceeding-session"]')).toHaveLength(1);
    expect(row(HOUSE.name).textContent).toContain('20');
  });

  it('desactiva conservando los datos, y solo permite eliminar lo que nunca se usó', () => {
    const { fixture, root, rows, row, click } = setup();
    expect(row(HOUSE.name).querySelector('[data-testid="delete-facility"]')).toBeNull();
    click(row(HOUSE.name), 'toggle-facility');
    const toggle = http.expectOne(`${URL}/1`);
    expect(toggle.request.body).toEqual({ name: HOUSE.name, capacity: 40, isActive: false });
    toggle.flush({ ...HOUSE, isActive: false });
    fixture.detectChanges();

    click(row(PARK.name), 'delete-facility');
    http.expectNone(`${URL}/2`);
    click(root, 'confirm-delete-facility');
    http.expectOne({ method: 'DELETE', url: `${URL}/2` }).flush(null);
    fixture.detectChanges();
    expect(rows()).toHaveLength(2);
  });

  it('pulsar dos veces antes de repintar elimina una sola vez', () => {
    const { root, row, click } = setup();
    click(row(PARK.name), 'delete-facility');
    const confirm = root.querySelector<HTMLElement>('[data-testid="confirm-delete-facility"] button')!;
    confirm.click();
    confirm.click();
    http.expectOne({ method: 'DELETE', url: `${URL}/2` }).flush(null);
  });

  it('cambia cada lugar una sola vez, aunque se alterne con otro', () => {
    const { fixture, row } = setup();
    const toggle = (name: string) =>
      row(name).querySelector<HTMLElement>('[data-testid="toggle-facility"] button')!.click();
    toggle(HOUSE.name);
    toggle(PARK.name);
    toggle(HOUSE.name);

    const house = http.expectOne(`${URL}/1`);
    http.expectOne(`${URL}/2`).flush({ ...PARK, isActive: false });
    fixture.detectChanges();
    toggle(HOUSE.name);
    house.flush({ ...HOUSE, isActive: false });
    fixture.detectChanges();

    toggle(HOUSE.name);
    const again = http.expectOne(`${URL}/1`);
    expect(again.request.body).toMatchObject({ isActive: true });
    again.flush(HOUSE);
  });

  it('no repite nombres: rechaza uno activo y ofrece reactivar uno desactivado', () => {
    const { root, click, type } = setup();
    click(root, 'new-facility');
    type('#facility-name', 'casa  distrital');
    click(root, 'facility-save');
    expect(root.querySelector('#facility-name')!.getAttribute('aria-invalid')).toBe('true');

    type('#facility-name', 'SALON PENA');
    click(root, 'facility-save');
    const reactivate = root.querySelector<HTMLElement>('[data-testid="facility-reactivate"] button')!;
    reactivate.click();
    reactivate.click();
    const req = http.expectOne(`${URL}/3`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ name: OLD.name, capacity: 10, isActive: true });
    req.flush({ ...OLD, isActive: true });
  });

  it.each(['Enter', 'clic'])('guarda un lugar una sola vez con %s', (way) => {
    const { fixture, root, click, type } = setup();
    click(root, 'new-facility');
    type('#facility-name', 'Aula 1');
    for (let attempt = 0; attempt < 2; attempt++) {
      if (way === 'Enter') {
        pressEnter(root.querySelector<HTMLInputElement>('#facility-name')!);
      } else {
        root.querySelector<HTMLElement>('[data-testid="facility-save"] button')!.click();
      }
    }

    http
      .expectOne({ method: 'POST', url: URL })
      .flush({ id: 9, name: 'Aula 1', capacity: null, isActive: true, isUsed: false });
    fixture.detectChanges();
    expect(root.querySelector('dialog[open]')).toBeNull();
  });

  it('exige nombre y una capacidad de al menos 1', () => {
    const { root, click, type } = setup();
    click(root, 'new-facility');
    click(root, 'facility-save');
    expect(root.querySelector('#facility-name')!.getAttribute('aria-invalid')).toBe('true');

    type('#facility-name', 'Aula 1');
    type('#facility-capacity', '0');
    click(root, 'facility-save');
    expect(root.querySelector('#facility-capacity')!.getAttribute('aria-invalid')).toBe('true');
    http.expectNone(URL);
  });
});
