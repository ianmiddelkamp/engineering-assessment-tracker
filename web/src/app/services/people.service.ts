import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api-base-url';
import { Person } from '../models/person';

export interface PersonFormValue {
  first_name: string;
  last_name: string;
  current_level_id: number;
  title?: string | null;
  avatar_url?: string | null;
  is_self?: boolean;
}

@Injectable({ providedIn: 'root' })
export class PeopleService {
  private http = inject(HttpClient);

  list(): Observable<Person[]> {
    return this.http.get<Person[]>(`${API_BASE_URL}/people`);
  }

  get(id: number): Observable<Person> {
    return this.http.get<Person>(`${API_BASE_URL}/people/${id}`);
  }

  create(value: PersonFormValue): Observable<Person> {
    return this.http.post<Person>(`${API_BASE_URL}/people`, { person: value });
  }

  update(id: number, value: Partial<PersonFormValue>): Observable<Person> {
    return this.http.patch<Person>(`${API_BASE_URL}/people/${id}`, { person: value });
  }

  uploadAvatar(id: number, file: File): Observable<Person> {
    const form = new FormData();
    form.append('person[avatar]', file);
    return this.http.patch<Person>(`${API_BASE_URL}/people/${id}`, form);
  }

  removeAlias(personId: number, aliasId: number): Observable<void> {
    return this.http.delete<void>(`${API_BASE_URL}/people/${personId}/person_aliases/${aliasId}`);
  }
}
