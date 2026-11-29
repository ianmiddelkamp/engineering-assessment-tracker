import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-note-value-rating',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './note-value-rating.html',
  styleUrl: './note-value-rating.scss',
})
export class NoteValueRating {
  rating = input<number | null>(null);
  calibratingOverride = input<boolean | null>(null, { alias: 'calibrating' });
  ratingChange = output<number | null>();
  readonly stars = [1, 2, 3, 4, 5];

  get calibrating(): boolean {
    const override = this.calibratingOverride();
    if (override !== null) return override;
    const r = this.rating();
    return r === 1 || r === 5;
  }

  isSelected(star: number): boolean {
    const rating = this.rating();
    return rating !== null && star <= rating;
  }

  select(star: number): void {
    this.ratingChange.emit(this.rating() === star ? null : star);
  }
}
