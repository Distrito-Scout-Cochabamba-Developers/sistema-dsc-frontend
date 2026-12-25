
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
import { ModuleCard } from '../../../../shared/components/module-card/module-card';
import { ModuleDetailCard } from '../../../../shared/components/module-card/module-detail-card';
import type { ModuleProgramming } from '../../../../shared/components/module-card/module-programming';

@Component({
  selector: 'app-ui-elements',
  standalone: true,
  imports: [
    BadgeComponent,
    AvatarComponent,
    CardComponent,
    ButtonComponent,
    AuditTimelineComponent,
    ModuleCard,
    ModuleDetailCard,
  ],
  templateUrl: './ui-elements.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UIElementsComponent {
  readonly programming: ModuleProgramming = {
    id: 1,
    moduleCode: '1',
    moduleName: 'Primeros auxilios',
    lines: [
      { code: 'GI', name: 'Gestión Institucional' },
      { code: 'PJ', name: 'Programa de Jóvenes' },
    ],
    mandatoryLevels: [{ code: 'IM I-II', name: 'Insignia de Madera I-II' }],
    startsAt: '2099-01-09T20:00:00-04:00',
    endsAt: '2099-01-09T21:30:00-04:00',
    location: 'Casa Distrital Cochabamba',
    status: 'OPEN',
    enrolledCount: 8,
    remainingSeats: 12,
    isEnrolled: false,
    isEnrollmentOpen: true,
    instructor: {
      type: 'INTERNAL',
      fullName: 'Daniel Vargas',
      phone: null,
      institution: null,
      personId: 1,
      userId: 1,
    },
  };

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
