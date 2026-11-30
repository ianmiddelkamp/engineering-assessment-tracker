import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Note } from '../../models/person';

@Component({
  selector: 'app-note-list-item',
  imports: [RouterLink, MatButtonModule, MatCardModule, MatIconModule, MatTooltipModule],
  templateUrl: './note-list-item.html',
  styleUrl: './note-list-item.scss',
})
export class NoteListItem {
  note = input.required<Note>();
  showPerson = input(false);
  showActions = input(false);

  edit = output<Note>();
  archive = output<Note>();
  unarchive = output<Note>();
}
