import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Assessment, AssessorKind } from '../../models/assessment';
import { Note, Person } from '../../models/person';
import { AssessmentsService } from '../../services/assessments.service';
import { NotesService } from '../../services/notes.service';
import { PeopleService } from '../../services/people.service';

@Component({
  selector: 'app-person-detail',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './person-detail.html',
  styleUrl: './person-detail.scss',
})
export class PersonDetail {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private peopleService = inject(PeopleService);
  private notesService = inject(NotesService);
  private assessmentsService = inject(AssessmentsService);
  private fb = inject(FormBuilder);

  personId = Number(this.route.snapshot.paramMap.get('id'));

  person = signal<Person | null>(null);
  notes = signal<Note[]>([]);
  assessments = signal<Assessment[]>([]);
  showNewAssessmentForm = signal(false);
  showArchived = signal(false);

  newAssessmentForm = this.fb.nonNullable.group({
    assessor_kind: ['self' as AssessorKind, Validators.required],
    period: [String(new Date().getFullYear()), Validators.required],
  });

  constructor() {
    this.reload();
  }

  reload(): void {
    this.peopleService.get(this.personId).subscribe((person) => this.person.set(person));
    this.notesService.listForPerson(this.personId).subscribe((notes) => this.notes.set(notes));
    this.assessmentsService
      .listForPerson(this.personId, this.showArchived())
      .subscribe((assessments) => this.assessments.set(assessments));
  }

  toggleShowArchived(): void {
    this.showArchived.set(!this.showArchived());
    this.reload();
  }

  startAssessment(): void {
    if (this.newAssessmentForm.invalid) return;
    const { assessor_kind, period } = this.newAssessmentForm.getRawValue();
    this.assessmentsService.create(this.personId, assessor_kind, period).subscribe((assessment) => {
      this.router.navigate(['/assessments', assessment.id]);
    });
  }

  openAssessment(assessment: Assessment): void {
    this.router.navigate(['/assessments', assessment.id]);
  }
}
