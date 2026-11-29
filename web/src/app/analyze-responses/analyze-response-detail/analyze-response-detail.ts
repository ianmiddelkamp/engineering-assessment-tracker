import { Component, inject, signal, computed } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Competency } from '../../models/rubric';
import { Person } from '../../models/person';
import { AiAnalysisService } from '../../services/ai-analysis.service';
import { AnalyzeResponsesService, AnalyzeResponseDetail as AnalyzeResponseDetailData, AnalyzeResponseEventDetail } from '../../services/analyze-responses.service';
import { NotesService } from '../../services/notes.service';
import { PeopleService } from '../../services/people.service';
import { RubricService } from '../../services/rubric.service';
import { NoteValueRating } from '../../shared/note-value-rating/note-value-rating';

@Component({
  selector: 'app-analyze-response-detail',
  imports: [RouterLink, DatePipe, MatButtonModule, MatCardModule, MatIconModule, NoteValueRating],
  templateUrl: './analyze-response-detail.html',
  styleUrl: './analyze-response-detail.scss',
})
export class AnalyzeResponseDetail {
  private service = inject(AnalyzeResponsesService);
  private notesService = inject(NotesService);
  private peopleService = inject(PeopleService);
  private rubricService = inject(RubricService);
  private aiService = inject(AiAnalysisService);
  private snackBar = inject(MatSnackBar);
  private route = inject(ActivatedRoute);

  response = signal<AnalyzeResponseDetailData | null>(null);
  people = signal<Person[]>([]);
  competencies = signal<Competency[]>([]);
  showContent = signal(false);

  // per-event index state (index = position in response.events array)
  savedEventIds = signal<Set<number>>(new Set());
  valueRatings = signal<Map<number, number>>(new Map());
  calibratingIndices = signal<Set<number>>(new Set());

  knownNames = computed(() => new Set(this.people().map((p) => p.name.toLowerCase())));

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.service.get(id).subscribe((r) => {
      this.response.set(r);
      // pre-populate ratings from already-saved events
      const ratings = new Map<number, number>();
      const savedIds = new Set<number>();
      r.events.forEach((e, i) => {
        if (e.value_rating) ratings.set(i, e.value_rating);
        if (e.note_id) savedIds.add(i);
      });
      this.valueRatings.set(ratings);
      this.savedEventIds.set(savedIds);
    });
    this.peopleService.list().subscribe((p) => this.people.set(p));
    this.rubricService.getCompetencies().subscribe((c) => this.competencies.set(c));
  }

  isPersonKnown(personName: string): boolean {
    return this.knownNames().has(personName.toLowerCase());
  }

  isSaved(index: number): boolean {
    return this.savedEventIds().has(index);
  }

  setValueRating(index: number, event: AnalyzeResponseEventDetail, rating: number | null): void {
    const updated = new Map(this.valueRatings());
    if (rating === null) {
      updated.delete(index);
    } else {
      updated.set(index, rating);
    }
    this.valueRatings.set(updated);

    // persist rating on the event record immediately
    this.service.updateEventRating(event.id, rating).subscribe();

    const isCalibrationRating = rating === 1 || rating === 5;

    if (event.note_id) {
      // saved note — backend after_save handles calibration; we just show the indicator
      if (!isCalibrationRating) {
        // moving away from 1/5: reset so re-rating to 1/5 can re-fire
        this.patchEventLocal(index, { calibration_fired: false });
      } else if (!event.calibration_fired) {
        // show calibrating while note update is in-flight
        this.addCalibrating(index);
        this.notesService.update(event.note_id, { value_rating: rating }).subscribe({
          next: () => {
            this.patchEventLocal(index, { calibration_fired: true });
            this.removeCalibrating(index);
          },
          error: () => this.removeCalibrating(index),
        });
        return;
      }
      this.notesService.update(event.note_id, { value_rating: rating }).subscribe();
      return;
    }

    // unsaved event — reset fired flag when moving away from 1/5
    if (!isCalibrationRating && event.calibration_fired) {
      this.patchEventLocal(index, { calibration_fired: false });
    }

    // unsaved event — fire calibration directly
    if (isCalibrationRating && !event.calibration_fired) {
      const polarity: 'strong' | 'weak' = rating === 5 ? 'strong' : 'weak';
      this.addCalibrating(index);
      this.aiService.calibrate(event.suggested_note_body, event.competency_name, polarity, event.id).subscribe({
        next: () => {
          this.patchEventLocal(index, { calibration_fired: true });
          this.removeCalibrating(index);
        },
        error: () => this.removeCalibrating(index),
      });
    }
  }

  private addCalibrating(index: number): void {
    const s = new Set(this.calibratingIndices()); s.add(index); this.calibratingIndices.set(s);
  }

  private removeCalibrating(index: number): void {
    const s = new Set(this.calibratingIndices()); s.delete(index); this.calibratingIndices.set(s);
  }

  private patchEventLocal(index: number, patch: Partial<AnalyzeResponseEventDetail>): void {
    const r = this.response();
    if (!r) return;
    const events = [...r.events];
    events[index] = { ...events[index], ...patch };
    this.response.set({ ...r, events });
  }

  saveNote(event: AnalyzeResponseEventDetail, index: number): void {
    const person = this.people().find((p) => p.name.toLowerCase() === event.person_name.toLowerCase());
    if (!person) {
      this.snackBar.open(`Person "${event.person_name}" not found.`, 'Dismiss', { duration: 4000 });
      return;
    }
    const competency = this.competencies().find((c) => c.name.toLowerCase() === event.competency_name.toLowerCase());
    const sourceRef = this.response()?.source_ref ?? '';

    this.notesService.create(person.id, {
      competency_id: competency?.id ?? null,
      body: event.suggested_note_body,
      occurred_on: event.occurred_on || new Date().toISOString().split('T')[0],
      value_rating: this.valueRatings().get(index) ?? null,
      evidence_excerpt: event.evidence_excerpt ?? '',
      evidence_source_ref: sourceRef,
      evidence_only: true,
      analyze_response_event_id: event.id,
    }).subscribe({
      next: () => {
        const updated = new Set(this.savedEventIds());
        updated.add(index);
        this.savedEventIds.set(updated);
        this.snackBar.open('Note saved.', 'Dismiss', { duration: 3000 });
      },
      error: () => this.snackBar.open('Failed to save note.', 'Dismiss', { duration: 4000 }),
    });
  }
}
