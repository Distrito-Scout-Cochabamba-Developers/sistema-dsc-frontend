import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { PersonSearch, type PersonSearchOption } from './person-search';

const ANA: PersonSearchOption = {
  personId: 42,
  fullName: 'Ana Rojas',
  ci: '6543210',
  secondaryText: 'Grupo 5 San Andrés',
};
const LUIS: PersonSearchOption = { personId: 7, fullName: 'Luis Paz', ci: '6549876' };

const SIN_CI: PersonSearchOption = { personId: 9, fullName: 'Eva Mamani' };

describe('PersonSearch', () => {
  let fixture: ComponentFixture<PersonSearch>;
  let root: HTMLElement;
  let searches: string[];
  let selections: PersonSearchOption[];

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ imports: [PersonSearch] });
    fixture = TestBed.createComponent(PersonSearch);
    fixture.componentRef.setInput('inputId', 'leader-search');
    fixture.componentRef.setInput('label', 'Dirigente');
    root = fixture.nativeElement as HTMLElement;
    searches = [];
    selections = [];
    fixture.componentInstance.searchChange.subscribe((query) => searches.push(query));
    fixture.componentInstance.selectionChange.subscribe((option) => selections.push(option));
    fixture.detectChanges();
  });

  afterEach(() => vi.useRealTimers());

  function combobox(): HTMLInputElement {
    return root.querySelector<HTMLInputElement>('[role="combobox"]')!;
  }

  function options(): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>('[role="option"]'));
  }

  function byTestId(testId: string): HTMLElement | null {
    return root.querySelector(`[data-testid="${testId}"]`);
  }

  function type(text: string): void {
    combobox().value = text;
    combobox().dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  function press(key: string): void {
    combobox().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    fixture.detectChanges();
  }

  function showCandidates(candidates: readonly PersonSearchOption[]): void {
    fixture.componentRef.setInput('candidates', candidates);
    fixture.detectChanges();
  }

  it('asocia la etiqueta al campo de búsqueda', () => {
    expect(combobox().id).toBe('leader-search');
    expect(root.querySelector(`label[for="leader-search"]`)).not.toBeNull();
  });

  it('emite la búsqueda sin espacios en los extremos tras la pausa al escribir', () => {
    type(' 654');
    type(' 6543 ');
    expect(searches).toEqual([]);

    vi.advanceTimersByTime(300);

    expect(searches).toEqual(['6543']);
  });

  it('con menos caracteres que el mínimo muestra la ayuda y no abre la lista', () => {
    type('65');
    vi.advanceTimersByTime(300);
    fixture.detectChanges();

    expect(byTestId('person-search-hint')).not.toBeNull();
    expect(combobox().getAttribute('aria-expanded')).toBe('false');
    expect(root.querySelector('[role="listbox"]')).toBeNull();
  });

  it('lista los candidatos con su Carnet de Identidad y texto secundario', () => {
    type('6543');
    vi.advanceTimersByTime(300);
    showCandidates([ANA, LUIS]);

    expect(combobox().getAttribute('aria-expanded')).toBe('true');
    expect(options()).toHaveLength(2);
    expect(options()[0]!.textContent).toContain(ANA.ci);
    expect(options()[0]!.textContent).toContain(ANA.secondaryText);
  });

  it('al navegar con flechas mantiene visible la opción activa', () => {
    const scrolled: { id: string; options: unknown }[] = [];
    const proto = HTMLElement.prototype;
    const original = proto.scrollIntoView;
    proto.scrollIntoView = function (this: HTMLElement, options?: unknown) {
      scrolled.push({ id: this.id, options });
    };
    try {
      type('6543');
      vi.advanceTimersByTime(300);
      showCandidates([ANA, LUIS]);
      expect(scrolled).toEqual([]);

      press('ArrowDown');
      press('ArrowDown');
      expect(scrolled).toEqual([
        { id: options()[0]!.id, options: { block: 'nearest' } },
        { id: options()[1]!.id, options: { block: 'nearest' } },
      ]);
    } finally {
      proto.scrollIntoView = original;
    }
  });

  it('al pulsar un candidato lo emite y cierra la lista', () => {
    type('6543');
    vi.advanceTimersByTime(300);
    showCandidates([ANA, LUIS]);

    options()[1]!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();

    expect(selections).toEqual([LUIS]);
    expect(root.querySelector('[role="listbox"]')).toBeNull();
  });

  it('se navega con las flechas y se elige con Enter', () => {
    type('6543');
    vi.advanceTimersByTime(300);
    showCandidates([ANA, LUIS]);

    press('ArrowDown');
    press('ArrowDown');
    expect(combobox().getAttribute('aria-activedescendant')).toBe(options()[1]!.id);
    expect(options()[1]!.getAttribute('aria-selected')).toBe('true');

    press('Enter');

    expect(selections).toEqual([LUIS]);
  });

  it('Escape cierra la lista sin elegir', () => {
    type('6543');
    vi.advanceTimersByTime(300);
    showCandidates([ANA]);

    press('Escape');

    expect(root.querySelector('[role="listbox"]')).toBeNull();
    expect(selections).toEqual([]);
  });

  it('mientras busca anuncia la búsqueda en curso', () => {
    type('6543');
    vi.advanceTimersByTime(300);
    fixture.componentRef.setInput('searching', true);
    fixture.detectChanges();

    expect(byTestId('person-search-searching')).not.toBeNull();
    expect(options()).toHaveLength(0);
  });

  it('sin coincidencias para la búsqueda emitida lo indica', () => {
    type('9999');
    vi.advanceTimersByTime(300);
    fixture.detectChanges();

    expect(byTestId('person-search-no-results')).not.toBeNull();
  });

  it('no indica falta de coincidencias antes de emitir la búsqueda', () => {
    type('9999');

    expect(byTestId('person-search-no-results')).toBeNull();
  });

  it('muestra el error de búsqueda como alerta', () => {
    type('6543');
    vi.advanceTimersByTime(300);
    fixture.componentRef.setInput('searchError', 'Falló la búsqueda');
    fixture.detectChanges();

    expect(root.querySelector('[role="alert"]')).not.toBeNull();
    expect(byTestId('person-search-no-results')).toBeNull();
  });

  it('con minLength 0 abre la lista al enfocar, sin escribir', () => {
    fixture.componentRef.setInput('minLength', 0);
    showCandidates([ANA, LUIS]);

    combobox().dispatchEvent(new Event('focus'));
    fixture.detectChanges();

    expect(options()).toHaveLength(2);
  });

  it('muestra el Carnet de Identidad solo si el candidato lo trae', () => {
    fixture.componentRef.setInput('minLength', 0);
    showCandidates([ANA, SIN_CI]);
    combobox().dispatchEvent(new Event('focus'));
    fixture.detectChanges();

    const withCi = options().map(
      (option) => option.querySelector('[data-testid="person-search-ci"]') !== null,
    );
    expect(withCi).toEqual([true, false]);
  });

  it('con minLength 0 y sin candidatos lo indica al enfocar', () => {
    fixture.componentRef.setInput('minLength', 0);
    combobox().dispatchEvent(new Event('focus'));
    fixture.detectChanges();

    expect(byTestId('person-search-no-results')).not.toBeNull();
  });

  describe('al escribir otra consulta', () => {
    beforeEach(() => {
      type('6543');
      vi.advanceTimersByTime(300);
      showCandidates([ANA, LUIS]);
    });

    it('retira los candidatos anteriores antes de emitir la nueva', () => {
      type('Eva');

      expect(options()).toHaveLength(0);
      expect(byTestId('person-search-no-results')).toBeNull();
      expect(byTestId('person-search-searching')).not.toBeNull();
    });

    it('no elige con el teclado un candidato anterior', () => {
      type('Eva');
      press('ArrowDown');
      press('Enter');
      press('ArrowUp');
      press('Enter');

      expect(combobox().getAttribute('aria-activedescendant')).toBeNull();
      expect(selections).toEqual([]);
    });

    it('ofrece y permite elegir los candidatos de la nueva consulta', () => {
      type('Eva');
      vi.advanceTimersByTime(300);
      showCandidates([SIN_CI]);
      press('ArrowDown');
      press('Enter');

      expect(searches).toEqual(['6543', 'Eva']);
      expect(selections).toEqual([SIN_CI]);
    });

    it('borrar el texto cierra la lista y avisa al padre', () => {
      type('');
      vi.advanceTimersByTime(300);
      fixture.detectChanges();
      press('ArrowDown');
      press('Enter');

      expect(options()).toHaveLength(0);
      expect(searches).toEqual(['6543', '']);
      expect(selections).toEqual([]);
    });
  });

  it('tras elegir, volver a pulsar el campo sin que pierda el foco abre la lista', () => {
    fixture.componentRef.setInput('minLength', 0);
    showCandidates([ANA, LUIS]);
    combobox().dispatchEvent(new Event('focus'));
    fixture.detectChanges();
    options()[0]!.click();
    fixture.detectChanges();
    expect(options()).toHaveLength(0);

    combobox().click();
    fixture.detectChanges();

    expect(options()).toHaveLength(2);
  });

  it('con error, el campo queda inválido y descrito por la ayuda y el error', () => {
    const describedBy = () => combobox().getAttribute('aria-describedby')!.split(' ');
    expect(combobox().hasAttribute('aria-invalid')).toBe(false);
    expect(describedBy()).toHaveLength(1);

    fixture.componentRef.setInput('searchError', 'Falló la búsqueda');
    fixture.detectChanges();

    expect(combobox().getAttribute('aria-invalid')).toBe('true');
    expect(describedBy()).toHaveLength(2);
    expect(describedBy()).toContain(root.querySelector('[role="alert"]')!.id);
  });
});
