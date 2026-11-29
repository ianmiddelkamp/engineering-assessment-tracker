import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { Competency, Level } from '../../models/rubric';
import { RubricService } from '../../services/rubric.service';
import { CompetencyLevelScroller } from '../../shared/competency-level-scroller/competency-level-scroller';

@Component({
  selector: 'app-rubric-page',
  imports: [RouterLink, MatButtonModule, CompetencyLevelScroller],
  templateUrl: './rubric-page.html',
  styleUrl: './rubric-page.scss',
})
export class RubricPage {
  private rubricService = inject(RubricService);

  competencies = signal<Competency[]>([]);
  levels = signal<Level[]>([]);
  levelOrderById = signal<Map<number, number>>(new Map());

  // No "current" level concept on this page — default to first level so scroller is anchored left.
  defaultLevelId = signal<number>(0);

  constructor() {
    this.rubricService.getLevels().subscribe((levels) => {
      this.levels.set(levels);
      const ordered = [...levels].sort((a, b) => a.display_order - b.display_order);
      this.levelOrderById.set(new Map(levels.map((l) => [l.id, l.display_order])));
      if (ordered.length) this.defaultLevelId.set(ordered[0].id);
    });
    this.rubricService.getCompetencies().subscribe((c) => this.competencies.set(c));
  }
}
