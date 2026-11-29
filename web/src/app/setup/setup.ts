import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Level } from '../models/rubric';
import { PeopleService } from '../services/people.service';
import { RubricService } from '../services/rubric.service';

@Component({
  selector: 'app-setup',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './setup.html',
  styleUrl: './setup.scss',
})
export class Setup {
  private peopleService = inject(PeopleService);
  private rubricService = inject(RubricService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  levels = signal<Level[]>([]);

  form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    current_level_id: [null as number | null, Validators.required],
    title: [''],
  });

  constructor() {
    this.rubricService.getLevels().subscribe((levels) => this.levels.set(levels));
  }

  submit(): void {
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    this.peopleService
      .create({
        name: value.name,
        current_level_id: value.current_level_id!,
        title: value.title || null,
        is_self: true,
      })
      .subscribe(() => this.router.navigate(['/']));
  }
}
