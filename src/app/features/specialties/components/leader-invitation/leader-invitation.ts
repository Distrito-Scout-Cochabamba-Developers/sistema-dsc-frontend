import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Invitación a conversar con el dirigente antes de comenzar (presentational). */
@Component({
  selector: 'app-leader-invitation',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <aside
      data-testid="leader-invitation"
      class="rounded-xl border border-dsc-primary/30 bg-dsc-soft p-5 text-dsc-navy"
      aria-labelledby="para-comenzar"
    >
      <h2 id="para-comenzar" class="text-lg font-bold">¿Quieres comenzar?</h2>
      <p class="mt-1 text-body">
        Conversa con tu dirigente. Juntos pueden decidir por dónde empezar y revisar lo que ya
        hiciste.
      </p>
    </aside>
  `,
})
export class LeaderInvitation {}
