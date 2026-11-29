import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { API_BASE_URL } from '../api-base-url';

export interface CompetencyEvent {
  analyze_response_event_id: number;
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
  analyzeResponseId: number;
  events: CompetencyEvent[];
  suggestedPeople: SuggestedPerson[];
}

@Injectable({ providedIn: 'root' })
export class AiAnalysisService {
  private http = inject(HttpClient);

  analyze(content: string, sourceRef?: string): Observable<AnalysisResult> {
    return this.http
      .post<{ analyze_response_id: number; events: CompetencyEvent[]; suggested_people: SuggestedPerson[] }>(
        `${API_BASE_URL}/analyze`,
        { content, source_ref: sourceRef || null }
      )
      .pipe(map((r) => ({ analyzeResponseId: r.analyze_response_id, events: r.events, suggestedPeople: r.suggested_people })));
  }

  calibrate(body: string, competencyName: string, polarity: 'strong' | 'weak', analyzeResponseEventId?: number): Observable<void> {
    return this.http.post<void>(`${API_BASE_URL}/calibrate`, {
      body,
      competency_name: competencyName,
      polarity,
      analyze_response_event_id: analyzeResponseEventId ?? null,
    });
  }
}
