import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatExpansionModule } from '@angular/material/expansion';
import { debounceTime, Subject } from 'rxjs';
import { Assessment, AssessmentRating, Rating, RATING_LABELS } from '../../models/assessment';
import { Competency, RubricDescriptor } from '../../models/rubric';
import { Note, Person } from '../../models/person';
import { AssessmentsService } from '../../services/assessments.service';
import { NotesService } from '../../services/notes.service';
import { PeopleService } from '../../services/people.service';
import { RubricService } from '../../services/rubric.service';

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
    MatExpansionModule,
  ],
  templateUrl: './assessment-form.html',
  styleUrl: './assessment-form.scss',
})
export class AssessmentForm {
  private route = inject(ActivatedRoute);
  private assessmentsService = inject(AssessmentsService);
  private rubricService = inject(RubricService);
  private notesService = inject(NotesService);
  private peopleService = inject(PeopleService);

  readonly ratingOptions: Rating[] = ['no_basis', 'approaching', 'meeting', 'exceeding'];
  readonly ratingLabels = RATING_LABELS;

  assessmentId = Number(this.route.snapshot.paramMap.get('id'));

  assessment = signal<Assessment | null>(null);
  person = signal<Person | null>(null);
  competencies = signal<Competency[]>([]);
  notes = signal<Note[]>([]);
  levelOrderById = signal<Map<number, number>>(new Map());

  isFinal = computed(() => this.assessment()?.status === 'final');
  isArchived = computed(() => this.assessment()?.status === 'archived');
  isReadOnly = computed(() => this.isFinal() || this.isArchived());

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
      this.notesService.listForPerson(assessment.person_id).subscribe((notes) => this.notes.set(notes));
      this.peopleService.get(assessment.person_id).subscribe((person) => this.person.set(person));
    });
    this.rubricService.getCompetencies().subscribe((c) => this.competencies.set(c));
    this.rubricService
      .getLevels()
      .subscribe((levels) => this.levelOrderById.set(new Map(levels.map((l) => [l.id, l.display_order]))));
  }

  /** Current level plus one level either side, for quick "am I over/underselling this" context. */
  nearbyDescriptors(competencyId: number): (RubricDescriptor & { isCurrent: boolean })[] {
    const assessment = this.assessment();
    const competency = this.competencies().find((c) => c.id === competencyId);
    const orderById = this.levelOrderById();
    if (!assessment || !competency || !orderById.size) return [];

    const currentOrder = orderById.get(assessment.level_id);
    if (currentOrder === undefined) return [];

    return competency.rubric_descriptors
      .map((d) => ({ ...d, order: orderById.get(d.level_id) ?? 0 }))
      .filter((d) => Math.abs(d.order - currentOrder) <= 1)
      .sort((a, b) => a.order - b.order)
      .map((d) => ({ ...d, isCurrent: d.level_id === assessment.level_id }));
  }

  /** Full rubric range for this competency, for when -1/+1 isn't enough context. */
  allDescriptors(competencyId: number): (RubricDescriptor & { isCurrent: boolean })[] {
    const assessment = this.assessment();
    const competency = this.competencies().find((c) => c.id === competencyId);
    const orderById = this.levelOrderById();
    if (!assessment || !competency) return [];

    return competency.rubric_descriptors
      .map((d) => ({ ...d, order: orderById.get(d.level_id) ?? 0 }))
      .sort((a, b) => a.order - b.order)
      .map((d) => ({ ...d, isCurrent: d.level_id === assessment.level_id }));
  }

  notesFor(competencyId: number): Note[] {
    return this.notes().filter((n) => n.competency_id === competencyId);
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
    if (!confirm('Archive this assessment? It will be hidden from the person\'s active list.')) return;
    this.assessmentsService.archive(assessment.id).subscribe((updated) => this.assessment.set(updated));
  }

  exportUrl(): string {
    return this.assessmentsService.exportUrl(this.assessmentId);
  }
}
