import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InstructorBadgeComponent, type InstructorBadgeType } from './instructor-badge.component';

describe('InstructorBadgeComponent', () => {
  let fixture: ComponentFixture<InstructorBadgeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InstructorBadgeComponent],
    }).compileComponents();
  });

  function render(type: InstructorBadgeType): HTMLElement {
    fixture = TestBed.createComponent(InstructorBadgeComponent);
    fixture.componentRef.setInput('type', type);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('muestra la insignia Interno con estilo distintivo cuando type es INTERNAL', () => {
    const root = render('INTERNAL');
    const badge = root.querySelector('app-badge span');

    expect(root.textContent?.trim()).toBe('Interno');
    expect(badge?.className).toContain('bg-blue-100');
    expect(badge?.className).toContain('text-blue-800');
  });

  it('muestra la insignia Externo con estilo distintivo cuando type es EXTERNAL', () => {
    const root = render('EXTERNAL');
    const badge = root.querySelector('app-badge span');

    expect(root.textContent?.trim()).toBe('Externo');
    expect(badge?.className).toContain('bg-amber-100');
    expect(badge?.className).toContain('text-amber-800');
  });
});
