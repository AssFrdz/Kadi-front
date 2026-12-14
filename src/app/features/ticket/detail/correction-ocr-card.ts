import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { enDecimal } from '../partage/format';
import { Correction } from '../ticket.model';

/**
 * Carte d'alerte « Correction OCR détectée » : montre la valeur lue et la valeur qui fait tomber juste le total.
 * Elle ne décide rien elle-même : elle émet accepter ou refuser, la page appelle l'API.
 */
@Component({
  selector: 'kadi-correction-ocr-card',
  imports: [MatButtonModule, MatCardModule, MatIconModule, MatProgressSpinnerModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './correction-ocr-card.html',
  styleUrl: './correction-ocr-card.css',
})
export class CorrectionOcrCardComponent {
  readonly correction = input.required<Correction>();
  /** Libellé de la ligne concernée, pour situer la correction. */
  readonly libelleLigne = input<string | null>(null);
  readonly enCours = input(false);

  readonly accepter = output<Correction>();
  readonly refuser = output<Correction>();

  protected readonly valeurCorrigee = computed(() => enDecimal(this.correction().corrige));
}
