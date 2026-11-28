import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable, map } from 'rxjs';
import {
  SimpleConfirmationDialog,
  SimpleConfirmationDialogData,
} from './simple-confirmation-dialog/simple-confirmation-dialog';

/** Opens a SimpleConfirmationDialog and resolves to whether the person confirmed, so callers
 * never need to touch MatDialog or the dialog component directly. */
@Injectable({ providedIn: 'root' })
export class ConfirmationDialogService {
  private dialog = inject(MatDialog);

  confirm(data: SimpleConfirmationDialogData): Observable<boolean> {
    return this.dialog
      .open(SimpleConfirmationDialog, { data, width: '400px' })
      .afterClosed()
      .pipe(map((confirmed) => confirmed ?? false));
  }
}
