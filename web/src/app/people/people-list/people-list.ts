import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatSelectModule } from '@angular/material/select';
import { Level } from '../../models/rubric';
import { Person } from '../../models/person';
import { PeopleService } from '../../services/people.service';
import { RubricService } from '../../services/rubric.service';

@Component({
  selector: 'app-people-list',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatListModule,
    MatSelectModule,
  ],
  templateUrl: './people-list.html',
  styleUrl: './people-list.scss',
})
export class PeopleList {
  private peopleService = inject(PeopleService);
  private rubricService = inject(RubricService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  people = signal<Person[]>([]);
  levels = signal<Level[]>([]);
  showAddForm = signal(false);

  form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    current_level_id: [null as number | null, Validators.required],
    title: [''],
  });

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

  submit(): void {
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    this.peopleService
      .create({
        name: value.name,
        current_level_id: value.current_level_id!,
        title: value.title || null,
      })
      .subscribe(() => {
        this.form.reset();
        this.showAddForm.set(false);
        this.reload();
      });
  }
}
