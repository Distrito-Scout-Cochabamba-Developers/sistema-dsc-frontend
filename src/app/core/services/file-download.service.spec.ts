import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { type DownloadedFile, FileDownloadService } from './file-download.service';

describe('FileDownloadService', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function download(content: Blob, disposition: string | null): DownloadedFile {
    let result: DownloadedFile | undefined;
    TestBed.inject(FileDownloadService)
      .download(501)
      .subscribe((file) => (result = file));
    const request = http.expectOne({ method: 'GET', url: '/api/v1/files/501' });
    expect(request.request.responseType).toBe('blob');
    request.flush(content, {
      headers: disposition === null ? {} : { 'Content-Disposition': disposition },
    });
    return result!;
  }

  it('entrega el contenido del archivo', () => {
    const content = new Blob(['%PDF']);

    expect(download(content, null)).toEqual({ content, name: null });
  });

  it.each([
    ["attachment; filename=acta.pdf; filename*=UTF-8''acta.pdf", 'acta.pdf'],
    [
      `attachment; filename="Acta de reuni_n.pdf"; filename*=UTF-8''Acta%20de%20reuni%C3%B3n.pdf`,
      'Acta de reunión.pdf',
    ],
    ['attachment; filename="Diploma; IM III.pdf"', 'Diploma; IM III.pdf'],
    ['attachment; filename="IM \\"III\\".pdf"', 'IM "III".pdf'],
    [`attachment; filename=acta.pdf; filename*=UTF-8''%E0%A4%A`, 'acta.pdf'],
    ['attachment', null],
  ])('lee el nombre original de %s', (disposition, name) => {
    expect(download(new Blob(), disposition).name).toBe(name);
  });
});
