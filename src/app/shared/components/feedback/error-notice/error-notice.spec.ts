import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { ErrorNotice } from './error-notice';

@Component({
  imports: [ErrorNotice],
  template: `
    @if (error()) {
      <app-error-notice>{{ error() }}</app-error-notice>
    }
  `,
})
class HostComponent {
  readonly error = signal('');
}

describe('ErrorNotice', () => {
  const original = Element.prototype.scrollIntoView;
  const scrolled: Element[] = [];

  beforeEach(() => {
    scrolled.length = 0;
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this);
    };
  });

  afterEach(() => {
    Element.prototype.scrollIntoView = original;
  });

  it('al aparecer se anuncia como alerta y se desplaza hasta quedar a la vista', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    expect(scrolled).toEqual([]);

    fixture.componentInstance.error.set('No se pudo guardar.');
    await fixture.whenStable();

    const notice = (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]');
    expect(notice).not.toBeNull();
    expect(scrolled).toEqual([notice]);
  });
});
