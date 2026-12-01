import { Component, inject, signal, computed } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Competency, Level } from '../../models/rubric';
import { Person } from '../../models/person';
import { AiAnalysisService } from '../../services/ai-analysis.service';
import { AnalyzeResponsesService, AnalyzeResponseDetail as AnalyzeResponseDetailData, AnalyzeResponseEventDetail } from '../../services/analyze-responses.service';
import { NotesService } from '../../services/notes.service';
import { PeopleService } from '../../services/people.service';
import { RubricService } from '../../services/rubric.service';
import { ConfirmationDialogService } from '../../shared/dialogs/confirmation-dialog.service';
import { NoteValueRating } from '../../shared/note-value-rating/note-value-rating';
import { PersonAvatar } from '../../shared/person-avatar/person-avatar';
import { PersonForm, PersonFormValue } from '../../shared/person-form/person-form';
import { CompetencyLevelScroller } from '../../shared/competency-level-scroller/competency-level-scroller';

interface PersonLink {
  id: number;
  personId: number;
  sourceName: string;
  personName: string;
  avatarUrl: string | null;
  aliasCreated: boolean;
}

@Component({
  selector: 'app-analyze-response-detail',
  imports: [RouterLink, DatePipe, MatButtonModule, MatCardModule, MatIconModule, MatTooltipModule, NoteValueRating, PersonAvatar, PersonForm, CompetencyLevelScroller],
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
  private confirmationDialog = inject(ConfirmationDialogService);
  private route = inject(ActivatedRoute);

  response = signal<AnalyzeResponseDetailData | null>(null);
  people = signal<Person[]>([]);
  competencies = signal<Competency[]>([]);
  levels = signal<Level[]>([]);
  levelOrderById = signal<Map<number, number>>(new Map());
  expandedScrollerIndices = signal<Set<number>>(new Set());
  showContent = signal(false);
  selectedPersonIds = signal<Record<string, number | null>>({});
  aliasNames = signal<Set<string>>(new Set());
  editingPerson = signal<Person | null>(null);

  savedEventIds = signal<Set<number>>(new Set());
  valueRatings = signal<Map<number, number>>(new Map());
  calibratingIndices = signal<Set<number>>(new Set());

  personLinks = computed(() => {
    return (this.response()?.person_links ?? [])
      .filter((link) => link.link_type === 'user')
      .map((link) => ({
        id: link.id,
        personId: link.person_id,
        sourceName: link.source_name,
        personName: link.person_name,
        avatarUrl: link.person_avatar_url,
        aliasCreated: link.alias_created,
      }));
  });

  unknownPeople = computed(() => {
    const r = this.response();
    if (!r) return [];
    const known = new Set(this.people().map((p) => p.name.toLowerCase()));
    const seen = new Set<string>();
    return r.events
      .filter((e) => {
        const key = e.person_name.toLowerCase();
        if (e.person_id || (!e.person_link_removed && known.has(key)) || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((e) => ({ name: e.person_name, parts: e.person_name_parts }));
  });

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.rubricService.getLevels().subscribe((levels) => {
      this.levels.set(levels);
      this.levelOrderById.set(new Map(levels.map((l) => [l.id, l.display_order])));
    });
    this.service.get(id).subscribe((r) => {
      this.response.set(r);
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

  addPerson(name: string, value: PersonFormValue): void {
    this.peopleService.create({
      first_name: value.first_name,
      last_name: value.last_name,
      title: value.title,
      current_level_id: value.current_level_id,
      avatar_url: value.avatar_url,
    }).subscribe({
      next: (person) => {
        const finish = (p: Person) => {
          this.people.update((list) => [...list, p]);
          this.linkSuggestedPerson(name, p.id, false);
        };
        if (value.avatar_file) {
          this.peopleService.uploadAvatar(person.id, value.avatar_file).subscribe({
            next: finish,
            error: () => {
              finish(person);
              this.snackBar.open('Person was created, but avatar upload failed.', 'Dismiss', { duration: 4000 });
            },
          });
        } else {
          finish(person);
        }
      },
      error: () => this.snackBar.open('Failed to add person.', 'Dismiss', { duration: 4000 }),
    });
  }

  selectPersonFromDropdown(name: string, event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.selectedPersonIds.update((selected) => ({
        ...selected,
        [name.toLowerCase()]: target.value ? Number(target.value) : null,
      }));
    }
  }

  toggleAlias(name: string): void {
    this.aliasNames.update((aliases) => {
      const updated = new Set(aliases);
      const key = name.toLowerCase();
      updated.has(key) ? updated.delete(key) : updated.add(key);
      return updated;
    });
  }

  linkSuggestedPerson(name: string, personId: number, addAsAlias: boolean): void {
    const key = name.toLowerCase();
    const event = this.response()?.events.find((e) => e.person_name.toLowerCase() === key);
    if (!event) return;
    this.service.linkPerson(event.id, personId, addAsAlias).subscribe({
      next: ({ person_link }) => this.response.update((response) => response && ({
        ...response,
        person_links: [
          ...response.person_links.filter((link) => link.id !== person_link.id),
          person_link,
        ],
        events: response.events.map((e) => e.person_name.toLowerCase() === key
          ? {
            ...e,
            person_id: person_link.person_id,
            person_linked_by_user: true,
            original_person_name: person_link.source_name,
            person_alias_created: person_link.alias_created,
            person_link_removed: false,
            person_name: person_link.person_name,
            person_avatar_url: person_link.person_avatar_url,
          }
          : e),
      })),
      error: () => this.snackBar.open(`Failed to link ${name}.`, 'Dismiss', { duration: 4000 }),
    });
  }

  removePersonLink(link: PersonLink): void {
    this.confirmationDialog.confirm({
      title: 'Remove this link?',
      message: link.aliasCreated
        ? `Events for "${link.sourceName}" will be unlinked and the alias will be removed.`
        : `Events for "${link.sourceName}" will be unlinked and restored to that name.`,
      confirmText: 'Remove link',
      destructive: true,
    }).subscribe((confirmed) => {
      if (!confirmed) return;
      this.service.unlinkPerson(link.id).subscribe({
        next: () => this.response.update((response) => response && ({
          ...response,
          person_links: response.person_links.filter((item) => item.id !== link.id),
          events: response.events.map((event) => {
            const originalName = event.original_person_name ?? event.person_name;
            if (event.person_id !== link.personId || originalName.toLowerCase() !== link.sourceName.toLowerCase()) return event;
            return {
              ...event,
              person_id: null,
              person_linked_by_user: false,
              person_name: originalName,
              person_avatar_url: null,
              original_person_name: null,
              person_alias_created: false,
              person_link_removed: true,
            };
          }),
        })),
        error: () => this.snackBar.open('Failed to remove person link.', 'Dismiss', { duration: 4000 }),
      });
    });
  }

  savePerson(value: PersonFormValue): void {
    const person = this.editingPerson();
    if (!person) return;
    const base = this.peopleService.update(person.id, {
      first_name: value.first_name,
      last_name: value.last_name,
      title: value.title,
      current_level_id: value.current_level_id,
      avatar_url: value.avatar_url,
    });
    const finish = (p: Person) => {
      this.people.update((list) => list.map((x) => x.id === p.id ? p : x));
      this.editingPerson.set(null);
    };
    if (value.avatar_file) {
      base.subscribe(() => this.peopleService.uploadAvatar(person.id, value.avatar_file!).subscribe(finish));
    } else {
      base.subscribe(finish);
    }
  }

  competencyByName(name: string): Competency | null {
    return this.competencies().find((c) => c.name.toLowerCase() === name.toLowerCase()) ?? null;
  }

  levelIdForPerson(event: AnalyzeResponseEventDetail): number {
    const p = this.personForEvent(event);
    return p?.current_level_id ?? (this.levels()[0]?.id ?? 0);
  }

  toggleScroller(index: number): void {
    const s = new Set(this.expandedScrollerIndices());
    s.has(index) ? s.delete(index) : s.add(index);
    this.expandedScrollerIndices.set(s);
  }

  personByName(name: string): Person | null {
    const key = name.toLowerCase();
    return this.people().find((p) => p.name.toLowerCase() === key) ?? null;
  }

  personForEvent(event: AnalyzeResponseEventDetail): Person | null {
    return this.people().find((p) => p.id === event.person_id) ?? this.personByName(event.person_name);
  }

  isSaved(index: number): boolean {
    return this.savedEventIds().has(index);
  }

  setValueRating(index: number, event: AnalyzeResponseEventDetail, rating: number | null): void {
    const updated = new Map(this.valueRatings());
    if (rating === null) updated.delete(index);
    else updated.set(index, rating);
    this.valueRatings.set(updated);

    this.service.updateEventRating(event.id, rating).subscribe();

    const isCalibrationRating = rating === 1 || rating === 5;

    if (event.note_id) {
      if (!isCalibrationRating) {
        this.patchEventLocal(index, { calibration_fired: false });
      } else if (!event.calibration_fired) {
        this.addCalibrating(index);
        this.notesService.update(event.note_id, { value_rating: rating }).subscribe({
          next: () => { this.patchEventLocal(index, { calibration_fired: true }); this.removeCalibrating(index); },
          error: () => this.removeCalibrating(index),
        });
        return;
      }
      this.notesService.update(event.note_id, { value_rating: rating }).subscribe();
      return;
    }

    if (!isCalibrationRating && event.calibration_fired) {
      this.patchEventLocal(index, { calibration_fired: false });
    }

    if (isCalibrationRating && !event.calibration_fired) {
      const polarity: 'strong' | 'weak' = rating === 5 ? 'strong' : 'weak';
      this.addCalibrating(index);
      this.aiService.calibrate(event.suggested_note_body, event.competency_name, polarity, event.id).subscribe({
        next: () => { this.patchEventLocal(index, { calibration_fired: true }); this.removeCalibrating(index); },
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
    const person = this.personForEvent(event);
    if (!person) {
      this.snackBar.open(`Person "${event.person_name}" not found.`, 'Dismiss', { duration: 4000 });
      return;
    }
    const competency = this.competencies().find((c) => c.name.toLowerCase() === event.competency_name.toLowerCase());
    this.notesService.create(person.id, {
      competency_id: competency?.id ?? null,
      body: event.suggested_note_body,
      occurred_on: event.occurred_on || new Date().toISOString().split('T')[0],
      value_rating: this.valueRatings().get(index) ?? null,
      evidence_excerpt: event.evidence_excerpt ?? '',
      evidence_source_ref: this.response()?.source_ref ?? '',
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
