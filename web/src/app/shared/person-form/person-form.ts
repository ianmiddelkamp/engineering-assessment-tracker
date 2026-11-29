import { Component, inject, input, output, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Level } from '../../models/rubric';
import { Person } from '../../models/person';
import { PersonAvatar } from '../person-avatar/person-avatar';

export interface PersonFormValue {
  first_name: string;
  last_name: string;
  title: string | null;
  current_level_id: number;
  avatar_url: string | null;
  avatar_file: File | null;
}

@Component({
  selector: 'app-person-form',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    PersonAvatar,
  ],
  templateUrl: './person-form.html',
  styleUrl: './person-form.scss',
})
export class PersonForm implements OnInit {
  person = input<Person | null>(null);
  prefillName = input<string>('');
  prefillParts = input<{ first_name: string; last_name: string } | null>(null);
  levels = input.required<Level[]>();
  submitLabel = input('Save');
  showCancel = input(true);
  saved = output<PersonFormValue>();
  cancelled = output<void>();

  private fb = inject(FormBuilder);

  pendingFile = signal<File | null>(null);
  previewUrl = signal<string | null>(null);

  form = this.fb.nonNullable.group({
    first_name: ['', Validators.required],
    last_name: [''],
    title: [''],
    current_level_id: [null as number | null, Validators.required],
    avatar_url: [''],
  });

  ngOnInit(): void {
    const p = this.person();
    if (p) {
      this.form.setValue({
        first_name: p.first_name,
        last_name: p.last_name,
        title: p.title ?? '',
        current_level_id: p.current_level_id,
        avatar_url: '',
      });
      this.previewUrl.set(p.avatar_url);
    } else {
      const pp = this.prefillParts();
      if (pp) {
        this.form.patchValue({ first_name: pp.first_name, last_name: pp.last_name });
      } else {
        const name = this.prefillName().trim();
        if (name) {
          const parts = name.split(/\s+/);
          this.form.patchValue({
            first_name: parts[0],
            last_name: parts.slice(1).join(' '),
          });
        }
      }
    }
  }

  get displayName(): string {
    const v = this.form.getRawValue();
    return `${v.first_name} ${v.last_name}`.trim() || '?';
  }

  onFileChange(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.pendingFile.set(file);
    if (file) {
      this.previewUrl.set(URL.createObjectURL(file));
      this.form.patchValue({ avatar_url: '' });
    }
  }

  onUrlChange(): void {
    const url = this.form.getRawValue().avatar_url;
    if (url) {
      this.pendingFile.set(null);
      this.previewUrl.set(url);
    }
  }

  submit(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.saved.emit({
      first_name: v.first_name,
      last_name: v.last_name || '',
      title: v.title || null,
      current_level_id: v.current_level_id!,
      avatar_url: v.avatar_url || null,
      avatar_file: this.pendingFile(),
    });
  }
}
