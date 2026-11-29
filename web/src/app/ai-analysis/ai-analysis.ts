import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AiAnalysisService } from '../services/ai-analysis.service';

@Component({
  selector: 'app-ai-analysis',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './ai-analysis.html',
  styleUrl: './ai-analysis.scss',
})
export class AiAnalysis {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private aiService = inject(AiAnalysisService);

  loading = signal(false);
  analysisError = signal<string | null>(null);

  contentForm = this.fb.nonNullable.group({
    content: ['', Validators.required],
    source_ref: [''],
  });

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => this.contentForm.patchValue({ content: reader.result as string });
    reader.readAsText(file);
    input.value = '';
  }

  analyze(): void {
    const { content, source_ref } = this.contentForm.getRawValue();
    if (!content) return;

    this.loading.set(true);
    this.analysisError.set(null);

    this.aiService.analyze(content, source_ref).subscribe({
      next: ({ analyzeResponseId, events, suggestedPeople }) => {
        this.loading.set(false);
        if (events.length === 0 && suggestedPeople.length === 0) {
          this.snackBar.open('No competency events found in this content.', 'Dismiss', { duration: 4000 });
        }
        this.router.navigate(['/analyze-responses', analyzeResponseId]);
      },
      error: (err) => {
        this.loading.set(false);
        this.analysisError.set(err.error?.error ?? 'Analysis failed — check the server logs.');
      },
    });
  }
}
