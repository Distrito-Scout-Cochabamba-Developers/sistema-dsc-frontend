import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import type { TrainingModuleApiDto } from '@core/models/attendance-api.models';
import { pressEnter, pressEscape } from '@shared/components/overlays/dialog/dialog.testing';

import type { WriteTrainingModuleDto } from '../training-catalog.models';
import { TrainingCatalogFormModal } from './training-catalog-form-modal';

const LINES = [
  { id: 1, code: 'PJ', name: 'Programa de Jóvenes', description: null },
  { id: 2, code: 'GI', name: 'Gestión Institucional', description: null },
];

const MODULE: TrainingModuleApiDto = {
  id: 7,
  name: 'Campismo',
  description: 'Vida al aire libre',
  trainingLines: [LINES[1]!],
};

@Component({
  imports: [TrainingCatalogFormModal],
  template: `
    <app-training-catalog-form-modal
      [open]="open()"
      [module]="module()"
      [trainingLines]="lines"
      [saveError]="error()"
      [submitting]="submitting()"
      (closed)="onClosed()"
      (saved)="onSaved($event)"
    />
  `,
})
class Host {
  readonly lines = LINES;
  readonly open = signal(true);
  readonly module = signal<TrainingModuleApiDto | null>(null);
  readonly error = signal('');
  readonly submitting = signal(false);
  readonly saved: WriteTrainingModuleDto[] = [];
  closed = 0;

  onClosed(): void {
    this.closed++;
    this.open.set(false);
  }

  onSaved(draft: WriteTrainingModuleDto): void {
    this.saved.push(draft);
    this.submitting.set(true);
  }
}

