import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { CertificateUpload } from './certificate-upload';

const FILES_URL = '/api/v1/files';

describe('CertificateUpload', () => {
  let certificates: CertificateUpload;
  let http: HttpTestingController;
  const file = new File(['contenido'], 'certificado.pdf', { type: 'application/pdf' });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [CertificateUpload, provideHttpClient(), provideHttpClientTesting()],
    });
    certificates = TestBed.inject(CertificateUpload);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it.each(['PRIOR_MODULE_CERTIFICATE', 'TRAINING_LEVEL_CERTIFICATE'] as const)(
    'sube el archivo con el propósito %s y devuelve su identificador',
    async (purpose) => {
      const uploaded = certificates.upload(file, purpose);

      const request = http.expectOne({ method: 'POST', url: FILES_URL });
      const body = request.request.body as FormData;
      expect(body.get('file')).toBe(file);
      expect(body.get('purpose')).toBe(purpose);
      request.flush({ id: 301 }, { status: 201, statusText: 'Created' });
      await expect(uploaded).resolves.toBe(301);
    },
  );

  it('reutiliza el mismo archivo hasta que se descarta', async () => {
    const first = certificates.upload(file, 'TRAINING_LEVEL_CERTIFICATE');
    http.expectOne(FILES_URL).flush({ id: 301 });
    await first;

    await expect(certificates.upload(file, 'TRAINING_LEVEL_CERTIFICATE')).resolves.toBe(301);
    http.expectNone(FILES_URL);

    certificates.discard();
    const again = certificates.upload(file, 'TRAINING_LEVEL_CERTIFICATE');
    http.expectOne(FILES_URL).flush({ id: 302 });
    await expect(again).resolves.toBe(302);
  });
});
