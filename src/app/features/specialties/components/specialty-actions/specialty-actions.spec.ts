import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { publicUrl } from '@core/utils/public-url.utils';

import { SPECIALTIES_ROUTES } from '../../specialties.routes';

const PUBLIC_URL = publicUrl('/especialidades/lobatos/fotografo');

type Share = (data: ShareData) => Promise<void>;
type WriteText = (text: string) => Promise<void>;

function setBrowser(name: 'share' | 'clipboard', value: unknown): void {
  Object.defineProperty(navigator, name, { configurable: true, value });
}

/** Abre Fotógrafo de Lobatos con un filtro en la dirección y una marca puesta. */
async function open({ share, writeText }: { share?: Share; writeText?: WriteText | undefined }) {
  setBrowser('share', share);
  setBrowser('clipboard', writeText && { writeText });
  TestBed.configureTestingModule({
    providers: [provideRouter(SPECIALTIES_ROUTES, withComponentInputBinding())],
  });
  const harness = await RouterTestingHarness.create();
  const find = <T extends HTMLElement>(selector: string) =>
    harness.routeNativeElement!.querySelector<T>(selector);

  async function go(url: string): Promise<void> {
    await harness.navigateByUrl(url);
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(find('[data-testid="copy-link"]')).not.toBeNull();
    });
  }
  await go('/lobatos/fotografo?buscar=foto#marcas');
  find<HTMLInputElement>('[data-testid="requirement-mark"]')!.click();

  return {
    go,
    find,
    press: async (id: string) => {
      find(`[data-testid="${id}"] button`)!.click();
      await harness.fixture.whenStable();
    },
    manualLink: () =>
      find('dialog[open] [data-testid="manual-link"]')?.querySelector('input') ?? null,
    toasts: () =>
      TestBed.inject(NotificationToastService)
        .toasts()
        .map(({ kind }) => kind),
  };
}

describe('SpecialtyActions', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'share');
    Reflect.deleteProperty(navigator, 'clipboard');
  });

  it('comparte solo la dirección pública, sin filtros ni marcas', async () => {
    const share = vi.fn<Share>().mockResolvedValue();
    const page = await open({ share });
    await page.press('share');
    expect(share.mock.calls).toEqual([[{ url: PUBLIC_URL }]]);
    expect(page.manualLink()).toBeNull();
  });

  it.each(['AbortError', 'InvalidStateError'])(
    'deja la ficha como estaba si el selector termina con %s',
    async (name) => {
      const page = await open({ share: () => Promise.reject(new DOMException('', name)) });
      await page.press('share');
      expect(page.manualLink()).toBeNull();
      expect(page.toasts()).toEqual([]);
    },
  );

  it('ofrece la dirección para copiarla a mano si el selector falla', async () => {
    const page = await open({
      share: () => Promise.reject(new DOMException('', 'NotAllowedError')),
    });
    await page.press('share');
    expect(page.manualLink()?.value).toBe(PUBLIC_URL);
  });

  it('sin selector del dispositivo no ofrece compartir, pero sí copiar', async () => {
    const writeText = vi.fn<WriteText>().mockResolvedValue();
    const page = await open({ writeText });
    expect(page.find('[data-testid="share"]')).toBeNull();
    await page.press('copy-link');
    expect(writeText.mock.calls).toEqual([[PUBLIC_URL]]);
    expect(page.toasts()).toEqual(['success']);
    expect(page.manualLink()).toBeNull();
  });

  it.each<[string, WriteText | undefined]>([
    ['bloqueado', () => Promise.reject(new DOMException('', 'NotAllowedError'))],
    ['ausente por un contexto no seguro', undefined],
  ])('con el portapapeles %s ofrece la dirección ya seleccionada', async (_, writeText) => {
    const page = await open({ writeText });
    await page.press('copy-link');
    const field = page.manualLink()!;
    expect(field.value).toBe(PUBLIC_URL);
    expect(document.activeElement).toBe(field);
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, PUBLIC_URL.length]);
    expect(page.toasts()).toEqual([]);
  });

  it('al pasar a otra ficha cierra la copia manual y copia la dirección nueva', async () => {
    const page = await open({});
    await page.press('copy-link');
    await page.go('/exploradores/fotografo');
    expect(page.manualLink()).toBeNull();
    await page.press('copy-link');
    expect(page.manualLink()?.value).toBe(publicUrl('/especialidades/exploradores/fotografo'));
  });
});
