import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { TitleStrategy, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import {
  DEFAULT_PAGE_TITLE,
  PageTitleStrategy,
  TITLE_SET_BY_PAGE,
} from './page-title.strategy';

@Component({ template: '' })
class BlankPage {}

@Component({ template: '' })
class SelfTitledPage {
  constructor() {
    inject(Title).setTitle('Propio');
  }
}

describe('PageTitleStrategy', () => {
  it('usa el título de la ruta, el de la página o el general, nunca el anterior', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'con-titulo', title: 'De la ruta', component: BlankPage },
          { path: 'sin-titulo', component: BlankPage },
          { path: 'propio', title: TITLE_SET_BY_PAGE, component: SelfTitledPage },
        ]),
        { provide: TitleStrategy, useExisting: PageTitleStrategy },
      ],
    });
    const harness = await RouterTestingHarness.create();
    const titleAt = async (url: string) => {
      await harness.navigateByUrl(url);
      return document.title;
    };

    expect(await titleAt('/con-titulo')).toBe('De la ruta');
    expect(await titleAt('/sin-titulo')).toBe(DEFAULT_PAGE_TITLE);
    expect(await titleAt('/propio')).toBe('Propio');
    expect(await titleAt('/propio?q=1')).toBe('Propio');
    expect(await titleAt('/sin-titulo')).toBe(DEFAULT_PAGE_TITLE);
  });
});
