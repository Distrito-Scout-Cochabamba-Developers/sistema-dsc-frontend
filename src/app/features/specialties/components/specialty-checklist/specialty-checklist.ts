import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';

import { SpecialtyProgressService } from '../../services/specialty-progress.service';
import type { Specialty } from '../../specialty.models';
import { CompletionMessage } from '../completion-message/completion-message';
import { LeaderInvitation } from '../leader-invitation/leader-invitation';
import { ProgressSummary } from '../progress-summary/progress-summary';
import { RequirementList, type RequirementMarkChange } from '../requirement-list/requirement-list';
import { RequirementsUpdateNotice } from '../requirements-update-notice/requirements-update-notice';

/**
 * Requisitos de una ficha con las marcas personales del beneficiario: marcar, ver el avance,
 * celebrar al completar, reiniciar con confirmación y avisar si los requisitos cambiaron.
 */
@Component({
  selector: 'app-specialty-checklist',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    CompletionMessage,
    DialogComponent,
    LeaderInvitation,
    ProgressSummary,
    RequirementList,
    RequirementsUpdateNotice,
  ],
  host: { class: 'flex flex-col gap-6 md:gap-8 print:block' },
  templateUrl: './specialty-checklist.html',
})
export class SpecialtyChecklist {
  private readonly progress = inject(SpecialtyProgressService);
  private readonly injector = inject(Injector);

  readonly specialty = input.required<Specialty>();

  protected readonly markedIds = computed(() => this.progress.markedIds(this.specialty()));
  protected readonly summary = computed(() => this.progress.summary(this.specialty()));
  protected readonly temporary = computed(() => this.progress.isTemporary(this.specialty()));
  protected readonly update = computed(() => this.progress.pendingUpdate(this.specialty()));

  /** El beneficiario acaba de poner la última marca; no se repite al recargar. */
  protected readonly celebrate = linkedSignal({ source: this.specialty, computation: () => false });

  protected readonly confirmingReset = linkedSignal({
    source: this.specialty,
    computation: () => false,
  });

  private readonly summaryView = viewChild.required(ProgressSummary);

  protected mark({ requirementId, marked, source }: RequirementMarkChange): void {
    this.progress.setMark(this.specialty(), requirementId, marked);
    this.celebrate.set(marked && this.summary().state === 'all-marked');
    if (marked) {
      afterNextRender(() => this.summaryView().sew(source), { injector: this.injector });
    }
  }

  protected reset(): void {
    this.progress.reset(this.specialty());
    this.confirmingReset.set(false);
    this.focusSummary();
  }

  protected acknowledgeUpdate(): void {
    this.progress.acknowledgeUpdate(this.specialty());
    this.focusSummary();
  }

  /** El botón pulsado desaparece: sin esto el foco se perdería. */
  private focusSummary(): void {
    afterNextRender(() => this.summaryView().focus(), { injector: this.injector });
  }
}
