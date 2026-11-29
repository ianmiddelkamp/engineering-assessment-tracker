import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { ActivityEvent } from '../models/activity';
import { Note, Person } from '../models/person';
import { ActivityService } from '../services/activity.service';
import { NotesService } from '../services/notes.service';
import { PeopleService } from '../services/people.service';
import { PersonAvatar } from '../shared/person-avatar/person-avatar';
import { ActivityLogItem } from '../shared/activity-log-item/activity-log-item';

@Component({
  selector: 'app-home',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatSelectModule,
    PersonAvatar,
    ActivityLogItem,
  ],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private peopleService = inject(PeopleService);
  private notesService = inject(NotesService);
  private activityService = inject(ActivityService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  people = signal<Person[]>([]);
  activity = signal<ActivityEvent[]>([]);
  lastSelfNote = signal<Note | null>(null);

  selfPerson = computed(() => this.people().find((p) => p.is_self) ?? null);
  otherPeople = computed(() => this.people().filter((p) => !p.is_self && p.active));

  otherPersonForm = this.fb.nonNullable.group({ person_id: null as number | null });

  constructor() {
    this.peopleService.list().subscribe((people) => {
      this.people.set(people);
      const self = people.find((p) => p.is_self);
      if (self) {
        this.notesService
          .listForPerson(self.id)
          .subscribe((notes) => this.lastSelfNote.set(notes[0] ?? null));
      }
    });
    this.activityService.recent().subscribe((events) => this.activity.set(events));
  }

  advocateNow(): void {
    const self = this.selfPerson();
    if (!self) return;
    this.router.navigate(['/people', self.id, 'notes', 'new']);
  }

  addNoteForOther(): void {
    const personId = this.otherPersonForm.getRawValue().person_id;
    if (!personId) return;
    this.router.navigate(['/people', personId, 'notes', 'new']);
  }

}
