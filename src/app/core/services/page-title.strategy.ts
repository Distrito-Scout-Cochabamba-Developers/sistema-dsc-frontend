import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { type RouterStateSnapshot, TitleStrategy } from '@angular/router';

/** Título de las páginas cuya ruta no declara uno. */
export const DEFAULT_PAGE_TITLE = 'Sistema DSC';

/** `title` de una ruta cuya página pone el título al tener sus datos; hasta entonces sigue el anterior. */
export const TITLE_SET_BY_PAGE = '';

/** Pone el título de la ruta o el general, para que nunca quede el de la página anterior. */
@Injectable({ providedIn: 'root' })
export class PageTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const title = this.buildTitle(snapshot) ?? DEFAULT_PAGE_TITLE;
    if (title !== TITLE_SET_BY_PAGE) this.title.setTitle(title);
  }
}