async function setup(module: TrainingModuleApiDto | null = null) {
  const fixture = TestBed.createComponent(Host);
  const root = fixture.nativeElement as HTMLElement;
  // Fuera del documento, un botón no envía su formulario.
  document.body.append(root);
  const host = fixture.componentInstance;
  host.module.set(module);
  await fixture.whenStable();
  const dialog = root.querySelector('dialog')!;
  const run = async (action: () => void) => {
    action();
    await fixture.whenStable();
  };
  const click = (selector: string) =>
    run(() => root.querySelector<HTMLElement>(selector)!.click());
  const name = () => root.querySelector<HTMLInputElement>('#catalog-name')!;
  const description = () => root.querySelector<HTMLTextAreaElement>('#catalog-description')!;
  const type = (field: HTMLInputElement | HTMLTextAreaElement, value: string) =>
    run(() => {
      field.value = value;
      field.dispatchEvent(new Event('input'));
    });
  const checks = () => [...root.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
  return { host, dialog, run, click, name, description, type, checks };
}

const CLOSE = '[data-testid="module-form-close"] button';
const SAVE = '[data-testid="module-form-save"] button';

describe('TrainingCatalogFormModal', () => {
  afterEach(() => document.body.replaceChildren());

  it('las acciones son hijas directas del pie, que las apila en móvil', async () => {
    const { dialog } = await setup();
    const actions = [...dialog.querySelectorAll('footer > app-button')];
    expect(actions.map((action) => action.getAttribute('data-testid'))).toEqual(['module-form-close', 'module-form-save']);
  });

  it('crea un módulo con los datos recortados y las líneas elegidas', async () => {
    const { host, name, description, type, checks, run, click } = await setup();
    await type(name(), '  Primeros auxilios ');
    await type(description(), ' Básico ');
    await run(() => checks()[0]!.click());
    await click(SAVE);
    await click(SAVE);
    expect(host.saved).toEqual([
      { name: 'Primeros auxilios', description: 'Básico', trainingLineCodes: ['PJ'] },
    ]);
  });

  it('al editar precarga los datos y Enter guarda una sola vez', async () => {
    const { host, name, description, checks, run } = await setup(MODULE);
    expect([name().value, description().value]).toEqual([MODULE.name, MODULE.description]);
    expect(checks().map(({ checked }) => checked)).toEqual([false, true]);

    await run(() => pressEnter(name()));
    await run(() => pressEnter(name()));
    expect(host.saved).toEqual([
      { name: MODULE.name, description: MODULE.description, trainingLineCodes: ['GI'] },
    ]);
  });

  it('no guarda sin nombre', async () => {
    const { host, name, type, click } = await setup(MODULE);
    for (const empty of ['', '   ']) {
      await type(name(), empty);
      await click(SAVE);
      expect(host.saved).toEqual([]);
    }
  });

  it('sin nombre marca el campo solo al intentar guardar, lo explica y le da el foco', async () => {
    const { name, type, run, click } = await setup();
    await run(() => name().dispatchEvent(new Event('blur')));
    expect(name().getAttribute('aria-invalid')).not.toBe('true');

    await click(SAVE);
    expect(name().getAttribute('aria-invalid')).toBe('true');
    const described = name().getAttribute('aria-describedby')!.split(' ');
    expect(described.some((id) => document.getElementById(id)?.textContent?.trim())).toBe(true);
    expect(document.activeElement).toBe(name());

    await type(name(), 'Campismo');
    expect(name().getAttribute('aria-invalid')).not.toBe('true');
  });

  it.each([['descartada', false], ['guardada', true]])(
    'un alta nueva empieza vacía tras otra %s',
    async (_case, save) => {
      const { host, name, description, checks, type, run, click } = await setup();
      await click(SAVE);
      await type(name(), 'Primeros auxilios');
      await type(description(), 'Básico');
      await run(() => checks()[0]!.click());
      await click(save ? SAVE : CLOSE);
      await run(() => {
        host.submitting.set(false);
        host.open.set(false);
      });
      await run(() => host.open.set(true));

      expect([name().value, description().value]).toEqual(['', '']);
      expect(checks().some(({ checked }) => checked)).toBe(false);
      expect(name().getAttribute('aria-invalid')).not.toBe('true');
    },
  );

  it('no guarda sin líneas de formación hasta elegir una', async () => {
    const { host, checks, run, click } = await setup(MODULE);
    await run(() => checks()[1]!.click());
    await click(SAVE);
    expect(host.saved).toEqual([]);

    await run(() => checks()[0]!.click());
    await click(SAVE);
    expect(host.saved).toHaveLength(1);
  });

  it('un rechazo conserva la ventana abierta y lo escrito, y permite reintentar', async () => {
    const { host, dialog, name, type, run, click } = await setup(MODULE);
    await type(name(), 'Campismo II');
    await click(SAVE);
    await run(() => {
      host.error.set('Ya existe.');
      host.submitting.set(false);
    });

    expect(dialog.open).toBe(true);
    expect(dialog.querySelector('[role="alert"]')!.textContent).toContain(host.error());
    expect(name().value).toBe('Campismo II');
    await click(SAVE);
    expect(host.saved).toHaveLength(2);
  });

  it('Cerrar descarta sin guardar', async () => {
    const { host, dialog, click } = await setup(MODULE);
    await click(CLOSE);
    expect([host.closed, host.saved.length, dialog.open]).toEqual([1, 0, false]);
  });

  it('Escape descarta sin guardar', async () => {
    const { host, dialog, run } = await setup(MODULE);
    await run(() => pressEscape(dialog));
    expect([host.closed, host.saved.length, dialog.open]).toEqual([1, 0, false]);
  });

  it('la X descarta sin guardar', async () => {
    const { host, click } = await setup(MODULE);
    await click('[data-testid="dialog-close"]');
    expect([host.closed, host.saved.length]).toEqual([1, 0]);
  });

  it('no se puede cerrar mientras guarda', async () => {
    const { host, dialog, run, click } = await setup(MODULE);
    await click(SAVE);
    await click(CLOSE);
    await run(() => pressEscape(dialog));
    expect(dialog.querySelector('[data-testid="dialog-close"]')).toBeNull();
    expect([host.closed, dialog.open]).toEqual([0, true]);
  });
});
