import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { pressEnter, pressEscape } from '@shared/components/overlays/dialog/dialog.testing';
import { nativeDateInput, typeDate } from '@shared/components/form-controls/date-picker/date-picker.testing';

import type { BranchRecordDto } from '../../branch-history.models';
import {
  BranchRecordDialog,
  type BranchRecordDialogMode,
  type BranchRecordSaved,
} from './branch-record-dialog';

@Component({
  imports: [BranchRecordDialog],
  template: `
    @if (open()) {
      <app-branch-record-dialog
        [mode]="mode()"
        [record]="record()"
        (saved)="saved.set($event)"
        (closed)="closedCount.set(closedCount() + 1)"
      />
    }
  `,
})
class TestHost {
  readonly open = signal(true);
  readonly mode = signal<BranchRecordDialogMode>('create');
  readonly record = signal<BranchRecordDto | null>(null);
  readonly saved = signal<BranchRecordSaved | null>(null);
  readonly closedCount = signal(0);
}

const UNIT_CLARIFICATION = 'Incluye manada, tropa, unidad y clan';

const CURRENT_RECORD: BranchRecordDto = {
  id: 7,
  scoutGroupId: 2,
  scoutGroupName: 'Grupo San Martín',
  branchCode: 'SCOUTS',
  branchName: 'Exploradores',
  positionId: 3,
  positionName: 'Responsable de unidad',
  startDate: '2024-02-01',
  endDate: null,
  isPrimary: true,
  isCurrent: true,
};

function setup(mode: BranchRecordDialogMode = 'create', record: BranchRecordDto | null = null) {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  const fixture = TestBed.createComponent(TestHost);
  fixture.componentInstance.mode.set(mode);
  fixture.componentInstance.record.set(record);
  fixture.detectChanges();
  const http = TestBed.inject(HttpTestingController);
  flushCatalogs(http);
  fixture.detectChanges();
  return { fixture, http, host: fixture.componentInstance };
}

function flushCatalogs(http: HttpTestingController): void {
  http.expectOne('/api/v1/scout-groups').flush([
    { id: 1, name: 'Grupo Bolívar' },
    { id: 2, name: 'Grupo San Martín' },
  ]);
  http.expectOne('/api/v1/branches').flush([
    { code: 'CUBS', name: 'Lobatos' },
    { code: 'SCOUTS', name: 'Exploradores' },
    { code: 'ROVERS', name: 'Rovers' },
  ]);
  http.expectOne('/api/v1/scout-positions').flush([
    { id: 3, name: 'Responsable de unidad', description: UNIT_CLARIFICATION },
    { id: 4, name: 'Asistente de unidad', description: UNIT_CLARIFICATION },
  ]);
}

function root(fixture: ComponentFixture<TestHost>): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

function choose(fixture: ComponentFixture<TestHost>, id: string, value: string): void {
  const select = root(fixture).querySelector<HTMLSelectElement>(`select#${id}`)!;
  select.value = value;
  select.dispatchEvent(new Event('change'));
  fixture.detectChanges();
}

function enterDate(fixture: ComponentFixture<TestHost>, id: string, value: string): void {
  typeDate(root(fixture), id, value);
  fixture.detectChanges();
}

function alerts(fixture: ComponentFixture<TestHost>): Element[] {
  return Array.from(root(fixture).querySelectorAll('[role="alert"]'));
}

async function submitForm(fixture: ComponentFixture<TestHost>): Promise<void> {
  root(fixture)
    .querySelector('form')!
    .dispatchEvent(new Event('submit', { cancelable: true }));
  await fixture.whenStable();
  fixture.detectChanges();
}

