import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { API_BASE_URL } from '../api-base-url';

export interface CompetencyEvent {
  person_name: string;
  competency_name: string;
  event_summary: string;
  suggested_note_body: string;
  evidence_excerpt: string;
  occurred_on: string;
}

export interface SuggestedPerson {
  name: string;
}

export interface AnalysisResult {
  events: CompetencyEvent[];
  suggestedPeople: SuggestedPerson[];
}

@Injectable({ providedIn: 'root' })
export class AiAnalysisService {
  private http = inject(HttpClient);

  analyze(content: string): Observable<AnalysisResult> {
    return this.http
      .post<{ events: CompetencyEvent[]; suggested_people: SuggestedPerson[] }>(`${API_BASE_URL}/analyze`, { content })
      .pipe(map((r) => ({ events: r.events, suggestedPeople: r.suggested_people })));
  }

  calibrate(body: string, competencyName: string, polarity: 'strong' | 'weak'): Observable<void> {
    return this.http.post<void>(`${API_BASE_URL}/calibrate`, {
      body,
      competency_name: competencyName,
      polarity,
    });
  }
}
