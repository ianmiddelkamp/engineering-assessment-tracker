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

@Injectable({ providedIn: 'root' })
export class AiAnalysisService {
  private http = inject(HttpClient);

  analyze(content: string): Observable<CompetencyEvent[]> {
    return this.http
      .post<{ events: CompetencyEvent[] }>(`${API_BASE_URL}/analyze`, { content })
      .pipe(map((r) => r.events));
  }
}
