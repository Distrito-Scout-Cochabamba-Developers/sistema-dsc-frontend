
import {
  ChangeDetectionStrategy,
  Component
} from '@angular/core';

import { BadgeComponent } from
  '../../../../shared/components/ui-elements/badge/badge.component';

import { AvatarComponent } from
  '../../../../shared/components/ui-elements/avatar/avatar.component';

import { CardComponent } from
  '../../../../shared/components/ui-elements/card/card.component';

import { ButtonComponent } from
  '../../../../shared/components/buttons/button/button.component';

import {
  AuditTimelineComponent,
  type AuditTimelineEvent
} from '../../../../shared/components/ui-elements/audit-timeline/audit-timeline.component';

@Component({
  selector: 'app-ui-elements',
  standalone: true,
  imports: [
    BadgeComponent,
    AvatarComponent,
    CardComponent,
    ButtonComponent,
    AuditTimelineComponent
  ],
  templateUrl: './ui-elements.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UIElementsComponent {
  readonly members = [
    { initials: 'AV', name: 'Alejandro Vargas', status: 'online' as const },
    { initials: 'CM', name: 'Constanza Miranda', status: 'away' as const },
    { initials: 'JR', name: 'Juan Rodríguez', status: 'busy' as const },
    { initials: 'ML', name: 'María López', status: 'offline' as const }
  ];

  readonly auditEvents: readonly AuditTimelineEvent[] = [
    {
      id: 1,
      at: '2026-12-01T14:00:00Z',
      actor: 'María Rojas',
      action: 'Luis Choque',
      before: 'Ausente',
      after: 'Presente',
      reason: 'Firmó la planilla en papel'
    },
    {
      id: 2,
      at: '2026-12-05T13:20:00Z',
      actor: 'Carlos Vargas',
      action: 'Ana Quispe',
      before: 'Presente',
      after: 'Ausente'
    },
    {
      id: 3,
      at: '2026-12-03T09:00:00Z',
      actor: 'María Rojas',
      action: 'Vínculo de asesoría creado',
      after: 'Asesor: Ana Quispe'
    }
  ];
}
