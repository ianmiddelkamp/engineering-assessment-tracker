import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { API_BASE_URL } from '../api-base-url';
import { Competency, Level } from '../models/rubric';

@Injectable({ providedIn: 'root' })
export class RubricService {
  private http = inject(HttpClient);

  private competencies$?: Observable<Competency[]>;
  private levels$?: Observable<Level[]>;

  getCompetencies(): Observable<Competency[]> {
    this.competencies$ ??= this.http
      .get<Competency[]>(`${API_BASE_URL}/competencies`)
      .pipe(shareReplay(1));
    return this.competencies$;
  }

  getLevels(): Observable<Level[]> {
    this.levels$ ??= this.http.get<Level[]>(`${API_BASE_URL}/levels`).pipe(shareReplay(1));
    return this.levels$;
  }
}
