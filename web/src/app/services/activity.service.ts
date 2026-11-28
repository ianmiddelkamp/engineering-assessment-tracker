import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api-base-url';
import { ActivityEvent } from '../models/activity';

@Injectable({ providedIn: 'root' })
export class ActivityService {
  private http = inject(HttpClient);

  recent(): Observable<ActivityEvent[]> {
    return this.http.get<ActivityEvent[]>(`${API_BASE_URL}/activity`);
  }
}
