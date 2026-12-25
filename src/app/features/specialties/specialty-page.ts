import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  resource,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';

import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import { StateCard } from '@shared/components/state-card';

import { BackLink } from './components/back-link/back-link';
import { PrerequisiteNotice } from './components/prerequisite-notice/prerequisite-notice';
import { RelatedSpecialties } from './components/related-specialties/related-specialties';
import { SpecialtyActions } from './components/specialty-actions/specialty-actions';
import { SpecialtyChecklist } from './components/specialty-checklist/specialty-checklist';
import { SpecialtyHeader } from './components/specialty-header/specialty-header';
import { SpecialtyPrint } from './components/specialty-print/specialty-print';
import { SpecialtyCatalogService, findPrerequisites } from './services/specialty-catalog.service';
import { branchPath } from './services/specialty-urls';
import {
  type SpecialtyLink,
  continuityExit,
  findBranch,
  resolveSpecialtyLink,
} from './specialty-continuity';
import { branchTitle, retiredTitle, specialtyTitle } from './specialty-previews';

/**
 * Ficha pública de una especialidad (`/especialidades/:rama/:slug`).
 *
 * @remarks
 * Solo busca en el catálogo de la rama de la URL: una homónima de otra rama no cuenta como resultado.
 * Una dirección anterior se sustituye en el historial por la vigente.
 */
@Component({
  selector: 'app-specialty-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BackLink,
    EmptyStateComponent,
    PrerequisiteNotice,
    RelatedSpecialties,
    SkeletonComponent,
    SpecialtyActions,
    SpecialtyChecklist,
    SpecialtyHeader,
    SpecialtyPrint,
    StateCard,
  ],
  host: {
    class: 'mx-auto block w-full max-w-3xl px-4 py-6 md:px-8 md:py-10 print:max-w-none print:p-0',
  },
  templateUrl: './specialty-page.html',
})
export class SpecialtyPage {
  private readonly specialtyCatalog = inject(SpecialtyCatalogService);

  /** Segmento de rama de la URL. */
  readonly rama = input.required<string>();

  /** Segmento de especialidad de la URL. */
  readonly slug = input.required<string>();

  protected readonly branchPath = branchPath;

  protected readonly branch = computed(() => findBranch(this.rama()));

  protected readonly catalog = resource({
    params: () => this.branch()?.code,
    loader: ({ params }) => this.specialtyCatalog.loadBranch(params),
  });

  private readonly resolution = computed<SpecialtyLink>(() => {
    const branch = this.branch();
    if (!branch) return { kind: 'unknown', hasGallery: false };
    if (!this.catalog.hasValue()) return { kind: 'unknown', branch, hasGallery: false };
    return resolveSpecialtyLink(this.catalog.value(), this.slug());
  });

  protected readonly view = computed(() => {
    const current = this.resolution();
    if (current.kind === 'active') {
      return {
        ...current,
        prerequisites: findPrerequisites(this.catalog.value()!, current.specialty),
      };
    }
    if (current.kind === 'retired') {
      return { ...current, exit: continuityExit(current) };
    }
    if (current.kind === 'alias') {
      return current;
    }
    return { ...current, exit: continuityExit(current) };
  });

  constructor() {
    const title = inject(Title);
    const router = inject(Router);
    effect(() => {
      if (this.catalog.isLoading()) return;
      const current = this.resolution();
      if (current.kind === 'alias') return;
      if (current.kind === 'active') {
        title.setTitle(specialtyTitle(current.specialty, current.branch));
      } else if (current.kind === 'retired') {
        title.setTitle(retiredTitle(current.specialty, current.branch));
      } else {
        title.setTitle(branchTitle(current.hasGallery ? current.branch : undefined));
      }
    });
    effect(() => {
      if (this.catalog.isLoading()) return;
      const current = this.resolution();
      if (current.kind !== 'alias') return;
      void router.navigate(['/especialidades', current.branch.slug, current.targetSlug], {
        replaceUrl: true,
        queryParamsHandling: 'preserve',
        preserveFragment: true,
      });
    });
  }
}
