
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal
} from '@angular/core';

import {
  TextFieldComponent
} from '../../../../shared/components/form-controls/text-field/text-field.component';

import {
  CheckboxComponent
} from '../../../../shared/components/form-controls/checkbox/checkbox.component';

import {
  RadioGroupComponent,
  RadioOption
} from '../../../../shared/components/form-controls/radio-group/radio-group.component';

import {
  ToggleComponent
} from '../../../../shared/components/form-controls/toggle/toggle.component';

import {
  SelectComponent,
  SelectOption
} from '../../../../shared/components/form-controls/select/select.component';

import {
  TagInputComponent
} from '../../../../shared/components/form-controls/tag-input/tag-input.component';

import {
  TextareaComponent
} from '../../../../shared/components/form-controls/textarea/textarea.component';

import { FileUpload } from '@shared/components/form-controls/file-upload/file-upload';
import {
  PersonSearch,
  type PersonSearchOption,
} from '@shared/components/form-controls/person-search/person-search';
import { DaysAgoPipe } from '@shared/pipes/days-ago.pipe';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';
import { matchesSearch } from '@shared/utils/matches-search';
import { DatePickerComponent } from
  '../../../../shared/components/form-controls/date-picker/date-picker.component';

import {
  AttendanceChecklistAttendee,
  AttendanceChecklistComponent,
  AttendanceChecklistTypeLabels
} from '../../../../shared/components/form-controls/attendance-checklist/attendance-checklist.component';

/**
 * Página de documentación y demostración de controles de formulario.
 *
 * Presenta los componentes reutilizables del Design System DSC
 * y permite visualizar sus estados e interacciones.
 */
