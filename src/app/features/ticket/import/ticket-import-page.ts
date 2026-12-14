import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { TicketApiService } from '../ticket-api';
import { TYPES_ACCEPTES, verifierFichier } from '../ticket.model';

@Component({
  selector: 'kadi-ticket-import-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ticket-import-page.html',
  styleUrl: './ticket-import-page.css',
})
export class TicketImportPageComponent {
  private readonly api = inject(TicketApiService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly accept = TYPES_ACCEPTES.join(',');
  protected readonly fichier = signal<File | null>(null);
  protected readonly erreurFichier = signal('');
  protected readonly erreurImport = signal('');
  protected readonly survol = signal(false);
  protected readonly chargement = signal(false);
  /** Consentements RGPD : décochés par défaut, jamais présumés. */
  protected readonly reutiliserPrix = signal(false);
  protected readonly reutiliserCatalogue = signal(false);

  protected choisir(champ: HTMLInputElement): void {
    this.retenir(champ.files?.[0] ?? null);
    champ.value = ''; // pour pouvoir rechoisir le même fichier après correction
  }

  protected deposer(evenement: DragEvent): void {
    evenement.preventDefault();
    this.survol.set(false);
    if (!this.chargement()) {
      this.retenir(evenement.dataTransfer?.files[0] ?? null);
    }
  }

  protected survoler(evenement: DragEvent, actif: boolean): void {
    evenement.preventDefault();
    this.survol.set(actif && !this.chargement());
  }

  protected retirer(): void {
    this.fichier.set(null);
    this.erreurFichier.set('');
    this.erreurImport.set('');
  }

  protected importer(): void {
    const fichier = this.fichier();
    if (!fichier || this.chargement()) {
      return;
    }
    this.chargement.set(true);
    this.erreurImport.set('');
    this.api
      .uploadTicket({ fichier, reutiliserPrix: this.reutiliserPrix(), reutiliserCatalogue: this.reutiliserCatalogue() })
      .pipe(
        finalize(() => this.chargement.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (ticket) => void this.router.navigate(['/historique', ticket.id]),
        error: (erreur: unknown) => this.erreurImport.set(messageErreur(erreur)),
      });
  }

  protected estImage(fichier: File): boolean {
    return fichier.type.startsWith('image/');
  }

  protected taille(fichier: File): string {
    return fichier.size < 1024 * 1024
      ? `${Math.max(1, Math.round(fichier.size / 1024))} Ko`
      : `${(fichier.size / (1024 * 1024)).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`;
  }

  private retenir(fichier: File | null): void {
    this.erreurImport.set('');
    if (!fichier) {
      return;
    }
    const probleme = verifierFichier(fichier);
    this.erreurFichier.set(probleme ?? '');
    this.fichier.set(probleme ? null : fichier);
  }
}

/** Traduit les statuts de POST /tickets (voir ErreursTicketHandler) en message pour l'utilisateur. */
function messageErreur(erreur: unknown): string {
  if (!(erreur instanceof HttpErrorResponse)) {
    return 'L’import a échoué. Réessaie dans un instant.';
  }
  const detail: string | undefined = erreur.error?.detail;
  switch (erreur.status) {
    case 409:
      return 'Tu as déjà importé ce ticket.';
    case 413:
    case 415:
    case 422:
      return detail ?? 'Ce ticket n’a pas pu être lu. Essaie une photo plus nette ou le fichier texte.';
    case 503:
      return 'La lecture des photos est indisponible pour le moment : importe le ticket en texte.';
    default:
      return 'L’import a échoué. Réessaie dans un instant.';
  }
}
