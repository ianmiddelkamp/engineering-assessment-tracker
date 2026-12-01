import { HttpContext } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Assessment, AssessorKind } from '../../models/assessment';
import { Note, Person, PersonAlias } from '../../models/person';
import { Level } from '../../models/rubric';
import { ConfirmationDialogService } from '../../shared/dialogs/confirmation-dialog.service';
import { AssessmentsService } from '../../services/assessments.service';
import { SUPPRESS_ERROR_ALERT } from '../../services/error.interceptor';
import { NotesService } from '../../services/notes.service';
import { PeopleService } from '../../services/people.service';
import { RubricService } from '../../services/rubric.service';
import { PersonAvatar } from '../../shared/person-avatar/person-avatar';
import { PersonForm, PersonFormValue } from '../../shared/person-form/person-form';
import { NoteListItem } from '../../shared/note-list-item/note-list-item';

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
    MatTooltipModule,
    PersonAvatar,
    PersonForm,
    NoteListItem,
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
  private rubricService = inject(RubricService);
  private fb = inject(FormBuilder);
  private snackBar = inject(MatSnackBar);
  private confirmationDialog = inject(ConfirmationDialogService);

  personId = Number(this.route.snapshot.paramMap.get('id'));

  person = signal<Person | null>(null);
  notes = signal<Note[]>([]);
  assessments = signal<Assessment[]>([]);
  levels = signal<Level[]>([]);
  showNewAssessmentForm = signal(false);
  showEditForm = signal(false);
  showArchivedAssessments = signal(false);
  showArchivedNotes = signal(false);

  newAssessmentForm = this.fb.nonNullable.group({
    period: [String(new Date().getFullYear()), Validators.required],
  });

  assessorKindFor(person: Person): AssessorKind {
    return person.is_self ? 'self' : 'manager';
  }

  constructor() {
    this.reload();
    this.rubricService.getLevels().subscribe((levels) => this.levels.set(levels));
  }

  savePerson(value: PersonFormValue): void {
    const base = this.peopleService.update(this.personId, {
      first_name: value.first_name,
      last_name: value.last_name,
      title: value.title,
      current_level_id: value.current_level_id,
      avatar_url: value.avatar_url,
    });
    const finish = (person: Person) => {
      this.person.set(person);
      this.showEditForm.set(false);
    };
    if (value.avatar_file) {
      base.subscribe(() => this.peopleService.uploadAvatar(this.personId, value.avatar_file!).subscribe(finish));
    } else {
      base.subscribe(finish);
    }
  }

  removeAlias(alias: PersonAlias): void {
    this.confirmationDialog.confirm({
      title: 'Remove this alias?',
      message: `The alias "${alias.name}" will no longer be associated with ${this.person()?.name ?? 'this person'}.`,
      confirmText: 'Remove alias',
      destructive: true,
    }).subscribe((confirmed) => {
      if (!confirmed) return;
      this.peopleService.removeAlias(this.personId, alias.id).subscribe({
        next: () => {
          this.person.update((person) => person
            ? { ...person, aliases: person.aliases.filter((item) => item.id !== alias.id) }
            : person);
          this.snackBar.open('Alias removed.', 'Dismiss', { duration: 3000 });
        },
        error: () => this.snackBar.open('Failed to remove alias.', 'Dismiss', { duration: 4000 }),
      });
    });
  }

  reload(): void {
    this.peopleService.get(this.personId).subscribe((person) => this.person.set(person));
    this.notesService.listForPerson(this.personId, this.showArchivedNotes()).subscribe((notes) => this.notes.set(notes));
    this.assessmentsService.listForPerson(this.personId, this.showArchivedAssessments()).subscribe((assessments) => this.assessments.set(assessments));
  }

  toggleShowArchivedAssessments(): void {
    this.showArchivedAssessments.set(!this.showArchivedAssessments());
    this.reload();
  }

  toggleShowArchivedNotes(): void {
    this.showArchivedNotes.set(!this.showArchivedNotes());
    this.reload();
  }

  editNote(note: Note): void {
    this.router.navigate(['/people', this.personId, 'notes', note.id, 'edit']);
  }

  archiveNote(note: Note): void {
    this.confirmationDialog.confirm({
      title: 'Archive this note?',
      message: "It will be hidden from the person's active timeline, but not deleted.",
      confirmText: 'Archive',
      destructive: true,
    }).subscribe((confirmed) => {
      if (!confirmed) return;
      this.notesService.archive(note.id).subscribe(() => this.reload());
    });
  }

  unarchiveNote(note: Note): void {
    this.notesService.unarchive(note.id).subscribe(() => this.reload());
  }

  startAssessment(): void {
    const person = this.person();
    if (this.newAssessmentForm.invalid || !person) return;
    const assessor_kind = this.assessorKindFor(person);
    const { period } = this.newAssessmentForm.getRawValue();
    const context = new HttpContext().set(SUPPRESS_ERROR_ALERT, true);
    this.assessmentsService.create(this.personId, assessor_kind, period, context).subscribe({
      next: (assessment) => this.router.navigate(['/assessments', assessment.id]),
      error: (err) => {
        const existing = this.assessments().find((a) => a.assessor_kind === assessor_kind && a.period === period);
        if (err.status === 422 && existing) {
          this.router.navigate(['/assessments', existing.id]);
          return;
        }
        const kindLabel = assessor_kind === 'self' ? 'self-assessment' : 'assessment';
        this.snackBar.open(
          err.status === 422
            ? `A ${kindLabel} for ${period} already exists — archive it first to start a new one.`
            : 'Could not start the assessment. Please try again.',
          'Dismiss',
          { duration: 6000 },
        );
      },
    });
  }

  openAssessment(assessment: Assessment): void {
    this.router.navigate(['/assessments', assessment.id]);
  }
}
