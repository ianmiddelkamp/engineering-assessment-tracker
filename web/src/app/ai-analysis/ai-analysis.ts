import { Component, inject, signal, computed } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Person } from '../models/person';
import { Competency, Level } from '../models/rubric';
import { AiAnalysisService, CompetencyEvent, SuggestedPerson } from '../services/ai-analysis.service';
import { NotesService } from '../services/notes.service';
import { PeopleService } from '../services/people.service';
import { RubricService } from '../services/rubric.service';
import { NoteValueRating } from '../shared/note-value-rating/note-value-rating';

@Component({
  selector: 'app-ai-analysis',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatDividerModule,
    MatSelectModule,
    NoteValueRating,
  ],
  templateUrl: './ai-analysis.html',
  styleUrl: './ai-analysis.scss',
})
export class AiAnalysis {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private aiService = inject(AiAnalysisService);
  private notesService = inject(NotesService);
  private peopleService = inject(PeopleService);
  private rubricService = inject(RubricService);

  people = signal<Person[]>([]);
  competencies = signal<Competency[]>([]);
  levels = signal<Level[]>([]);
  events = signal<CompetencyEvent[]>([]);
  suggestedPeople = signal<SuggestedPerson[]>([]);
  addedPeopleNames = signal<Set<string>>(new Set());
  loading = signal(false);
  analysisError = signal<string | null>(null);
  analyzeResponseId = signal<number | null>(null);
  savedNoteIds = signal<Set<number>>(new Set());
  valueRatings = signal<Map<number, number>>(new Map());
  calibratingIndices = signal<Set<number>>(new Set());
  addPersonForms = signal<Record<string, import('@angular/forms').FormGroup>>({});

  knownNames = computed(() => new Set(this.people().map((p) => p.name.toLowerCase())));

  contentForm = this.fb.nonNullable.group({
    content: ['', Validators.required],
    source_ref: [''],
  });

  constructor() {
    this.peopleService.list().subscribe((p) => this.people.set(p));
    this.rubricService.getCompetencies().subscribe((c) => this.competencies.set(c));
    this.rubricService.getLevels().subscribe((l) => this.levels.set(l));
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => this.contentForm.patchValue({ content: reader.result as string });
    reader.readAsText(file);
    input.value = '';
  }

  analyze(): void {
    const { content } = this.contentForm.getRawValue();
    if (!content) return;

    this.loading.set(true);
    this.analysisError.set(null);
    this.analyzeResponseId.set(null);
    this.events.set([]);
    this.suggestedPeople.set([]);
    this.addedPeopleNames.set(new Set());
    this.savedNoteIds.set(new Set());
    this.valueRatings.set(new Map());
    this.calibratingIndices.set(new Set());

    const { source_ref } = this.contentForm.getRawValue();
    this.aiService.analyze(content, source_ref).subscribe({
      next: ({ analyzeResponseId, events, suggestedPeople }) => {
        this.loading.set(false);
        this.analyzeResponseId.set(analyzeResponseId);
        this.router.navigate(['/analyze-responses', analyzeResponseId]);
        this.events.set(events);
        this.suggestedPeople.set(suggestedPeople);
        this.addedPeopleNames.set(new Set());
        this.valueRatings.set(new Map());
        const forms: Record<string, import('@angular/forms').FormGroup> = {};
        suggestedPeople.forEach((p) => {
          forms[p.name] = this.fb.group({
            current_level_id: [null as number | null, Validators.required],
          });
        });
        this.addPersonForms.set(forms);
        if (events.length === 0 && suggestedPeople.length === 0) {
          this.snackBar.open('No competency events found in this content.', 'Dismiss', { duration: 4000 });
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.analysisError.set(err.error?.error ?? 'Analysis failed — check the server logs.');
      },
    });
  }

  saveNote(event: CompetencyEvent, index: number): void {
    const person = this.people().find(
      (p) => p.name.toLowerCase() === event.person_name.toLowerCase(),
    );
    if (!person) {
      this.snackBar.open(`Person "${event.person_name}" not found.`, 'Dismiss', { duration: 4000 });
      return;
    }

    const competency = this.competencies().find(
      (c) => c.name.toLowerCase() === event.competency_name.toLowerCase(),
    );

    this.notesService
      .create(person.id, {
        competency_id: competency?.id ?? null,
        body: event.suggested_note_body,
        occurred_on: event.occurred_on || new Date().toISOString().split('T')[0],
        value_rating: this.valueRatings().get(index) ?? null,
        evidence_excerpt: event.evidence_excerpt,
        evidence_source_ref: this.contentForm.controls.source_ref.value.trim(),
        evidence_only: true,
        analyze_response_event_id: event.analyze_response_event_id,
      })
      .subscribe({
        next: () => {
          const updated = new Set(this.savedNoteIds());
          updated.add(index);
          this.savedNoteIds.set(updated);
          this.snackBar.open('Note saved.', 'Dismiss', { duration: 3000 });
        },
        error: () => {
          this.snackBar.open('Failed to save note.', 'Dismiss', { duration: 4000 });
        },
      });
  }

  isPersonKnown(personName: string): boolean {
    return this.knownNames().has(personName.toLowerCase()) || this.addedPeopleNames().has(personName.toLowerCase());
  }

  levelIdControlFor(name: string) {
    return (this.addPersonForms()[name])?.controls['current_level_id'] as import('@angular/forms').FormControl<number | null> | undefined;
  }

  addPerson(suggested: SuggestedPerson): void {
    const form = this.addPersonForms()[suggested.name];
    if (!form || form.invalid) return;
    const levelId = form.getRawValue().current_level_id!;
    this.peopleService
      .create({ name: suggested.name, current_level_id: levelId })
      .subscribe((person) => {
        this.people.update((p) => [...p, person]);
        const updated = new Set(this.addedPeopleNames());
        updated.add(suggested.name.toLowerCase());
        this.addedPeopleNames.set(updated);
      });
  }

  isSaved(index: number): boolean {
    return this.savedNoteIds().has(index);
  }

  setValueRating(index: number, rating: number | null): void {
    const updated = new Map(this.valueRatings());
    if (rating === null) {
      updated.delete(index);
    } else {
      updated.set(index, rating);
    }
    this.valueRatings.set(updated);

    if (rating === 1 || rating === 5) {
      const event = this.events()[index];
      if (!event) return;
      const polarity: 'strong' | 'weak' = rating === 5 ? 'strong' : 'weak';

      const calibrating = new Set(this.calibratingIndices());
      calibrating.add(index);
      this.calibratingIndices.set(calibrating);

      this.aiService.calibrate(event.suggested_note_body, event.competency_name, polarity, event.analyze_response_event_id).subscribe({
        next: () => {
          const done = new Set(this.calibratingIndices());
          done.delete(index);
          this.calibratingIndices.set(done);
        },
        error: () => {
          const done = new Set(this.calibratingIndices());
          done.delete(index);
          this.calibratingIndices.set(done);
        },
      });
    }
  }
}
