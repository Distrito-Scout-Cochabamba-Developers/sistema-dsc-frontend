import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  type TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';
import { AUTH_TOKEN_STORAGE_KEY } from '@core/utils/auth-token.storage';
import {
  nativeDateInput,
  typeDate,
} from '@shared/components/form-controls/date-picker/date-picker.testing';

import type {
  LeaderSearchResultDto,
  LeaderTrainingLevelDto,
  TrainingHistoryDto,
  TrainingLevelCatalogItemDto,
} from './training-history.models';
import { LEADER_TRAINING_HISTORY_ROUTES } from './training-history.routes';

const PAGE_URL = '/formacion/dirigentes/registrar-nivel';
const SEARCH_URL = '/api/v1/training-history/leaders';
const CATALOG_URL = '/api/v1/training-levels';
const FILES_URL = '/api/v1/files';
const ANA_LEVELS_URL = '/api/v1/leaders/42/training-levels';
const LUIS_LEVELS_URL = '/api/v1/leaders/43/training-levels';
const ANA_HISTORY_URL = '/api/v1/leaders/42/training-history';

const LEADERS: readonly LeaderSearchResultDto[] = [
  { personId: 42, fullName: 'Ana Rojas', ci: '6543210', groupName: null },
  { personId: 43, fullName: 'Luis Soria', ci: '6543999', groupName: null },
];

const GI_LINE = { trainingLineCode: 'GI', lineName: 'Gestión del catálogo' };
const PJ_LINE = { trainingLineCode: 'PJ', lineName: 'Jóvenes del catálogo' };

const CATALOG: readonly TrainingLevelCatalogItemDto[] = [
  { code: 'NIVEL_GRUPO', name: 'Nivel Grupo', ...GI_LINE, isActive: true },
  { code: 'IM I-II', name: 'Insignia de Madera I-II', ...PJ_LINE, isActive: true },
  { code: 'IM III', name: 'Insignia de Madera III', ...PJ_LINE, isActive: true },
];

const ANA_HISTORY: TrainingHistoryDto = {
  leader: { personId: 42, fullName: 'Ana Rojas', ci: '6543210' },
  asOf: '2026-12-05',
  levels: [],
  modules: [],
  taughtModules: [],
};

const GRANTED: LeaderTrainingLevelDto = {
  id: 11,
  levelCode: 'IM III',
  levelName: 'Insignia de Madera III',
  lineCode: 'PJ',
  grantedOn: '2025-08-10',
  grantedAt: '2026-12-05T14:20:00Z',
  origin: 'MANUAL_REGISTRATION',
  grantedBy: { personId: 7, fullName: 'Luis Paz' },
  certificateFileId: null,
  current: true,
  withdrawal: null,
};

@Component({ template: '' })
class BlankPage {}

