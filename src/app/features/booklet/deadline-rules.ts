import type { DeadlineRulesDto } from './booklet.models';

/** Regla de plazo explicada en texto. */
export interface DeadlineRuleText {
  /** Clave estable de la regla. */
  readonly id: 'first-submission' | 'cycle' | 'second-submission' | 'third-submission';
  readonly title: string;
  readonly text: string;
}

const ORDINAL_SUFFIXES = ['', 'ra', 'da', 'ra', 'ta', 'ta', 'ta', 'ma', 'va', 'na', 'ma'] as const;

function ordinal(meeting: number): string {
  return `${meeting}${ORDINAL_SUFFIXES[meeting] ?? '.ª'}`;
}

function plural(count: number, singular: string, many: string): string {
  return `${count} ${count === 1 ? singular : many}`;
}

/**
 * Explica en texto los plazos de la práctica supervisada con los parámetros vigentes.
 *
 * @param rules - Parámetros configurados que entrega la API.
 * @returns Una regla por plazo, en orden del proceso.
 */
export function deadlineRuleTexts(rules: DeadlineRulesDto): readonly DeadlineRuleText[] {
  const severalCycles = rules.cycles > 1;
  const cycle = severalCycles ? 'último ciclo' : 'ciclo';
  const rovers = rules.roversDeadlineMeeting
    ? ` (${ordinal(rules.roversDeadlineMeeting)} en Rovers)`
    : '';

  return [
    {
      id: 'first-submission',
      title: 'Primer envío',
      text: `Hasta la ${ordinal(rules.deadlineMeeting)} reunión${rovers} del ${cycle}.`,
    },
    {
      id: 'cycle',
      title: severalCycles ? 'Ciclos' : 'Ciclo',
      text: `${severalCycles ? `Son ${rules.cycles} ciclos de` : 'Tiene'} ${rules.meetingsPerCycle} reuniones${severalCycles ? ' cada uno' : ''}.`,
    },
    {
      id: 'second-submission',
      title: 'Segundo envío',
      text: `Hasta ${plural(rules.secondSubmissionDays, 'día', 'días')} después del fin del ${cycle}.`,
    },
    {
      id: 'third-submission',
      title: 'Tercer envío',
      text: `Hasta ${plural(rules.thirdSubmissionYears, 'año', 'años')} después del inicio.`,
    },
  ];
}
