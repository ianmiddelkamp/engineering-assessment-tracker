import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { AnalyzeResponsesService, AnalyzeResponseSummary } from '../../services/analyze-responses.service';

@Component({
  selector: 'app-analyze-responses-list',
  imports: [RouterLink, DatePipe, MatButtonModule, MatCardModule, MatIconModule],
  templateUrl: './analyze-responses-list.html',
  styleUrl: './analyze-responses-list.scss',
})
export class AnalyzeResponsesList {
  private service = inject(AnalyzeResponsesService);
  responses = signal<AnalyzeResponseSummary[]>([]);

  constructor() {
    this.service.list().subscribe((r) => this.responses.set(r));
  }

  label(r: AnalyzeResponseSummary): string {
    return r.source_ref || new Date(r.created_at).toLocaleString();
  }
}
