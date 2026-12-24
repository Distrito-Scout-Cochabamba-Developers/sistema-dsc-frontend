import { TestBed } from '@angular/core/testing';

import type { SpecialtyRequirement } from '../../specialty.models';
import { RequirementItem } from './requirement-item';

function render(requirement: SpecialtyRequirement) {
  const fixture = TestBed.createComponent(RequirementItem);
  fixture.componentRef.setInput('requirement', requirement);
  fixture.componentRef.setInput('position', 3);
  fixture.detectChanges();
  const find = (id: string) =>
    (fixture.nativeElement as HTMLElement).querySelector(`[data-testid="${id}"]`);
  return { find };
}

describe('RequirementItem', () => {
  it('resalta la indicación de seguridad sin alterar el texto del manual', () => {
    const text = 'Monto una carpa bajo la supervisión de un adulto, si es posible.';
    const { find } = render({
      id: 'montar-carpa',
      text,
      safetyExcerpt: 'bajo la supervisión de un adulto',
    });
    expect(find('requirement-safety')?.textContent).toBe('bajo la supervisión de un adulto');
    expect(find('requirement-text')?.textContent?.trim()).toBe(text);
  });

  it('separa la aclaración de una omisión del texto original', () => {
    const { find } = render({
      id: 'robot-que-responde',
      text: 'Construyo un robot que responda',
      omissionNote: 'El original termina aquí.',
    });
    expect(find('requirement-text')?.textContent?.trim()).toBe('Construyo un robot que responda');
    expect(find('requirement-omission')?.textContent?.trim()).toBe('El original termina aquí.');
    expect(find('requirement-safety')).toBeNull();
  });
});
