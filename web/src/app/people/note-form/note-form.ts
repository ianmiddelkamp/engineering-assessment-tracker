import { Component, inject, signal } from '@angular/core';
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
import { NotesService } from '../../services/notes.service';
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
  ],
  templateUrl: './note-form.html',
  styleUrl: './note-form.scss',
})
export class NoteForm {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private notesService = inject(NotesService);
  private rubricService = inject(RubricService);
  private fb = inject(FormBuilder);

  personId = Number(this.route.snapshot.paramMap.get('id'));
  competencies = signal<Competency[]>([]);

  form = this.fb.nonNullable.group({
    competency_id: [null as number | null],
    occurred_on: [new Date(), Validators.required],
    body: ['', Validators.required],
  });

  constructor() {
    this.rubricService.getCompetencies().subscribe((c) => this.competencies.set(c));
  }

  submit(): void {
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    this.notesService
      .create(this.personId, {
        competency_id: value.competency_id,
        body: value.body,
        occurred_on: value.occurred_on.toISOString().slice(0, 10),
      })
      .subscribe(() => this.router.navigate(['/people', this.personId]));
  }
}
