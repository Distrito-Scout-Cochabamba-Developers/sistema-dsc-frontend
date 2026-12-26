import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { ProfileMenu } from './profile-menu';

/** Página vacía para las rutas de prueba. */
@Component({ template: '' })
class BlankPage {}

describe('ProfileMenu', () => {
  let fixture: ComponentFixture<ProfileMenu>;
  let root: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', component: BlankPage }])],
    });
    await render();
  });

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(ProfileMenu);
    root = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const trigger = () =>
    root.querySelector<HTMLButtonElement>('[data-testid="profile-menu-trigger"]')!;
  const panel = () => root.querySelector<HTMLElement>('[data-testid="profile-menu-panel"]');
  const links = () =>
    Array.from(root.querySelectorAll<HTMLAnchorElement>('[data-testid="profile-menu-link"]'));

  async function toggle(): Promise<void> {
    trigger().click();
    await fixture.whenStable();
  }

  async function goTo(url: string): Promise<void> {
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
  }

  it('el botón abre y cierra el panel y anuncia su estado', async () => {
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(trigger().getAttribute('aria-label')).toBeTruthy();
    expect(panel()).toBeNull();

    await toggle();
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(trigger().getAttribute('aria-controls')).toBe(panel()!.id);

    await toggle();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(panel()).toBeNull();
  });

  it('enlaza a las páginas personales en orden alfabético', async () => {
    await toggle();

    const labels = links().map((link) => link.textContent!.trim());
    expect(labels).toEqual([...labels].sort(new Intl.Collator('es').compare));
    expect(links().map((link) => link.getAttribute('href'))).toEqual([
      '/formacion/cuadernillo',
      '/perfil/historial',
      '/formacion/historial',
    ]);
  });

  it('Escape lo cierra y devuelve el foco al botón', async () => {
    await toggle();
    links()[0]!.focus();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();

    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('se cierra al hacer clic fuera, pero no dentro', async () => {
    await toggle();

    panel()!.click();
    await fixture.whenStable();
    expect(panel()).not.toBeNull();

    document.body.click();
    await fixture.whenStable();
    expect(panel()).toBeNull();
  });

  it('se cierra al navegar y al elegir la página ya abierta', async () => {
    await toggle();
    await goTo('/formacion/historial');
    expect(panel()).toBeNull();

    await toggle();
    links()
      .find((link) => link.getAttribute('href') === '/formacion/historial')!
      .click();
    await fixture.whenStable();
    expect(panel()).toBeNull();
  });

  it.each([
    ['/formacion/cuadernillo', '/formacion/cuadernillo'],
    ['/perfil/historial?pagina=2', '/perfil/historial'],
    ['/formacion/historial', '/formacion/historial'],
    // Los envíos de un cuadernillo también los abren el asesor y el revisor.
    ['/formacion/cuadernillo/5/envios', null],
    ['/calendario', null],
  ])('en %s marca como página actual: %s', async (url, current) => {
    await goTo(url);
    await toggle();

    const marked = links().filter((link) => link.getAttribute('aria-current') === 'page');
    expect(marked.map((link) => link.getAttribute('href'))).toEqual(current ? [current] : []);
    expect(trigger().getAttribute('aria-current')).toBe(current ? 'true' : null);
  });

  it('cerrar sesión cierra el panel, conserva el foco y avisa al padre', async () => {
    const signOut = vi.fn();
    fixture.componentInstance.signOut.subscribe(signOut);
    await toggle();

    root.querySelector<HTMLButtonElement>('[data-testid="logout"]')!.click();
    await fixture.whenStable();

    expect(signOut).toHaveBeenCalledOnce();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });
});