describe('BranchRecordDialog', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('crea un registro con los catálogos elegidos y emite el registro guardado', async () => {
    const { fixture, http, host } = setup();

    choose(fixture, 'branch-record-group', '2');
    choose(fixture, 'branch-record-branch', 'SCOUTS');
    choose(fixture, 'branch-record-position', '3');
    enterDate(fixture, 'branch-record-start', '2024-02-01');
    await submitForm(fixture);

    const req = http.expectOne('/api/v1/me/branch-history');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      scoutGroupId: 2,
      branchCode: 'SCOUTS',
      positionId: 3,
      startDate: '2024-02-01',
      endDate: null,
      isPrimary: true,
    });
    req.flush(CURRENT_RECORD, { status: 201, statusText: 'Created' });
    await fixture.whenStable();

    expect(host.saved()).toEqual({ mode: 'create', record: CURRENT_RECORD });
  });

  describe('errores de la API', () => {
    async function submitValid() {
      const ctx = setup();
      choose(ctx.fixture, 'branch-record-group', '1');
      choose(ctx.fixture, 'branch-record-branch', 'CUBS');
      choose(ctx.fixture, 'branch-record-position', '4');
      enterDate(ctx.fixture, 'branch-record-start', '2024-03-01');
      await submitForm(ctx.fixture);
      return ctx;
    }

    async function failWith(type: string | undefined, status: number) {
      const ctx = await submitValid();
      ctx.http
        .expectOne('/api/v1/me/branch-history')
        .flush(type ? { type, title: 'x', status } : null, { status, statusText: 'Error' });
      await ctx.fixture.whenStable();
      ctx.fixture.detectChanges();
      return ctx;
    }

    it.each([
      ['urn:dsc:branch-history:invalid-dates', 400],
      [undefined, 500],
    ])('muestra el error %s en línea sin emitir saved', async (type, status) => {
      const { fixture, host } = await failWith(type, status);

      expect(alerts(fixture)).toHaveLength(1);
      expect(root(fixture).querySelector('dialog')).not.toBeNull();
      expect(host.saved()).toBeNull();
    });
  });

  it('permite registrar un registro no principal', async () => {
    const { fixture, http } = setup();
    choose(fixture, 'branch-record-group', '1');
    choose(fixture, 'branch-record-branch', 'ROVERS');
    choose(fixture, 'branch-record-position', '4');
    enterDate(fixture, 'branch-record-start', '2024-03-01');
    const checkbox = root(fixture).querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    checkbox.checked = false;
    checkbox.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await submitForm(fixture);

    const req = http.expectOne('/api/v1/me/branch-history');
    expect(req.request.body).toMatchObject({ isPrimary: false });
    req.flush({ ...CURRENT_RECORD, isPrimary: false });
  });

  it('corrige un registro precargado con sus valores', async () => {
    const { fixture, http, host } = setup('edit', CURRENT_RECORD);

    expect(
      root(fixture).querySelector<HTMLSelectElement>('select#branch-record-group')!.value,
    ).toBe('2');
    expect(nativeDateInput(root(fixture), 'branch-record-start').value).toBe('2024-02-01');
    choose(fixture, 'branch-record-position', '4');
    await submitForm(fixture);

    const req = http.expectOne('/api/v1/me/branch-history/7');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({
      scoutGroupId: 2,
      branchCode: 'SCOUTS',
      positionId: 4,
      startDate: '2024-02-01',
      endDate: null,
      isPrimary: true,
    });
    const updated = { ...CURRENT_RECORD, positionId: 4, positionName: 'Asistente de unidad' };
    req.flush(updated);
    await fixture.whenStable();

    expect(host.saved()).toEqual({ mode: 'edit', record: updated });
  });

  describe('cierre de un registro vigente', () => {
    it('solo pide la fecha de fin y cierra el registro', async () => {
      const { fixture, http, host } = setup('close', CURRENT_RECORD);

      expect(root(fixture).querySelector('select')).toBeNull();
      expect(root(fixture).textContent).toContain('Grupo San Martín');
      enterDate(fixture, 'branch-record-end', '2025-06-30');
      await submitForm(fixture);

      const req = http.expectOne('/api/v1/me/branch-history/7/close');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ endDate: '2025-06-30' });
      const closed = { ...CURRENT_RECORD, endDate: '2025-06-30', isCurrent: false };
      req.flush(closed);
      await fixture.whenStable();

      expect(host.saved()).toEqual({ mode: 'close', record: closed });
    });

    it('exige la fecha de fin', async () => {
      const { fixture, http } = setup('close', CURRENT_RECORD);

      await submitForm(fixture);

      http.expectNone('/api/v1/me/branch-history/7/close');
      expect(alerts(fixture)).toHaveLength(1);
    });

    it('no acepta un fin anterior al inicio del registro', async () => {
      const { fixture, http } = setup('close', CURRENT_RECORD);

      enterDate(fixture, 'branch-record-end', '2024-01-31');
      await submitForm(fixture);

      http.expectNone('/api/v1/me/branch-history/7/close');
      expect(alerts(fixture)).toHaveLength(1);
    });
  });

  it('al guardar vacío indica cada campo obligatorio que falta y no envía', async () => {
    const { fixture, http } = setup();

    await submitForm(fixture);

    http.expectNone('/api/v1/me/branch-history');
    expect(alerts(fixture)).toHaveLength(4);
    for (const alert of alerts(fixture)) {
      const field = root(fixture).querySelector(`[aria-describedby~="${alert.id}"]`);
      expect(field?.getAttribute('aria-invalid')).toBe('true');
    }
  });

  it('limpia el formulario y el error al volver a abrir en alta', async () => {
    const { fixture, http, host } = setup('edit', CURRENT_RECORD);
    await submitForm(fixture);
    http.expectOne('/api/v1/me/branch-history/7').flush(
      { type: 'urn:dsc:branch-history:current-primary-exists' },
      {
        status: 409,
        statusText: 'Conflict',
      },
    );
    await fixture.whenStable();

    host.open.set(false);
    fixture.detectChanges();
    host.mode.set('create');
    host.record.set(null);
    host.open.set(true);
    fixture.detectChanges();
    flushCatalogs(http);
    fixture.detectChanges();

    expect(root(fixture).querySelector('[role="alert"]')).toBeNull();
    expect(
      root(fixture).querySelector<HTMLSelectElement>('select#branch-record-group')!.value,
    ).toBe('');
  });

  it('muestra la aclaración del cargo elegido junto al selector', () => {
    const { fixture } = setup();

    choose(fixture, 'branch-record-position', '4');

    expect(root(fixture).querySelector('#branch-record-position-hint')?.textContent).toContain(
      UNIT_CLARIFICATION,
    );
  });

  it('limita las fechas a hoy y el fin a partir del inicio', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-06-15T02:00:00Z'));
    try {
      const { fixture } = setup();
      const start = nativeDateInput(root(fixture), 'branch-record-start');
      const end = nativeDateInput(root(fixture), 'branch-record-end');

      expect(start.max).toBe('2026-06-14');
      expect(end.max).toBe('2026-06-14');
      enterDate(fixture, 'branch-record-start', '2024-02-01');
      expect(end.min).toBe('2024-02-01');
    } finally {
      vi.useRealTimers();
    }
  });

  it('en cierre sin registro no crea uno nuevo', async () => {
    const { fixture, http, host } = setup('close', null);

    enterDate(fixture, 'branch-record-end', '2025-06-30');
    await submitForm(fixture);

    http.expectNone('/api/v1/me/branch-history');
    expect(host.saved()).toBeNull();
  });

  it('emite closed al cancelar', () => {
    const { fixture, host } = setup();

    root(fixture).querySelector<HTMLButtonElement>('[data-testid="cancel"] button')!.click();

    expect(host.closedCount()).toBe(1);
  });

  describe('ventana compartida', () => {
    function dialog(fixture: ComponentFixture<TestHost>): HTMLDialogElement {
      return root(fixture).querySelector('dialog')!;
    }

    function fillValid(fixture: ComponentFixture<TestHost>): void {
      choose(fixture, 'branch-record-group', '1');
      choose(fixture, 'branch-record-branch', 'CUBS');
      choose(fixture, 'branch-record-position', '4');
      enterDate(fixture, 'branch-record-start', '2024-03-01');
    }

    it.each([
      ['Escape', (element: HTMLDialogElement) => pressEscape(element)],
      [
        'la X',
        (element: HTMLDialogElement) =>
          element.querySelector<HTMLButtonElement>('[data-testid="dialog-close"]')!.click(),
      ],
    ])('%s cierra una sola vez sin guardar', async (_, close) => {
      const { fixture, host } = setup('edit', CURRENT_RECORD);

      close(dialog(fixture));
      await fixture.whenStable();

      expect(host.closedCount()).toBe(1);
      expect(host.saved()).toBeNull();
    });

    it.each([
      [
        'el botón del pie',
        (fixture: ComponentFixture<TestHost>) =>
          root(fixture).querySelector<HTMLButtonElement>('[data-testid="save"] button')!.click(),
      ],
      [
        'Enter en una fecha',
        (fixture: ComponentFixture<TestHost>) =>
          pressEnter(root(fixture).querySelector<HTMLInputElement>('input#branch-record-start')!),
      ],
    ])('%s envía el formulario', async (_, send) => {
      const { fixture, http } = setup();
      document.body.appendChild(fixture.nativeElement);
      fillValid(fixture);

      send(fixture);
      await fixture.whenStable();

      http.expectOne('/api/v1/me/branch-history').flush(CURRENT_RECORD);
    });

    it.each([
      ['create', null, 'branch-record-group'],
      ['close', CURRENT_RECORD, 'branch-record-end'],
    ] as const)('al abrir en modo %s enfoca el primer campo', (mode, record, inputId) => {
      TestBed.configureTestingModule({
        providers: [provideHttpClient(), provideHttpClientTesting()],
      });
      const fixture = TestBed.createComponent(TestHost);
      document.body.appendChild(fixture.nativeElement);
      fixture.componentInstance.mode.set(mode);
      fixture.componentInstance.record.set(record);
      fixture.detectChanges();
      flushCatalogs(TestBed.inject(HttpTestingController));

      expect(document.activeElement?.id).toBe(inputId);
    });

    it('mientras guarda no envía otra vez ni se cierra', async () => {
      const { fixture, http, host } = setup();
      fillValid(fixture);

      const form = root(fixture).querySelector('form')!;
      form.dispatchEvent(new Event('submit', { cancelable: true }));
      form.dispatchEvent(new Event('submit', { cancelable: true }));
      await fixture.whenStable();
      const request = http.expectOne('/api/v1/me/branch-history');
      fixture.detectChanges();
      pressEscape(dialog(fixture));

      expect(host.closedCount()).toBe(0);
      request.flush(CURRENT_RECORD);
    });
  });

  describe('validación de fechas', () => {
    async function submitWithDates(start: string, end: string) {
      const ctx = setup();
      choose(ctx.fixture, 'branch-record-group', '1');
      choose(ctx.fixture, 'branch-record-branch', 'CUBS');
      choose(ctx.fixture, 'branch-record-position', '4');
      enterDate(ctx.fixture, 'branch-record-start', start);
      if (end) {
        enterDate(ctx.fixture, 'branch-record-end', end);
      }
      await submitForm(ctx.fixture);
      return ctx;
    }

    it('no envía un inicio futuro', async () => {
      const { fixture, http, host } = await submitWithDates('2099-01-01', '');

      http.expectNone('/api/v1/me/branch-history');
      expect(alerts(fixture)).toHaveLength(1);
      expect(host.saved()).toBeNull();
    });

    it('no envía un fin opcional que no es una fecha', async () => {
      const { fixture, http } = await submitWithDates('2024-05-10', '31/02/25');

      http.expectNone('/api/v1/me/branch-history');
      expect(alerts(fixture)).toHaveLength(1);
    });

    it('no envía un fin futuro', async () => {
      const { fixture, http } = await submitWithDates('2024-05-10', '2099-01-01');

      http.expectNone('/api/v1/me/branch-history');
      expect(alerts(fixture)).toHaveLength(1);
    });

    it('acepta un fin igual al inicio', async () => {
      const { http } = await submitWithDates('2024-05-10', '2024-05-10');

      const req = http.expectOne('/api/v1/me/branch-history');
      expect(req.request.body).toMatchObject({ startDate: '2024-05-10', endDate: '2024-05-10' });
      req.flush({ ...CURRENT_RECORD, endDate: '2024-05-10', isCurrent: false });
    });
  });
});
