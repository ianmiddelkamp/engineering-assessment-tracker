import { TestBed } from '@angular/core/testing';
import { NoteValueRating } from './note-value-rating';

describe('NoteValueRating', () => {
  it('selects a star and clears it when the same rating is selected again', () => {
    TestBed.configureTestingModule({ imports: [NoteValueRating] });
    const fixture = TestBed.createComponent(NoteValueRating);
    const ratings: (number | null)[] = [];
    fixture.componentInstance.ratingChange.subscribe((rating) => ratings.push(rating));
    fixture.detectChanges();

    fixture.nativeElement.querySelector('[aria-label="Rate 4 out of 5 stars"]').click();
    fixture.componentRef.setInput('rating', 4);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('[aria-label="Rate 4 out of 5 stars"]').click();

    expect(ratings).toEqual([4, null]);
  });
});