@Component({
  selector: 'app-forms-and-inputs',
  standalone: true,
  imports: [
    DscDatePipe,
    DaysAgoPipe,
    FileUpload,
    PersonSearch,
    CheckboxComponent,
    RadioGroupComponent,
    ToggleComponent,
    SelectComponent,
    TagInputComponent,
    TextareaComponent,
    TextFieldComponent,
    DatePickerComponent,
    AttendanceChecklistComponent
  ],
  templateUrl: './forms-and-inputs.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FormsAndInputsComponent {

  // ==========================================
  // TEXT FIELD - CAMPOS BÁSICOS
  // ==========================================

  readonly fullName = signal('');
  readonly emailAddress = signal('alejandro.vargas@nexus.internal');
  readonly tenantId = signal('TENANT-AZ-99824-ORG');


  // ==========================================
  // TEXT FIELD - ICONOGRAFÍA ASISTIDA
  // ==========================================

  readonly globalSearch = signal('');
  readonly budgetLimit = signal('24500');
  readonly contactEmail = signal('admin@empresa');
  readonly masterPassword = signal('Nexus2026!Secure');


  // ==========================================
  // TEXT FIELD - VALIDACIÓN
  // ==========================================

  readonly subdomain = signal('cloud-ops-cluster-01');
  readonly storageQuota = signal('880 GB de 1000 GB');
  readonly apiSecret = signal('sk_live_malformed_token_9');

  // ==========================================
  // CHECKBOXES
  // ==========================================

  readonly tlsStrict = signal(true);
  readonly auditLogs = signal(true);
  readonly sandboxMode = signal(false);


  // ==========================================
  // RADIO GROUP
  // ==========================================

  readonly availabilityOptions: RadioOption[] = [
    {
      value: 'enterprise',
      label: 'Empresarial Alta Disponibilidad',
      description: 'Failover redundante multizona automatizado.',
      badge: '99.99% SLA'
    },
    {
      value: 'regional',
      label: 'Estándar Regional',
      description: 'Recuperación ante desastres en menos de 15 minutos.'
    }
  ];

  readonly selectedAvailability = signal('enterprise');


  // ==========================================
  // TOGGLES
  // ==========================================

  readonly dynamicBalance = signal(true);
  readonly maintenanceMode = signal(false);


  // ==========================================
  // SELECT
  // ==========================================

  readonly regions: SelectOption[] = [
    {
      value: 'sa-east-1',
      label: 'sa-east-1 (São Paulo, Brasil)'
    },
    {
      value: 'us-east-1',
      label: 'us-east-1 (Virginia, USA)'
    },
    {
      value: 'eu-west-1',
      label: 'eu-west-1 (Irlanda)'
    },
    {
      value: 'ap-southeast-1',
      label: 'ap-southeast-1 (Singapur)'
    }
  ];

  readonly selectedRegion = signal('sa-east-1');


  // ==========================================
  // TAG INPUT
  // ==========================================

  readonly serviceTags = signal<string[]>([
    'env:production',
    'tier:critical',
    'pci-dss'
  ]);


  // ==========================================
  // TEXTAREA
  // ==========================================

  readonly versionDescription = signal(
    'Despliegue incremental de microservicios con validación de payloads criptográficos y sincronización de eventos.'
  );

  // ==========================================
  // SELECTOR FECHA SIMPLE
  // ==========================================
  readonly selectedDate = signal('');

  // ==========================================
  // SUBIDA DE ARCHIVOS
  // ==========================================
  readonly singleFile = signal<readonly File[]>([]);
  readonly multipleFiles = signal<readonly File[]>([]);

  // ==========================================
  // BÚSQUEDA DE PERSONA
  // ==========================================
  private readonly demoPeople: readonly PersonSearchOption[] = [
    { personId: 1, fullName: 'Ana Quispe Mamani', ci: '6543210', secondaryText: 'Grupo 5 San Andrés' },
    { personId: 2, fullName: 'Luis Choque Flores', ci: '6549876', secondaryText: 'Grupo 12 Tunari' },
    { personId: 3, fullName: 'Carla Rojas Vargas', ci: '1122334' },
  ];

  private readonly demoAdvisors: readonly PersonSearchOption[] = [
    { personId: 4, fullName: 'Marta Salinas Rocha' },
    { personId: 5, fullName: 'Jorge Peña Ortiz' },
  ];

  readonly personQuery = signal('');
  readonly personCandidates = computed(() => filterPeople(this.demoPeople, this.personQuery()));
  readonly selectedPerson = signal<PersonSearchOption | null>(null);

  readonly advisorQuery = signal('');
  readonly advisorCandidates = computed(() => filterPeople(this.demoAdvisors, this.advisorQuery()));
  readonly selectedAdvisor = signal<PersonSearchOption | null>(null);

  // ==========================================
  // LISTA DE ASISTENCIA
  // ==========================================
  readonly demoAttendees: AttendanceChecklistAttendee[] = [
    { id: 1, fullName: 'Ana Quispe Mamani', ci: '6543210 CB', type: 'LEADER', present: true },
    { id: 2, fullName: 'Luis Choque Flores', ci: '7788990', type: 'ROVER_WITHOUT_ACCOUNT', present: false },
    { id: 3, fullName: 'Carla Rojas Vargas', ci: '1122334 LP', type: 'LEADER', present: false },
  ];

  readonly attendanceTypeLabels: AttendanceChecklistTypeLabels = {
    LEADER: 'Dirigente',
    ROVER: 'Rover',
    ROVER_WITHOUT_ACCOUNT: 'Rover sin cuenta',
    UNKNOWN: 'Condición sin registrar',
  };

  readonly attendanceReadonly = signal(false);
  readonly attendanceDisabled = signal(false);
  readonly attendanceEmpty = signal(false);
  readonly attendanceState = signal<AttendanceChecklistAttendee[]>(this.demoAttendees);

}

function filterPeople(
  people: readonly PersonSearchOption[],
  query: string,
): readonly PersonSearchOption[] {
  return people.filter(({ fullName, ci }) => matchesSearch(`${fullName} ${ci ?? ''}`, query));
}
