import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { debounceTime, Subject } from 'rxjs';
import { Assessment, AssessmentRating, Rating, RATING_LABELS } from '../../models/assessment';
import { Competency } from '../../models/rubric';
import { Note, Person } from '../../models/person';
import { CompetencyLevelScroller } from '../../shared/competency-level-scroller/competency-level-scroller';
import { ConfirmationDialogService } from '../../shared/dialogs/confirmation-dialog.service';
import { AssessmentsService } from '../../services/assessments.service';
import { NotesService } from '../../services/notes.service';
import { PeopleService } from '../../services/people.service';
import { RubricService } from '../../services/rubric.service';
import { NoteListItem } from '../../shared/note-list-item/note-list-item';

@Component({
  selector: 'app-assessment-form',
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatRadioModule,
    CompetencyLevelScroller,
    NoteListItem,
  ],
  templateUrl: './assessment-form.html',
  styleUrl: './assessment-form.scss',
})
export class AssessmentForm {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private assessmentsService = inject(AssessmentsService);
  private rubricService = inject(RubricService);
  private notesService = inject(NotesService);
  private peopleService = inject(PeopleService);
  private confirmationDialog = inject(ConfirmationDialogService);

  readonly ratingOptions: Rating[] = ['no_basis', 'approaching', 'meeting', 'exceeding'];
  readonly ratingLabels = RATING_LABELS;

  assessmentId = Number(this.route.snapshot.paramMap.get('id'));

  assessment = signal<Assessment | null>(null);
  person = signal<Person | null>(null);
  competencies = signal<Competency[]>([]);
  notes = signal<Note[]>([]);
  levelOrderById = signal<Map<number, number>>(new Map());
  currentStepIndex = signal(0);

  isFinal = computed(() => this.assessment()?.status === 'final');
  isArchived = computed(() => this.assessment()?.status === 'archived');
  isReadOnly = computed(() => this.isFinal() || this.isArchived());
  currentRating = computed(() => this.assessment()?.ratings[this.currentStepIndex()] ?? null);
  showLookingAhead = computed(() => {
    const assessment = this.assessment();
    return !!assessment &&
      assessment.assessor_kind === 'self' &&
      this.currentStepIndex() === assessment.ratings.length;
  });
  stepCount = computed(() => {
    const assessment = this.assessment();
    return assessment
      ? assessment.ratings.length + (assessment.assessor_kind === 'self' ? 1 : 0)
      : 0;
  });

  title = computed(() => {
    const assessment = this.assessment();
    if (!assessment) return '';
    return assessment.assessor_kind === 'self'
      ? 'Self Assessment'
      : `Assessment of ${this.person()?.name ?? '...'}`;
  });

  private justificationChange$ = new Subject<{ ratingId: number; rating: Rating; justification: string }>();

  constructor() {
    this.reload();
    this.justificationChange$
      .pipe(debounceTime(600))
      .subscribe(({ ratingId, rating, justification }) =>
        this.persistRating(ratingId, rating, justification),
      );
  }

  reload(): void {
    this.assessmentsService.get(this.assessmentId).subscribe((assessment) => {
      this.assessment.set(assessment);
      const requestedStep = Number(this.route.snapshot.queryParamMap.get('step'));
      this.goToStep(Number.isInteger(requestedStep) ? requestedStep : 0);
      this.notesService.listForPerson(assessment.person_id).subscribe((notes) => this.notes.set(notes));
      this.peopleService.get(assessment.person_id).subscribe((person) => this.person.set(person));
    });
    this.rubricService.getCompetencies().subscribe((c) => this.competencies.set(c));
    this.rubricService
      .getLevels()
      .subscribe((levels) => this.levelOrderById.set(new Map(levels.map((l) => [l.id, l.display_order]))));
  }

  competencyById(competencyId: number): Competency | undefined {
    return this.competencies().find((c) => c.id === competencyId);
  }

  notesFor(competencyId: number): Note[] {
    return this.notes().filter((n) => n.competency_id === competencyId);
  }

  editNote(note: Note): void {
    const assessment = this.assessment();
    if (!assessment) return;
    this.router.navigate(
      ['/people', assessment.person_id, 'notes', note.id, 'edit'],
      { queryParams: { assessment_id: assessment.id, step: this.currentStepIndex() } },
    );
  }

  archiveNote(note: Note): void {
    this.confirmationDialog
      .confirm({
        title: 'Archive this note?',
        message: 'It will be hidden from the active timeline, but not deleted.',
        confirmText: 'Archive',
        destructive: true,
      })
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.notesService.archive(note.id).subscribe(() => {
          this.notes.update((notes) => notes.filter((item) => item.id !== note.id));
        });
      });
  }

  unarchiveNote(note: Note): void {
    this.notesService.unarchive(note.id).subscribe((updated) => {
      this.notes.update((notes) => [...notes.filter((item) => item.id !== note.id), updated]);
    });
  }

  goToStep(index: number): void {
    const count = this.stepCount();
    this.currentStepIndex.set(count ? Math.min(Math.max(index, 0), count - 1) : 0);
  }

  previousStep(): void {
    this.goToStep(this.currentStepIndex() - 1);
  }

  nextStep(): void {
    this.goToStep(this.currentStepIndex() + 1);
  }

  setRating(rating: AssessmentRating, value: Rating): void {
    rating.rating = value;
    this.persistRating(rating.id, value, rating.justification ?? '');
  }

  onJustificationChange(rating: AssessmentRating): void {
    this.justificationChange$.next({
      ratingId: rating.id,
      rating: rating.rating,
      justification: rating.justification ?? '',
    });
  }

  private persistRating(ratingId: number, rating: Rating, justification: string): void {
    const assessment = this.assessment();
    if (!assessment) return;
    this.assessmentsService
      .updateRating(assessment.id, ratingId, { rating, justification: justification || null })
      .subscribe();
  }

  saveLookingAhead(): void {
    const assessment = this.assessment();
    if (!assessment) return;
    this.assessmentsService
      .update(assessment.id, {
        working_toward: assessment.working_toward ?? '',
        need_support: assessment.need_support ?? '',
      })
      .subscribe();
  }

  finalize(): void {
    const assessment = this.assessment();
    if (!assessment) return;
    this.assessmentsService
      .update(assessment.id, { status: 'final' })
      .subscribe((updated) => this.assessment.set(updated));
  }

  archive(): void {
    const assessment = this.assessment();
    if (!assessment) return;
    this.confirmationDialog
      .confirm({
        title: 'Archive this assessment?',
        message: "It will be hidden from the person's active list, but not deleted.",
        confirmText: 'Archive',
        destructive: true,
      })
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.assessmentsService.archive(assessment.id).subscribe((updated) => this.assessment.set(updated));
      });
  }

  exportUrl(): string {
    return this.assessmentsService.exportUrl(this.assessmentId);
  }
}
