import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api-base-url';
import { Note } from '../models/person';

export interface NoteFormValue {
  competency_id?: number | null;
  body: string;
  occurred_on: string;
  value_rating?: number | null;
  evidence_excerpt?: string;
  evidence_source_ref?: string;
  evidence_only?: boolean;
}

@Injectable({ providedIn: 'root' })
export class NotesService {
  private http = inject(HttpClient);

  listForPerson(personId: number, includeArchived = false): Observable<Note[]> {
    const params: Record<string, string> = includeArchived ? { include_archived: 'true' } : {};
    return this.http.get<Note[]>(`${API_BASE_URL}/people/${personId}/notes`, { params });
  }

  listAll(includeArchived = false): Observable<Note[]> {
    const params: Record<string, string> = includeArchived ? { include_archived: 'true' } : {};
    return this.http.get<Note[]>(`${API_BASE_URL}/notes`, { params });
  }

  get(id: number): Observable<Note> {
    return this.http.get<Note>(`${API_BASE_URL}/notes/${id}`);
  }

  create(personId: number, value: NoteFormValue): Observable<Note> {
    return this.http.post<Note>(`${API_BASE_URL}/people/${personId}/notes`, { note: value });
  }

  update(id: number, value: Partial<NoteFormValue>): Observable<Note> {
    return this.http.patch<Note>(`${API_BASE_URL}/notes/${id}`, { note: value });
  }

  archive(id: number): Observable<Note> {
    return this.http.patch<Note>(`${API_BASE_URL}/notes/${id}`, { note: { archived: true } });
  }

  unarchive(id: number): Observable<Note> {
    return this.http.patch<Note>(`${API_BASE_URL}/notes/${id}`, { note: { archived: false } });
  }
}
