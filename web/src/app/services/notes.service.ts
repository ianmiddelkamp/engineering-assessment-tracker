import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api-base-url';
import { Note } from '../models/person';

export interface NoteFormValue {
  competency_id?: number | null;
  body: string;
  occurred_on: string;
}

@Injectable({ providedIn: 'root' })
export class NotesService {
  private http = inject(HttpClient);

  listForPerson(personId: number): Observable<Note[]> {
    return this.http.get<Note[]>(`${API_BASE_URL}/people/${personId}/notes`);
  }

  create(personId: number, value: NoteFormValue): Observable<Note> {
    return this.http.post<Note>(`${API_BASE_URL}/people/${personId}/notes`, { note: value });
  }
}
