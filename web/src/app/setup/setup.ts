import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { Level } from '../models/rubric';
import { PeopleService } from '../services/people.service';
import { RubricService } from '../services/rubric.service';
import { PersonForm, PersonFormValue } from '../shared/person-form/person-form';

@Component({
  selector: 'app-setup',
  imports: [MatCardModule, PersonForm],
  templateUrl: './setup.html',
  styleUrl: './setup.scss',
})
export class Setup {
  private peopleService = inject(PeopleService);
  private rubricService = inject(RubricService);
  private router = inject(Router);

  levels = signal<Level[]>([]);

  constructor() {
    this.rubricService.getLevels().subscribe((levels) => this.levels.set(levels));
  }

  submit(value: PersonFormValue): void {
    this.peopleService.create({
      first_name: value.first_name,
      last_name: value.last_name,
      current_level_id: value.current_level_id,
      title: value.title,
      is_self: true,
    }).subscribe(() => this.router.navigate(['/']));
  }
}
