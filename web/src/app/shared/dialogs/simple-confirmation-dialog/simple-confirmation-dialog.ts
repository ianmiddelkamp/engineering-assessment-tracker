import { A11yModule } from '@angular/cdk/a11y';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';

export interface SimpleConfirmationDialogData {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  /** Renders the confirm button in the "warn" palette for destructive actions. */
  destructive?: boolean;
}

@Component({
  selector: 'app-simple-confirmation-dialog',
  imports: [A11yModule, MatButtonModule, MatDialogModule],
  templateUrl: './simple-confirmation-dialog.html',
})
export class SimpleConfirmationDialog {
  private dialogRef = inject(MatDialogRef<SimpleConfirmationDialog, boolean>);
  data = inject<SimpleConfirmationDialogData>(MAT_DIALOG_DATA);

  cancel(): void {
    this.dialogRef.close(false);
  }

  confirm(): void {
    this.dialogRef.close(true);
  }
}
