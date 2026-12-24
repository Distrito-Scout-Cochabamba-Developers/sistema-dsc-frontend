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

import { homeStep, isClosed } from '../../home-step';
import { HomeService } from '../../services/home.service';
import { UpcomingModules } from '../upcoming-modules/upcoming-modules';

const MAX_SESSIONS = 4;

/** Acceso a una herramienta de gestión. */
interface ManagementLink {
  readonly path: string;
  readonly title: string;
  readonly description: string;
}

/**
 * Portada con sesión: lo que sigue, los pendientes, el cuadernillo, la formación y los módulos
 * próximos de la persona.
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
    NgIcon,
    RouterLink,
    SkeletonComponent,
    StatusBadge,
    SubmissionStepper,
    SummaryList,
    UpcomingModules,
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
  protected readonly sessions = refreshableResource({
    stream: () => this.service.getUpcomingSessions(),
  });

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

  protected readonly step = computed(() => homeStep(this.myBooklets(), this.allTasks()));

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
    this.allTasks().filter(({ id }) => id !== this.step().id),
  );

  /** Cuadernillo abierto o, si no hay, el último. */
  protected readonly booklet = computed(() => {
    const booklets = this.myBooklets()?.booklets ?? [];
    return (
      booklets.find((item) => !isClosed(item)) ??
      booklets.reduce<(typeof booklets)[number] | null>(
        (latest, item) => (latest === null || item.id > latest.id ? item : latest),
        null,
      )
    );
  });

  protected readonly bookletClosed = computed(() => {
    const booklet = this.booklet();
    return booklet !== null && isClosed(booklet);
  });

  protected readonly lastLevel = computed(
    () =>
      [...(this.myHistory()?.levels ?? [])].sort((a, b) =>
        b.grantedOn.localeCompare(a.grantedOn),
      )[0] ?? null,
  );

  protected readonly training = computed<readonly SummaryItem[]>(() => {
    const modules = this.myHistory()?.modules ?? [];
    const count = (entries: typeof modules) => new Set(entries.map((item) => item.moduleId)).size;
    return [
      { label: 'Último nivel obtenido', value: this.lastLevel()?.levelName ?? 'Ninguno todavía' },
      { label: 'Módulos aprobados', value: `${count(modules.filter((item) => item.approved))}` },
      {
        label: 'Módulos presentables hoy',
        value: `${count(modules.filter((item) => item.presentableToday))}`,
      },
    ];
  });

  /** Primero los módulos en los que la persona está inscrita; después, los demás. */
  protected readonly upcoming = computed(() => {
    const sessions = this.sessions.hasValue() ? this.sessions.value() : [];
    return [
      ...sessions.filter((session) => session.isEnrolled),
      ...sessions.filter((session) => !session.isEnrolled),
    ].slice(0, MAX_SESSIONS);
  });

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
