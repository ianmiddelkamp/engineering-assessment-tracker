import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { Level } from '../../models/rubric';
import { Person } from '../../models/person';
import { PeopleService } from '../../services/people.service';
import { RubricService } from '../../services/rubric.service';
import { PersonAvatar } from '../../shared/person-avatar/person-avatar';
import { PersonForm, PersonFormValue } from '../../shared/person-form/person-form';

@Component({
  selector: 'app-people-list',
  imports: [MatButtonModule, MatCardModule, MatIconModule, MatListModule, PersonAvatar, PersonForm],
  templateUrl: './people-list.html',
  styleUrl: './people-list.scss',
})
export class PeopleList {
  private peopleService = inject(PeopleService);
  private rubricService = inject(RubricService);
  private router = inject(Router);

  people = signal<Person[]>([]);
  levels = signal<Level[]>([]);
  showAddForm = signal(false);

  constructor() {
    this.reload();
    this.rubricService.getLevels().subscribe((levels) => this.levels.set(levels));
  }

  reload(): void {
    this.peopleService.list().subscribe((people) => this.people.set(people));
  }

  openDetail(person: Person): void {
    this.router.navigate(['/people', person.id]);
  }

  addPerson(value: PersonFormValue): void {
    this.peopleService.create({
      first_name: value.first_name,
      last_name: value.last_name,
      current_level_id: value.current_level_id,
      title: value.title,
    }).subscribe((person) => {
      if (value.avatar_file) {
        this.peopleService.uploadAvatar(person.id, value.avatar_file).subscribe(() => {
          this.showAddForm.set(false);
          this.reload();
        });
      } else {
        this.showAddForm.set(false);
        this.reload();
      }
    });
  }
}
