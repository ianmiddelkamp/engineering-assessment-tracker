import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api-base-url';
import { Evidence } from '../models/evidence';

export interface EvidenceFormValue {
  raw_content?: string | null;
  source_ref?: string | null;
}

@Injectable({ providedIn: 'root' })
export class EvidenceService {
  private http = inject(HttpClient);

  addToNote(noteId: number, value: EvidenceFormValue): Observable<Evidence> {
    return this.http.post<Evidence>(`${API_BASE_URL}/notes/${noteId}/evidences`, { evidence: value });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${API_BASE_URL}/evidences/${id}`);
  }
}
