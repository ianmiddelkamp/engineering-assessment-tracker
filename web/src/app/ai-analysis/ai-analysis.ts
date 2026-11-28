import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Person } from '../models/person';
import { Competency } from '../models/rubric';
import { AiAnalysisService, CompetencyEvent } from '../services/ai-analysis.service';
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
    NoteValueRating,
  ],
  templateUrl: './ai-analysis.html',
  styleUrl: './ai-analysis.scss',
})
export class AiAnalysis {
  private fb = inject(FormBuilder);
  private snackBar = inject(MatSnackBar);
  private aiService = inject(AiAnalysisService);
  private notesService = inject(NotesService);
  private peopleService = inject(PeopleService);
  private rubricService = inject(RubricService);

  people = signal<Person[]>([]);
  competencies = signal<Competency[]>([]);
  events = signal<CompetencyEvent[]>([]);
  loading = signal(false);
  analysisError = signal<string | null>(null);
  savedNoteIds = signal<Set<number>>(new Set());
  valueRatings = signal<Map<number, number>>(new Map());

  contentForm = this.fb.nonNullable.group({
    content: ['', Validators.required],
    source_ref: [''],
  });

  constructor() {
    this.peopleService.list().subscribe((p) => this.people.set(p));
    this.rubricService.getCompetencies().subscribe((c) => this.competencies.set(c));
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
    this.events.set([]);
    this.savedNoteIds.set(new Set());
    this.valueRatings.set(new Map());

    this.aiService.analyze(content).subscribe({
      next: (events) => {
        this.loading.set(false);
        this.events.set(events);
        this.valueRatings.set(new Map());
        if (events.length === 0) {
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
  }
}
