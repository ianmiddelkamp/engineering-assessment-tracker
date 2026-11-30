import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatNativeDateModule } from '@angular/material/core';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Evidence } from '../../models/evidence';
import { Competency } from '../../models/rubric';
import { Note, Person } from '../../models/person';
import { CompetencyLevelScroller } from '../../shared/competency-level-scroller/competency-level-scroller';
import { EvidenceListItem } from '../../shared/evidence-list-item/evidence-list-item';
import { EvidenceService } from '../../services/evidence.service';
import { NotesService } from '../../services/notes.service';
import { PeopleService } from '../../services/people.service';
import { RubricService } from '../../services/rubric.service';
import { NoteValueRating } from '../../shared/note-value-rating/note-value-rating';

@Component({
  selector: 'app-note-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatNativeDateModule,
    MatSelectModule,
    MatTooltipModule,
    EvidenceListItem,
    NoteValueRating,
    CompetencyLevelScroller,
  ],
  templateUrl: './note-form.html',
  styleUrl: './note-form.scss',
})
export class NoteForm {
  /** At least one of text/link is required - either alone is a valid piece of evidence. */
  private static requireTextOrLink(group: AbstractControl): ValidationErrors | null {
    const { raw_content, source_ref } = group.value as { raw_content: string; source_ref: string };
    return raw_content?.trim() || source_ref?.trim() ? null : { textOrLinkRequired: true };
  }

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private notesService = inject(NotesService);
  private evidenceService = inject(EvidenceService);
  private rubricService = inject(RubricService);
  private peopleService = inject(PeopleService);
  private fb = inject(FormBuilder);

  personId = Number(this.route.snapshot.paramMap.get('id'));
  noteId = this.route.snapshot.paramMap.get('noteId') ? Number(this.route.snapshot.paramMap.get('noteId')) : null;
  isEditing = this.noteId !== null;
  returnAssessmentId = this.queryPositiveInteger('assessment_id');
  returnStep = this.queryNonNegativeInteger('step') ?? 0;
  initialCompetencyId = this.queryPositiveInteger('competency_id');

  competencies = signal<Competency[]>([]);
  person = signal<Person | null>(null);
  levelOrderById = signal<Map<number, number>>(new Map());
  evidences = signal<Evidence[]>([]);
  showEvidenceForm = signal(false);

  form = this.fb.nonNullable.group({
    competency_id: [null as number | null],
    occurred_on: [new Date(), Validators.required],
    body: ['', Validators.required],
    value_rating: [null as number | null],
  });

  evidenceForm = this.fb.nonNullable.group(
    {
      raw_content: [''],
      source_ref: [''],
    },
    { validators: NoteForm.requireTextOrLink },
  );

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

    if (this.noteId === null && this.initialCompetencyId !== null) {
      this.form.controls.competency_id.setValue(this.initialCompetencyId);
    }

    if (this.noteId !== null) {
      this.loadNote(this.noteId);
    }
  }

  private queryPositiveInteger(name: string): number | null {
    const raw = this.route.snapshot.queryParamMap.get(name);
    const value = Number(raw);
    return raw && Number.isSafeInteger(value) && value > 0 ? value : null;
  }

  private queryNonNegativeInteger(name: string): number | null {
    const raw = this.route.snapshot.queryParamMap.get(name);
    const value = Number(raw);
    return raw && Number.isSafeInteger(value) && value >= 0 ? value : null;
  }

  cancelAssessmentNote(): void {
    if (this.returnAssessmentId === null) return;
    this.router.navigate(['/assessments', this.returnAssessmentId], {
      queryParams: { step: this.returnStep },
    });
  }

  private loadNote(noteId: number): void {
    this.notesService.get(noteId).subscribe((note: Note) => {
      this.form.patchValue({
        competency_id: note.competency_id,
        occurred_on: new Date(`${note.occurred_on}T00:00:00`),
        body: note.body,
        value_rating: note.value_rating,
      });
      this.evidences.set(note.evidences);
    });
  }

  submit(): void {
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    const payload = {
      competency_id: value.competency_id,
      body: value.body,
      occurred_on: value.occurred_on.toISOString().slice(0, 10),
      value_rating: value.value_rating,
    };

    if (this.noteId !== null) {
      this.notesService.update(this.noteId, payload).subscribe(() => {
        if (this.returnAssessmentId !== null) {
          this.router.navigate(['/assessments', this.returnAssessmentId], {
            queryParams: { step: this.returnStep },
          });
        } else {
          this.router.navigate(['/people', this.personId]);
        }
      });
      return;
    }

    this.notesService.create(this.personId, payload).subscribe((note) => {
      if (this.returnAssessmentId !== null) {
        this.router.navigate(['/assessments', this.returnAssessmentId], {
          queryParams: { step: this.returnStep },
        });
        return;
      }

      // Evidence items need a note to attach to, so a brand-new note lands straight in its own
      // edit page instead of back on the person - that's where "add evidence" actually works.
      this.router.navigate(['/people', this.personId, 'notes', note.id, 'edit']);
    });
  }

  addEvidence(): void {
    if (this.evidenceForm.invalid || this.noteId === null) return;
    const value = this.evidenceForm.getRawValue();
    this.evidenceService
      .addToNote(this.noteId, {
        raw_content: value.raw_content.trim() || null,
        source_ref: value.source_ref.trim() || null,
      })
      .subscribe((evidence) => {
        this.evidences.set([...this.evidences(), evidence]);
        this.evidenceForm.reset({ raw_content: '', source_ref: '' });
        this.showEvidenceForm.set(false);
      });
  }

  removeEvidence(evidence: Evidence): void {
    this.evidenceService.delete(evidence.id).subscribe(() => {
      this.evidences.set(this.evidences().filter((e) => e.id !== evidence.id));
    });
  }
}
