import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowRight, lucideChevronRight } from '@ng-icons/lucide';

import { CURRICULUM_CONFIG_ROLES, TRAINING_CATALOG_ROLES } from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';
import { refreshableResource } from '@core/utils/refreshable-resource';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import { SubmissionStepper } from '@shared/components/indicators/submission-stepper/submission-stepper';
import { SummaryList, type SummaryItem } from '@shared/components/summary-list';
import { StatusBadge } from '@shared/components/ui-elements/status-badge/status-badge';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';
import { countModules } from '@shared/utils/count-modules';

import { homeSteps, isClosed, openBooklets } from '../../home-step';
import type { HomeBooklet } from '../../home.models';
import { HomeService } from '../../services/home.service';
import { ModuleEnrollment } from '../module-enrollment/module-enrollment';
import { SpecialtiesCard } from '../specialties-card/specialties-card';

/** Acceso a una herramienta de gestión. */
interface ManagementLink {
  readonly path: string;
  readonly title: string;
  readonly description: string;
}

/**
 * Portada con sesión: lo que sigue, la inscripción a los próximos módulos, los pendientes, los
 * cuadernillos y la formación de la persona.
 *
 * @remarks
 * Cada bloque carga y falla por separado, para que un error no oculte el resto.
 */
@Component({
  selector: 'app-personal-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    DscDatePipe,
    ModuleEnrollment,
    NgIcon,
    RouterLink,
    SkeletonComponent,
    SpecialtiesCard,
    StatusBadge,
    SubmissionStepper,
    SummaryList,
  ],
  providers: [provideIcons({ lucideArrowRight, lucideChevronRight })],
  host: { class: 'block' },
  templateUrl: './personal-home.html',
})
export class PersonalHome {
  private readonly service = inject(HomeService);
  private readonly auth = inject(AuthSessionService);

  protected readonly booklets = refreshableResource({ stream: () => this.service.getMyBooklets() });
  protected readonly history = refreshableResource({ stream: () => this.service.getMyHistory() });
  protected readonly tasks = refreshableResource({ stream: () => this.service.getTasks() });

  private readonly myBooklets = computed(() =>
    this.booklets.hasValue() ? this.booklets.value() : null,
  );
  private readonly allTasks = computed(() => (this.tasks.hasValue() ? this.tasks.value() : []));

  protected readonly myHistory = computed(() =>
    this.history.hasValue() ? this.history.value() : null,
  );

  protected readonly greeting = computed(() => {
    const name = this.history.isLoading()
      ? null
      : (this.myHistory()?.leader.fullName ?? this.auth.currentUser()?.displayName);
    return name ? `Hola, ${name}` : 'Hola';
  });

  /** Lo que sigue; varios pasos solo si hay varios cuadernillos abiertos. */
  protected readonly steps = computed(() => homeSteps(this.myBooklets(), this.allTasks()));

  protected readonly stepLoading = computed(
    () =>
      (this.booklets.isLoading() && !this.booklets.hasValue()) ||
      (this.tasks.isLoading() && !this.tasks.hasValue()),
  );

  protected readonly stepFailed = computed(
    () => this.booklets.error() !== undefined || this.tasks.error() !== undefined,
  );

  /** Pendientes que no se muestran ya como acción principal. */
  protected readonly otherTasks = computed(() =>
    this.allTasks().filter(({ id }) => !this.steps().some((step) => step.id === id)),
  );

  /** Cuadernillos abiertos o, si no hay, el último. */
  protected readonly shownBooklets = computed<readonly HomeBooklet[]>(() => {
    const booklets = this.myBooklets()?.booklets ?? [];
    const open = openBooklets(booklets);
    return open.length > 0 ? open : [...booklets].sort((a, b) => b.id - a.id).slice(0, 1);
  });

  protected readonly isClosed = isClosed;

  protected readonly lastLevel = computed(
    () =>
      [...(this.myHistory()?.levels ?? [])].sort((a, b) =>
        b.grantedOn.localeCompare(a.grantedOn),
      )[0] ?? null,
  );

  protected readonly training = computed<readonly SummaryItem[]>(() => {
    const modules = this.myHistory()?.modules ?? [];
    return [
      { label: 'Último nivel obtenido', value: this.lastLevel()?.levelName ?? 'Ninguno todavía' },
      { label: 'Módulos aprobados', value: `${countModules(modules.filter((item) => item.approved))}` },
      {
        label: 'Módulos presentables hoy',
        value: `${countModules(modules.filter((item) => item.presentableToday))}`,
      },
    ];
  });

  /** Niveles que la persona busca obtener: los de sus cuadernillos abiertos y el que puede iniciar. */
  protected readonly pursuedLevels = computed<ReadonlySet<string>>(() => {
    const mine = this.myBooklets();
    const codes = openBooklets(mine?.booklets ?? []).map(({ levelCode }) => levelCode);
    return new Set(
      mine?.start.canStart && mine.start.levelCode ? [...codes, mine.start.levelCode] : codes,
    );
  });

  /** Módulos aprobados que hoy se pueden presentar. */
  protected readonly approvedModules = computed<ReadonlySet<number>>(
    () =>
      new Set(
        (this.myHistory()?.modules ?? [])
          .filter(({ approved, presentableToday }) => approved && presentableToday)
          .map(({ moduleId }) => moduleId),
      ),
  );

  protected readonly management = computed<readonly ManagementLink[]>(() => [
    ...(this.auth.hasRole('DISTRICT_SECRETARY')
      ? [
          {
            path: '/secretaria/inscripciones',
            title: 'Inscripción a módulos de formación',
            description: 'Inscribe participantes por Carnet de Identidad.',
          },
        ]
      : []),
    ...(this.auth.hasAnyRole(...TRAINING_CATALOG_ROLES)
      ? [
          {
            path: '/admin/modulos',
            title: 'Módulos de formación',
            description: 'Administra el catálogo y abre programaciones.',
          },
        ]
      : []),
    ...(this.auth.hasAnyRole(...CURRICULUM_CONFIG_ROLES)
      ? [
          {
            path: '/admin/requisitos-formacion',
            title: 'Requisitos de formación',
            description: 'Define los módulos que pide cada nivel.',
          },
        ]
      : []),
  ]);

  protected retryStep(): void {
    if (this.booklets.error()) {
      this.booklets.reload();
    }
    if (this.tasks.error()) {
      this.tasks.reload();
    }
  }
}
