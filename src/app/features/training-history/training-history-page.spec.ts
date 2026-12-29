import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TrainingHistoryPage } from './training-history-page';

describe('Historial de Rover', () => {
  it('distingue dos programaciones de un mismo módulo y sus asistencias', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(TrainingHistoryPage);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/v1/me/training-history').flush({
      roverProgrammings: [
        { programmingId: 1, moduleName: 'Liderazgo', date: '2026-03-10', present: true },
        { programmingId: 2, moduleName: 'Liderazgo', date: '2026-05-10', present: false },
      ],
    });
    fixture.detectChanges();
    const rows = fixture.nativeElement.querySelectorAll('li');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Presente');
    expect(rows[1].textContent).toContain('Ausente');
    http.verify();
  });
});
