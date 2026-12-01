import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_BASE_URL } from '../api-base-url';
import { AiAnalysis } from './ai-analysis';

describe('AiAnalysis', () => {
  let component: AiAnalysis;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AiAnalysis],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    const fixture = TestBed.createComponent(AiAnalysis);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);

    httpMock.expectOne(`${API_BASE_URL}/people`).flush([]);
    httpMock.expectOne(`${API_BASE_URL}/competencies`).flush([]);
  });

  afterEach(() => httpMock.verify());

  it('saves the analysis as a rated note with only its excerpt and URL as evidence', () => {
    component.people.set([
      {
        id: 1,
        first_name: 'Jane',
        last_name: '',
        name: 'Jane',
        is_self: false,
        current_level_id: 1,
        current_level_name: 'SWE1',
        title: null,
        active: true,
        avatar_url: null,
        aliases: [],
      },
    ]);
    component.competencies.set([
      { id: 2, name: 'Ownership', description: '', display_order: 1, rubric_examples: [], rubric_descriptors: [] },
    ]);
    component.contentForm.controls.source_ref.setValue('https://example.com/meeting');
    component.setValueRating(0, 4);

    component.saveNote(
      {
        person_name: 'Jane',
        competency_name: 'Ownership',
        event_summary: 'Resolved an issue.',
        suggested_note_body: 'Jane resolved an issue.',
        evidence_excerpt: 'I fixed the issue.',
        occurred_on: '2026-03-10',
      },
      0,
    );

    const request = httpMock.expectOne(`${API_BASE_URL}/people/1/notes`);
    expect(request.request.body).toEqual({
      note: {
        competency_id: 2,
        body: 'Jane resolved an issue.',
        occurred_on: '2026-03-10',
        value_rating: 4,
        evidence_excerpt: 'I fixed the issue.',
        evidence_source_ref: 'https://example.com/meeting',
        evidence_only: true,
      },
    });
    request.flush({ id: 9, evidences: [] });
    expect(component.isSaved(0)).toBe(true);
  });

  it('keeps the complete analyzer error visible on the page', () => {
    component.contentForm.controls.content.setValue('long transcript');

    component.analyze();

    httpMock.expectOne(`${API_BASE_URL}/analyze`).flush(
      { error: 'Claude returned an incomplete response. Try a shorter section.' },
      { status: 422, statusText: 'Unprocessable Content' },
    );

    expect(component.analysisError()).toBe(
      'Claude returned an incomplete response. Try a shorter section.',
    );
  });
});
