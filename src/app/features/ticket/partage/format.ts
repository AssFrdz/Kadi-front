import { Pipe, PipeTransform } from '@angular/core';

const EUROS = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const DATE = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short' });

/** 1.85 → « 1,85 € » ; null → « — ». Intl évite d'enregistrer la locale fr dans toute l'application. */
@Pipe({ name: 'euros' })
export class EurosPipe implements PipeTransform {
  transform(valeur: number | null | undefined): string {
    return valeur === null || valeur === undefined ? '—' : EUROS.format(valeur);
  }
}

/** 0.724 → « 72 % ». */
@Pipe({ name: 'score' })
export class ScorePipe implements PipeTransform {
  transform(valeur: number): string {
    return `${Math.round(valeur * 100)} %`;
  }
}

/** « 2026-12-11T18:42:00 » → « 11 décembre 2026 à 18:42 ». */
@Pipe({ name: 'dateAchat' })
export class DateAchatPipe implements PipeTransform {
  transform(valeur: string | null): string {
    return valeur ? DATE.format(new Date(valeur)) : 'Non lue';
  }
}

const DATE_COURTE = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short' });

/** « 2026-12-12T18:10:00 » → « 12/12/2026 ». */
@Pipe({ name: 'dateCourte' })
export class DateCourtePipe implements PipeTransform {
  transform(valeur: string | null): string {
    return valeur ? DATE_COURTE.format(new Date(valeur)) : '—';
  }
}

/** 1.85 → « 1,85 » (sans symbole), pour afficher une valeur corrigée à côté du texte lu. */
export function enDecimal(valeur: number): string {
  return valeur.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
