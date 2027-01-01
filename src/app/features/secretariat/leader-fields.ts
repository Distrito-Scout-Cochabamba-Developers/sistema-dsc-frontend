import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TextFieldComponent } from '@shared/components/form-controls/text-field/text-field.component';

/** Datos obligatorios comunes al alta asistida y a la promoción de Rover. */
@Component({
  selector: 'app-leader-fields',
  imports: [TextFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-4 sm:grid-cols-2' },
  template: `
    <app-text-field
      inputId="new-first"
      name="firstName"
      [value]="firstName()"
      label="Nombres"
      [required]="true"
      [maxLength]="120"
      [disabled]="disabled()"
    />
    <app-text-field
      inputId="new-last"
      name="lastName"
      [value]="lastName()"
      label="Apellidos"
      [required]="true"
      [maxLength]="120"
      [disabled]="disabled()"
    />
    <app-text-field
      inputId="new-phone"
      name="phone"
      [value]="phone()"
      label="Celular"
      type="tel"
      [required]="true"
      [maxLength]="255"
      [disabled]="disabled()"
    />
    <app-text-field
      inputId="new-email"
      name="email"
      label="Correo"
      type="email"
      [required]="true"
      [maxLength]="150"
      [disabled]="disabled()"
    />
  `,
})
export class LeaderFields {
  readonly firstName = input('');
  readonly lastName = input('');
  readonly phone = input('');
  readonly disabled = input(false);
}

/** Datos obligatorios de un dirigente, ya recortados. */
export interface LeaderData {
  readonly firstName: string;
  readonly lastName: string;
  readonly phone: string;
  readonly email: string;
}

/**
 * Extrae los datos del formulario con los mismos recortes en todos los canales.
 *
 * @param form - Formulario que contiene `app-leader-fields`.
 * @returns Los datos, o `null` si falta alguno.
 */
export function readLeaderFields(form: HTMLFormElement): LeaderData | null {
  const values = new FormData(form);
  const field = (name: string) => String(values.get(name) ?? '').trim();
  const data = {
    firstName: field('firstName'),
    lastName: field('lastName'),
    phone: field('phone'),
    email: field('email'),
  };
  return Object.values(data).every(Boolean) ? data : null;
}
