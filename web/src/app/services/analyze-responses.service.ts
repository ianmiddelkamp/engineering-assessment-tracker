import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api-base-url';

export interface AnalyzeResponseSummary {
  id: number;
  source_ref: string | null;
  created_at: string;
  event_count: number;
  saved_count: number;
}

export interface AnalyzeResponseEventDetail {
  id: number;
  person_id: number | null;
  person_linked_by_user: boolean;
  person_name: string;
  person_link_removed: boolean;
  original_person_name: string | null;
  person_alias_created: boolean;
  person_avatar_url: string | null;
  person_name_parts: { first_name: string; last_name: string };
  competency_name: string;
  event_summary: string;
  suggested_note_body: string;
  evidence_excerpt: string | null;
  occurred_on: string | null;
  note_id: number | null;
  value_rating: number | null;
  calibration_fired: boolean;
}

export interface AnalyzeResponsePersonLink {
  id: number;
  source_name: string;
  person_id: number;
  person_name: string;
  person_avatar_url: string | null;
  link_type: 'user' | 'alias';
  alias_created: boolean;
}

export interface AnalyzeResponseDetail {
  id: number;
  source_ref: string | null;
  created_at: string;
  input_content: string;
  person_links: AnalyzeResponsePersonLink[];
  events: AnalyzeResponseEventDetail[];
}

@Injectable({ providedIn: 'root' })
export class AnalyzeResponsesService {
  private http = inject(HttpClient);

  list(): Observable<AnalyzeResponseSummary[]> {
    return this.http.get<AnalyzeResponseSummary[]>(`${API_BASE_URL}/analyze_responses`);
  }

  get(id: number): Observable<AnalyzeResponseDetail> {
    return this.http.get<AnalyzeResponseDetail>(`${API_BASE_URL}/analyze_responses/${id}`);
  }

  updateEventRating(eventId: number, valueRating: number | null): Observable<void> {
    return this.http.patch<void>(`${API_BASE_URL}/analyze_response_events/${eventId}`, { value_rating: valueRating });
  }

  linkPerson(eventId: number, personId: number, addAsAlias: boolean): Observable<{ person_link: AnalyzeResponsePersonLink }> {
    return this.http.patch<{ person_link: AnalyzeResponsePersonLink }>(
      `${API_BASE_URL}/analyze_response_events/${eventId}/link_person`,
      { person_id: personId, add_as_alias: addAsAlias },
    );
  }

  unlinkPerson(linkId: number): Observable<void> {
    return this.http.delete<void>(`${API_BASE_URL}/analyze_response_person_links/${linkId}`);
  }
}
