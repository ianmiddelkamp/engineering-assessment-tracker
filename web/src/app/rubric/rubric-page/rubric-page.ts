import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { forkJoin } from 'rxjs';
import { Competency, Level } from '../../models/rubric';
import { PeopleService } from '../../services/people.service';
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
  private peopleService = inject(PeopleService);

  competencies = signal<Competency[]>([]);
  levels = signal<Level[]>([]);
  levelOrderById = signal<Map<number, number>>(new Map());
  defaultLevelId = signal<number>(0);

  constructor() {
    forkJoin({
      levels: this.rubricService.getLevels(),
      people: this.peopleService.list(),
    }).subscribe(({ levels, people }) => {
      this.levels.set(levels);
      const ordered = [...levels].sort((a, b) => a.display_order - b.display_order);
      this.levelOrderById.set(new Map(levels.map((l) => [l.id, l.display_order])));
      const selfLevelId = people.find((person) => person.is_self)?.current_level_id;
      this.defaultLevelId.set(ordered.find((level) => level.id === selfLevelId)?.id ?? ordered[0]?.id ?? 0);
    });
    this.rubricService.getCompetencies().subscribe((c) => this.competencies.set(c));
  }
}
