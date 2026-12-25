import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowRight, lucideCalendar } from '@ng-icons/lucide';
import { catchError, map, of } from 'rxjs';

import { AuthSessionService } from '@core/services/auth-session.service';
import { programmingState } from '@shared/components/module-card/module-programming';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';

import { PersonalHome } from './components/personal-home/personal-home';
import { SpecialtiesCard } from './components/specialties-card/specialties-card';
import { UpcomingModules } from './components/upcoming-modules/upcoming-modules';
import { HomeService } from './services/home.service';

/** Página de inicio: portada pública sin sesión y portada personal con sesión. */
@Component({
  selector: 'app-landing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, PersonalHome, RouterLink, SkeletonComponent, SpecialtiesCard, UpcomingModules],
  providers: [provideIcons({ lucideArrowRight, lucideCalendar })],
  templateUrl: './landing.html',
})
export class Landing {
  private readonly service = inject(HomeService);
  protected readonly auth = inject(AuthSessionService);

  /** Vista previa pública, la primera que admite inscripción; sin datos si falla, porque el calendario sigue accesible. */
  protected readonly sessions = rxResource({
    params: () =>
      this.auth.isAuthenticated() || this.auth.hydrationStatus() === 'pending' ? undefined : true,
    stream: () =>
      this.service.getUpcomingSessions().pipe(
        map((sessions) => {
          const next = sessions.find((session) => programmingState(session) === 'open');
          return next ? [next] : sessions.slice(0, 1);
        }),
        catchError(() => of([])),
      ),
    defaultValue: [],
  });
}
