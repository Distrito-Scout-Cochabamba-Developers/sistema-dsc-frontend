import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  InstructorSelectorComponent,
  type InstructorCandidateOption,
  type InstructorSelectionErrors,
  type InstructorSelectionValue,
} from './instructor-selector.component';

describe('InstructorSelectorComponent', () => {
  let fixture: ComponentFixture<InstructorSelectorComponent>;

  const sampleCandidates: readonly InstructorCandidateOption[] = [
    {
      userId: 5,
      personId: 5,
      fullName: 'Daniel Vargas',
      email: 'daniel.vargas@example.test',
      roles: ['ADULT_RESOURCES_COORDINATOR'],
    },
    {
      userId: 8,
      personId: 8,
      fullName: 'Ana Laura Perez',
      email: 'ana.laura@example.test',
      roles: ['BRANCH_COMMISSIONER'],
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InstructorSelectorComponent],
    }).compileComponents();
  });

  function setup(options?: {
    candidates?: readonly InstructorCandidateOption[];
    searching?: boolean;
    errors?: InstructorSelectionErrors;
  }): HTMLElement {
    fixture = TestBed.createComponent(InstructorSelectorComponent);
    fixture.componentRef.setInput('idPrefix', 'session-instructor');
    if (options?.candidates) {
      fixture.componentRef.setInput('candidates', options.candidates);
    }
    if (options?.searching !== undefined) {
      fixture.componentRef.setInput('searching', options.searching);
    }
    if (options?.errors) {
      fixture.componentRef.setInput('errors', options.errors);
    }
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('emite searchChange al escribir y selecciona un disertante interno con insignia Interno', () => {
    const root = setup({ candidates: sampleCandidates });
    const searches: string[] = [];
    const selections: InstructorSelectionValue[] = [];
    fixture.componentInstance.searchChange.subscribe((query) => searches.push(query));
    fixture.componentInstance.selectionChange.subscribe((val) => selections.push(val));

    const searchInput = root.querySelector<HTMLInputElement>('#session-instructor-internal-search')!;
    searchInput.value = 'Daniel';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(searches.at(-1)).toBe('Daniel');

    const options = [...root.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    expect(options.length).toBe(2);
    expect(options[0]?.textContent).toContain('Daniel Vargas');

    options[0]!.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.value()).toEqual({
      type: 'INTERNAL',
      userId: 5,
      personId: 5,
      selectedLabel: 'Daniel Vargas',
      externalName: '',
      externalPhone: '',
      externalInstitution: '',
    });
    expect(selections.at(-1)?.userId).toBe(5);
    expect(root.textContent).toContain('Daniel Vargas');
    expect(root.textContent).toContain('Interno');

    const changeBtn = [...root.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Cambiar'),
    )!;
    changeBtn.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.value().userId).toBeNull();
  });

  it('cambia a modo externo, captura nombre, teléfono obligatorios e institución opcional', () => {
    const root = setup();
    const externalRadio = [...root.querySelectorAll<HTMLButtonElement>('[role="radio"]')].find(
      (btn) => btn.textContent?.includes('Externo'),
    )!;
    externalRadio.click();
    fixture.detectChanges();

    expect(root.textContent).toContain('Externo');

    const nameInput = root.querySelector<HTMLInputElement>('#session-instructor-external-name')!;
    const phoneInput = root.querySelector<HTMLInputElement>('#session-instructor-external-phone')!;
    const instInput = root.querySelector<HTMLInputElement>(
      '#session-instructor-external-institution',
    )!;

    nameInput.value = 'Dra. Elena Morales';
    nameInput.dispatchEvent(new Event('input'));
    phoneInput.value = '70712345';
    phoneInput.dispatchEvent(new Event('input'));
    instInput.value = 'Cruz Roja';
    instInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(fixture.componentInstance.value()).toEqual({
      type: 'EXTERNAL',
      userId: null,
      personId: null,
      selectedLabel: '',
      externalName: 'Dra. Elena Morales',
      externalPhone: '70712345',
      externalInstitution: 'Cruz Roja',
    });
  });

  it('marca el buscador con el error recibido', () => {
    const root = setup({ errors: { search: 'Selecciona un disertante.' } });
    const search = root.querySelector('#session-instructor-internal-search')!;
    expect(search.getAttribute('aria-invalid')).toBe('true');
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('Selecciona un disertante.');
  });
});