describe('Registro manual de nivel', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(async () => {
    vi.useFakeTimers();
    sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    globalThis.localStorage?.removeItem(AUTH_TOKEN_STORAGE_KEY);
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [
            { path: '', pathMatch: 'full', component: BlankPage },
            {
              path: 'formacion/dirigentes',
              children: [
                { path: ':personId/niveles', component: BlankPage },
                ...LEADER_TRAINING_HISTORY_ROUTES,
              ],
            },
          ],
          withComponentInputBinding(),
        ),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
  });

  function signIn(role: string): void {
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 1,
      personId: 7,
      username: 'luis.paz',
      email: 'luis.paz@example.test',
      roles: [role],
      displayName: 'luis.paz',
    });
  }

  async function settle(): Promise<void> {
    harness.detectChanges();
    TestBed.tick();
    await vi.runAllTimersAsync();
    harness.detectChanges();
  }

  function root(): HTMLElement {
    return harness.routeNativeElement!;
  }

  function byTestId(testId: string): HTMLElement | null {
    return root().querySelector(`[data-testid="${testId}"]`);
  }

  function select(id: string): HTMLSelectElement {
    return root().querySelector<HTMLSelectElement>(`select#${id}`)!;
  }

  function optionValues(id: string): string[] {
    return Array.from(select(id).options)
      .map((option) => option.value)
      .filter(Boolean);
  }

  function fileInput(): HTMLInputElement {
    return root().querySelector<HTMLInputElement>('input[type="file"]')!;
  }

  async function openPage(query = ''): Promise<void> {
    signIn('DISTRICT_TRAINING_MANAGER');
    await harness.navigateByUrl(PAGE_URL + query);
    harness.detectChanges();
    TestBed.tick();
    http.expectOne(CATALOG_URL).flush(CATALOG);
    await settle();
  }

  async function chooseLeader(index = 0): Promise<void> {
    const search = root().querySelector<HTMLInputElement>('[role="combobox"]')!;
    search.value = '6543';
    search.dispatchEvent(new Event('input'));
    await settle();
    http.expectOne((req) => req.url === SEARCH_URL).flush(LEADERS);
    await settle();
    root().querySelectorAll<HTMLElement>('[role="option"]')[index]!.click();
    await settle();
  }

  async function choose(id: string, value: string): Promise<void> {
    select(id).value = value;
    select(id).dispatchEvent(new Event('change'));
    await settle();
  }

  async function enterDate(value: string): Promise<void> {
    typeDate(root(), 'grant-level-date', value);
    await settle();
  }

  async function pickFile(name = 'certificado.pdf'): Promise<File> {
    const file = new File(['%PDF'], name, { type: 'application/pdf' });
    Object.defineProperty(fileInput(), 'files', { value: [file], configurable: true });
    fileInput().dispatchEvent(new Event('change'));
    await settle();
    return file;
  }

  async function fillForm(): Promise<void> {
    await chooseLeader();
    await choose('grant-level-line', 'PJ');
    await choose('grant-level-level', 'IM III');
    await enterDate('2025-08-10');
  }

  async function submitForm(): Promise<void> {
    root()
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();
  }

  async function flushUpload(id: number): Promise<TestRequest> {
    const request = http.expectOne(FILES_URL);
    request.flush({ id, originalName: 'c.pdf', contentType: 'application/pdf', sizeBytes: 4 });
    await settle();
    return request;
  }

  async function reject(url: string, status: number, type: string): Promise<TestRequest> {
    const request = http.expectOne(url);
    request.flush(
      { type, title: 'Error', status },
      { status, statusText: 'Error', headers: { 'Content-Type': 'application/problem+json' } },
    );
    await settle();
    return request;
  }

  async function accept(url = ANA_LEVELS_URL): Promise<TestRequest> {
    const request = http.expectOne(url);
    request.flush(GRANTED, { status: 201, statusText: 'Created' });
    await settle();
    return request;
  }

  it('registra sin certificado, avisa con un toast y abre la lista de niveles del dirigente', async () => {
    const success = vi.spyOn(TestBed.inject(NotificationToastService), 'success');
    await openPage();
    await fillForm();

    await submitForm();

    const request = await accept();
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ levelCode: 'IM III', grantedOn: '2025-08-10' });
    expect(success).toHaveBeenCalledTimes(1);
    expect(TestBed.inject(Router).url).toBe('/formacion/dirigentes/42/niveles');
  });

  it('sin datos no envía nada y marca dirigente, línea, nivel y fecha', async () => {
    await openPage();

    await submitForm();

    for (const field of ['leader', 'line', 'level', 'date']) {
      expect(byTestId(`grant-level-${field}-error`)?.getAttribute('role')).toBe('alert');
    }
    expect(fileInput().getAttribute('aria-invalid')).toBeNull();
    http.expectNone((req) => req.method === 'POST');
  });

  it('ofrece solo los niveles de la línea elegida y olvida el nivel al cambiar de línea', async () => {
    await openPage();
    expect(optionValues('grant-level-line').sort()).toEqual(['GI', 'PJ']);
    expect(optionValues('grant-level-level')).toEqual([]);

    await choose('grant-level-line', 'PJ');
    expect(optionValues('grant-level-level')).toEqual(['IM I-II', 'IM III']);
    await choose('grant-level-level', 'IM III');

    await choose('grant-level-line', 'GI');
    expect(optionValues('grant-level-level')).toEqual(['NIVEL_GRUPO']);
    expect(select('grant-level-level').value).toBe('');
  });

  it('nombra cada línea una sola vez, como en el catálogo y en orden alfabético', async () => {
    await openPage();

    const labels = Array.from(select('grant-level-line').options)
      .filter((option) => option.value)
      .map((option) => option.text.trim());
    expect(labels).toEqual(['Gestión del catálogo', 'Jóvenes del catálogo']);
  });

  it('bloquea una fecha futura en el calendario y al enviar', async () => {
    vi.setSystemTime(new Date('2026-12-06T02:00:00Z'));
    await openPage();
    expect(nativeDateInput(root(), 'grant-level-date').max).toBe('2026-12-05');
    await fillForm();
    await enterDate('2026-12-06');

    await submitForm();

    expect(byTestId('grant-level-date-error')?.getAttribute('role')).toBe('alert');
    http.expectNone((req) => req.method === 'POST');
  });

  it('sube el certificado y lo vincula al nivel', async () => {
    await openPage();
    await fillForm();
    const file = await pickFile();

    await submitForm();

    const body = (await flushUpload(301)).request.body as FormData;
    expect(body.get('file')).toBe(file);
    expect(body.get('purpose')).toBe('TRAINING_LEVEL_CERTIFICATE');
    expect((await accept()).request.body.certificateFileId).toBe(301);
  });

  it('mientras registra no permite otro envío ni cambiar los datos', async () => {
    await openPage();
    await fillForm();

    await submitForm();
    await submitForm();

    expect(select('grant-level-level').matches(':disabled')).toBe(true);
    expect(byTestId('grant-level-change-leader')!.querySelector('button')!.disabled).toBe(true);
    await accept();
  });

  it('un nivel repetido se ve en el campo y al corregir el dirigente reutiliza el certificado', async () => {
    await openPage();
    await fillForm();
    await pickFile();
    await submitForm();
    await flushUpload(301);
    await reject(ANA_LEVELS_URL, 409, 'urn:dsc:training-level:already-granted');

    expect(byTestId('grant-level-level-error')?.getAttribute('role')).toBe('alert');
    expect(root().querySelector('#grant-level-level')?.getAttribute('aria-invalid')).toBe('true');
    expect(TestBed.inject(Router).url).toBe(PAGE_URL);

    byTestId('grant-level-change-leader')!.querySelector('button')!.click();
    await settle();
    await chooseLeader(1);
    expect(byTestId('grant-level-level-error')).toBeNull();
    await submitForm();

    http.expectNone(FILES_URL);
    expect((await accept(LUIS_LEVELS_URL)).request.body.certificateFileId).toBe(301);
  });

  it('si falla el registro puede reintentar sin editar nada ni volver a subir el certificado', async () => {
    await openPage();
    await fillForm();
    await pickFile();
    await submitForm();
    await flushUpload(301);
    await reject(ANA_LEVELS_URL, 500, 'about:blank');
    expect(byTestId('grant-level-api-error')?.getAttribute('role')).toBe('alert');

    await submitForm();

    http.expectNone(FILES_URL);
    expect((await accept()).request.body.certificateFileId).toBe(301);
  });

  it('si se cambia el certificado tras un fallo, sube y vincula el nuevo', async () => {
    await openPage();
    await fillForm();
    await pickFile('equivocado.pdf');
    await submitForm();
    await flushUpload(301);
    await reject(ANA_LEVELS_URL, 500, 'about:blank');

    const file = await pickFile('correcto.pdf');
    await submitForm();

    const body = (await flushUpload(302)).request.body as FormData;
    expect(body.get('file')).toBe(file);
    expect((await accept()).request.body.certificateFileId).toBe(302);
  });

  it('si se quita el certificado tras un fallo, registra sin él', async () => {
    await openPage();
    await fillForm();
    await pickFile();
    await submitForm();
    await flushUpload(301);
    await reject(ANA_LEVELS_URL, 500, 'about:blank');

    byTestId('file-upload-remove')!.click();
    await settle();
    await submitForm();

    http.expectNone(FILES_URL);
    expect((await accept()).request.body).not.toHaveProperty('certificateFileId');
  });

  it.each([
    [400, 'urn:dsc:training-level:invalid-certificate'],
    [409, 'urn:dsc:training-level:certificate-already-used'],
  ])(
    'un certificado rechazado (%i %s) se marca y el reintento lo sube de nuevo',
    async (status, type) => {
      await openPage();
      await fillForm();
      await pickFile();
      await submitForm();
      await flushUpload(301);
      await reject(ANA_LEVELS_URL, status, type);
      expect(fileInput().getAttribute('aria-invalid')).toBe('true');

      await submitForm();

      await flushUpload(302);
      expect((await accept()).request.body.certificateFileId).toBe(302);
    },
  );

  it('si falla la subida no registra, lo informa y permite reintentar', async () => {
    await openPage();
    await fillForm();
    await pickFile();
    await submitForm();
    await reject(FILES_URL, 413, 'urn:dsc:files:too-large');

    http.expectNone(ANA_LEVELS_URL);
    expect(fileInput().getAttribute('aria-invalid')).toBe('true');

    await submitForm();
    await flushUpload(301);
    await accept();
  });

  it.each([
    [400, 'urn:dsc:training-level:granted-on-in-future', 'grant-level-date-error'],
    [400, 'urn:dsc:training-level:level-not-found', 'grant-level-level-error'],
    [404, 'urn:dsc:training-history:leader-not-found', 'grant-level-leader-error'],
    [403, 'urn:dsc:authorization:forbidden', 'grant-level-api-error'],
  ])('muestra el rechazo %i %s en %s', async (status, type, testId) => {
    await openPage();
    await fillForm();
    await submitForm();

    await reject(ANA_LEVELS_URL, status, type);

    expect(byTestId(testId)?.getAttribute('role')).toBe('alert');
  });

  it('si se abandona la pantalla durante la subida completa el registro y lo avisa sin cambiar de pantalla', async () => {
    const success = vi.spyOn(TestBed.inject(NotificationToastService), 'success');
    await openPage();
    await fillForm();
    await pickFile();
    await submitForm();
    await harness.navigateByUrl('/');

    await flushUpload(301);

    expect((await accept()).request.body).toEqual({
      levelCode: 'IM III',
      grantedOn: '2025-08-10',
      certificateFileId: 301,
    });
    expect(success).toHaveBeenCalledTimes(1);
    expect(TestBed.inject(Router).url).toBe('/');
  });

  it('si se abandona la pantalla y el registro falla, lo avisa con un toast', async () => {
    const error = vi.spyOn(TestBed.inject(NotificationToastService), 'error');
    await openPage();
    await fillForm();
    await submitForm();
    await harness.navigateByUrl('/');

    await reject(ANA_LEVELS_URL, 409, 'urn:dsc:training-level:already-granted');

    expect(error).toHaveBeenCalledTimes(1);
  });

  it('si se abandona la pantalla y la subida falla, lo avisa con un toast', async () => {
    const error = vi.spyOn(TestBed.inject(NotificationToastService), 'error');
    await openPage();
    await fillForm();
    await pickFile();
    await submitForm();
    await harness.navigateByUrl('/');

    await reject(FILES_URL, 413, 'urn:dsc:files:too-large');

    expect(error).toHaveBeenCalledTimes(1);
    http.expectNone(ANA_LEVELS_URL);
  });

  it('con ?personId= llega con el dirigente elegido y permite cambiarlo', async () => {
    await openPage('?personId=42');
    http.expectOne(ANA_HISTORY_URL).flush(ANA_HISTORY);
    await settle();
    expect(byTestId('grant-level-leader')!.textContent).toContain('Ana Rojas');

    byTestId('grant-level-change-leader')!.querySelector('button')!.click();
    await settle();

    expect(byTestId('grant-level-leader')).toBeNull();
    expect(byTestId('grant-level-leader-search')).not.toBeNull();
  });

  it('si no carga el dirigente indicado lo informa y deja buscarlo', async () => {
    await openPage('?personId=42');
    await reject(ANA_HISTORY_URL, 404, 'urn:dsc:training-history:leader-not-found');

    expect(byTestId('grant-level-preselected-error')?.getAttribute('role')).toBe('alert');
    await chooseLeader(1);
    expect(byTestId('grant-level-leader')!.textContent).toContain('Luis Soria');
  });

  it('si no carga el catálogo lo informa y permite reintentar', async () => {
    signIn('ADULT_RESOURCES_COORDINATOR');
    await harness.navigateByUrl(PAGE_URL);
    await settle();
    await reject(CATALOG_URL, 500, 'about:blank');
    expect(byTestId('grant-level-catalog-error')?.getAttribute('role')).toBe('alert');

    byTestId('grant-level-catalog-retry')!.click();
    harness.detectChanges();
    TestBed.tick();
    http.expectOne(CATALOG_URL).flush(CATALOG);
    await settle();

    expect(byTestId('grant-level-catalog-error')).toBeNull();
    expect(optionValues('grant-level-line')).toHaveLength(2);
  });

  it('la Secretaría Distrital no puede abrir la pantalla', async () => {
    signIn('DISTRICT_SECRETARY');

    await harness.navigateByUrl(PAGE_URL);

    expect(TestBed.inject(Router).url).toBe('/');
  });
});
