import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Note } from '../../models/person';
import { ConfirmationDialogService } from '../../shared/dialogs/confirmation-dialog.service';
import { NotesService } from '../../services/notes.service';

@Component({
  selector: 'app-notes-page',
  imports: [RouterLink, MatButtonModule, MatCardModule, MatIconModule, MatTooltipModule],
  templateUrl: './notes-page.html',
  styleUrl: './notes-page.scss',
})
export class NotesPage {
  private notesService = inject(NotesService);
  private router = inject(Router);
  private confirmationDialog = inject(ConfirmationDialogService);

  notes = signal<Note[]>([]);
  showArchived = signal(false);

  constructor() {
    this.reload();
  }

  reload(): void {
    this.notesService.listAll(this.showArchived()).subscribe((notes) => this.notes.set(notes));
  }

  toggleShowArchived(): void {
    this.showArchived.set(!this.showArchived());
    this.reload();
  }

  editNote(note: Note): void {
    this.router.navigate(['/people', note.person_id, 'notes', note.id, 'edit']);
  }

  archiveNote(note: Note): void {
    this.confirmationDialog
      .confirm({
        title: 'Archive this note?',
        message: "It will be hidden from the active timeline, but not deleted.",
        confirmText: 'Archive',
        destructive: true,
      })
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.notesService.archive(note.id).subscribe(() => this.reload());
      });
  }

  unarchiveNote(note: Note): void {
    this.notesService.unarchive(note.id).subscribe(() => this.reload());
  }
}
