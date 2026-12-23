import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  input,
  output,
} from '@angular/core';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import { BadgeComponent } from '@shared/components/ui-elements/badge/badge.component';
import { StatusBadge } from '@shared/components/ui-elements/status-badge/status-badge';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';
import { formatFileSize } from '@shared/utils/file-size';

import type { SubmissionDto, SubmissionFileDto } from '../../booklet.models';
import { SUBMISSION_FILE_KIND_LABELS, submissionTitle } from '../../submission-guide';
import { ModuleCheckSummary } from '../module-check-summary/module-check-summary';

/** Versiones de los envíos, de la más reciente a la más antigua, con archivos y observaciones (presentational). */
@Component({
  selector: 'app-submission-history',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BadgeComponent,
    ButtonComponent,
    DscDatePipe,
    EmptyStateComponent,
    ModuleCheckSummary,
    StatusBadge,
  ],
  host: { class: 'block' },
  templateUrl: './submission-history.html',
})
export class SubmissionHistory {
  /** Todas las versiones de los envíos. */
  readonly submissions = input.required<readonly SubmissionDto[]>();

  /** Envío a destacar y llevar a la vista. */
  readonly highlightedId = input<number | null>(null);

  /** Archivo que se está descargando (`fileId`). */
  readonly downloadingFileId = input<number | null>(null);

  /** El usuario pidió descargar un archivo. */
  readonly download = output<SubmissionFileDto>();

  protected readonly sorted = computed(() =>
    [...this.submissions()].sort((a, b) => b.number - a.number || b.version - a.version),
  );

  /** Envío destacado que ya está en la lista. */
  private readonly visibleHighlight = computed(
    () => this.submissions().find(({ id }) => id === this.highlightedId())?.id ?? null,
  );

  protected readonly title = submissionTitle;
  protected readonly formatSize = formatFileSize;
  protected readonly kindLabels = SUBMISSION_FILE_KIND_LABELS;

  /** Cuenta cuántos archivos de la versión tienen una observación no vacía. */
  protected observationCount(submission: SubmissionDto): number {
    return submission.files.filter((file) => Boolean(file.observation?.trim())).length;
  }

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect(() => {
      const id = this.visibleHighlight();
      if (id !== null) {
        // jsdom no implementa `scrollIntoView()`.
        host.querySelector(`[data-submission-id="${id}"]`)?.scrollIntoView?.({ block: 'start' });
      }
    });
  }
}
