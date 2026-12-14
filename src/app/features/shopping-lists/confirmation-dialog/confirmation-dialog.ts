import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { Observable, map } from 'rxjs';

export interface ConfirmationDonnees {
  titre: string;
  message: string;
  libelleConfirmer: string;
}

/** Demande de confirmation d'une action irréversible ; se ferme avec true si l'utilisateur confirme. */
@Component({
  selector: 'kadi-confirmation-dialog',
  imports: [MatButtonModule, MatDialogModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>{{ donnees.titre }}</h2>
    <mat-dialog-content><p>{{ donnees.message }}</p></mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" [mat-dialog-close]="false" cdkFocusInitial>Annuler</button>
      <button mat-flat-button type="button" class="danger" [mat-dialog-close]="true">{{ donnees.libelleConfirmer }}</button>
    </mat-dialog-actions>
  `,
  styles: `
    h2 { font-family: var(--police-titre); }
    mat-dialog-actions { gap: var(--e2); padding: var(--e3) var(--e5) var(--e5); }
    .danger { --mat-button-filled-container-color: var(--erreur); --mat-button-filled-label-text-color: var(--blanc); }
  `,
})
export class ConfirmationDialogComponent {
  protected readonly donnees = inject<ConfirmationDonnees>(MAT_DIALOG_DATA);
}

/** Émet true seulement si l'utilisateur confirme (Échap ou clic à côté valent un refus). */
export function confirmer(dialog: MatDialog, donnees: ConfirmationDonnees): Observable<boolean> {
  return dialog
    .open<ConfirmationDialogComponent, ConfirmationDonnees, boolean>(ConfirmationDialogComponent, {
      data: donnees,
      width: '420px',
      maxWidth: 'calc(100vw - 24px)',
      role: 'alertdialog',
    })
    .afterClosed()
    .pipe(map((reponse) => reponse === true));
}
