import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatNativeDateModule } from '@angular/material/core';
import { MatSelectModule } from '@angular/material/select';
import { Competency } from '../../models/rubric';
import { Person } from '../../models/person';
import { RubricLevelRange } from '../../rubric/rubric-level-range/rubric-level-range';
import { NotesService } from '../../services/notes.service';
import { PeopleService } from '../../services/people.service';
import { RubricService } from '../../services/rubric.service';

@Component({
  selector: 'app-note-form',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatInputModule,
    MatNativeDateModule,
    MatSelectModule,
    RubricLevelRange,
  ],
  templateUrl: './note-form.html',
  styleUrl: './note-form.scss',
})
export class NoteForm {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private notesService = inject(NotesService);
  private rubricService = inject(RubricService);
  private peopleService = inject(PeopleService);
  private fb = inject(FormBuilder);

  personId = Number(this.route.snapshot.paramMap.get('id'));
  noteId = this.route.snapshot.paramMap.get('noteId') ? Number(this.route.snapshot.paramMap.get('noteId')) : null;
  isEditing = this.noteId !== null;

  competencies = signal<Competency[]>([]);
  person = signal<Person | null>(null);
  levelOrderById = signal<Map<number, number>>(new Map());

  form = this.fb.nonNullable.group({
    competency_id: [null as number | null],
    occurred_on: [new Date(), Validators.required],
    body: ['', Validators.required],
  });

  private selectedCompetencyId = toSignal(this.form.controls.competency_id.valueChanges, {
    initialValue: this.form.controls.competency_id.value,
  });

  selectedCompetency = computed(() =>
    this.competencies().find((c) => c.id === this.selectedCompetencyId()),
  );

  constructor() {
    this.rubricService.getCompetencies().subscribe((c) => this.competencies.set(c));
    this.rubricService
      .getLevels()
      .subscribe((levels) => this.levelOrderById.set(new Map(levels.map((l) => [l.id, l.display_order]))));
    this.peopleService.get(this.personId).subscribe((person) => this.person.set(person));

    if (this.noteId !== null) {
      this.notesService.get(this.noteId).subscribe((note) => {
        this.form.patchValue({
          competency_id: note.competency_id,
          occurred_on: new Date(`${note.occurred_on}T00:00:00`),
          body: note.body,
        });
      });
    }
  }

  submit(): void {
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    const payload = {
      competency_id: value.competency_id,
      body: value.body,
      occurred_on: value.occurred_on.toISOString().slice(0, 10),
    };

    const save$ =
      this.noteId !== null
        ? this.notesService.update(this.noteId, payload)
        : this.notesService.create(this.personId, payload);

    save$.subscribe(() => this.router.navigate(['/people', this.personId]));
  }
}
