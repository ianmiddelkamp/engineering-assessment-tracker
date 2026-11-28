import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api-base-url';
import { Assessment, AssessmentStatus, AssessorKind, Rating } from '../models/assessment';

@Injectable({ providedIn: 'root' })
export class AssessmentsService {
  private http = inject(HttpClient);

  listForPerson(personId: number, includeArchived = false): Observable<Assessment[]> {
    const params: Record<string, string> = includeArchived ? { include_archived: 'true' } : {};
    return this.http.get<Assessment[]>(`${API_BASE_URL}/people/${personId}/assessments`, { params });
  }

  archive(id: number): Observable<Assessment> {
    return this.update(id, { status: 'archived' });
  }

  get(id: number): Observable<Assessment> {
    return this.http.get<Assessment>(`${API_BASE_URL}/assessments/${id}`);
  }

  create(
    personId: number,
    assessorKind: AssessorKind,
    period: string,
    context?: HttpContext,
  ): Observable<Assessment> {
    return this.http.post<Assessment>(
      `${API_BASE_URL}/people/${personId}/assessments`,
      { assessment: { assessor_kind: assessorKind, period } },
      context ? { context } : {},
    );
  }

  update(
    id: number,
    value: Partial<{ status: AssessmentStatus; working_toward: string; need_support: string }>,
  ): Observable<Assessment> {
    return this.http.patch<Assessment>(`${API_BASE_URL}/assessments/${id}`, { assessment: value });
  }

  updateRating(
    assessmentId: number,
    ratingId: number,
    value: { rating: Rating; justification: string | null },
  ): Observable<void> {
    return this.http.patch<void>(
      `${API_BASE_URL}/assessments/${assessmentId}/ratings/${ratingId}`,
      { assessment_rating: value },
    );
  }

  exportUrl(id: number): string {
    return `${API_BASE_URL}/assessments/${id}/export`;
  }
}
