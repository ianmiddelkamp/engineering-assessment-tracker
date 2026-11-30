import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { NoteForm } from './note-form';
import { API_BASE_URL } from '../../api-base-url';

describe('NoteForm', () => {
  let component: NoteForm;
  let httpMock: HttpTestingController;
  let router: Router;

  function create(params: Record<string, string>, queryParams: Record<string, string> = {}) {
    TestBed.configureTestingModule({
      imports: [NoteForm],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap(params),
              queryParamMap: convertToParamMap(queryParams),
            },
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(NoteForm);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);

    httpMock.expectOne(`${API_BASE_URL}/competencies`).flush([]);
    httpMock.expectOne(`${API_BASE_URL}/levels`).flush([]);
    httpMock.expectOne(`${API_BASE_URL}/people/1`).flush({ id: 1, name: 'Jane', current_level_id: 2 });
  }

  afterEach(() => httpMock.verify());

  it('create mode navigates into the new note\'s edit page, not back to the person', () => {
    create({ id: '1' });
    component.form.setValue({
      competency_id: null,
      occurred_on: new Date('2026-03-10'),
      body: 'did a thing',
      value_rating: 3,
    });
    const navigateSpy = vi.spyOn(router, 'navigate');

    component.submit();

    const req = httpMock.expectOne(`${API_BASE_URL}/people/1/notes`);
    expect(req.request.body.note.value_rating).toBe(3);
    req.flush({ id: 42 });

    expect(navigateSpy).toHaveBeenCalledWith(['/people', 1, 'notes', 42, 'edit']);
  });

  it('creates a competency note and returns to the originating assessment step', () => {
    create({ id: '1' }, { assessment_id: '7', competency_id: '10', step: '2' });
    expect(component.form.controls.competency_id.value).toBe(10);
    component.form.setValue({
      competency_id: 10,
      occurred_on: new Date('2026-03-10'),
      body: 'did a thing',
      value_rating: null,
    });
    const navigateSpy = vi.spyOn(router, 'navigate');

    component.submit();

    httpMock.expectOne(`${API_BASE_URL}/people/1/notes`).flush({ id: 42 });

    expect(navigateSpy).toHaveBeenCalledWith(['/assessments', 7], {
      queryParams: { step: 2 },
    });
  });

  it('cancels an assessment note without creating it and returns to the same step', () => {
    create({ id: '1' }, { assessment_id: '7', competency_id: '10', step: '2' });
    const navigateSpy = vi.spyOn(router, 'navigate');

    component.cancelAssessmentNote();

    expect(navigateSpy).toHaveBeenCalledWith(['/assessments', 7], {
      queryParams: { step: 2 },
    });
    httpMock.expectNone(`${API_BASE_URL}/people/1/notes`);
  });

  it('edit mode loads the note and its evidences, then navigates back to the person on save', () => {
    create({ id: '1', noteId: '42' });
    httpMock.expectOne(`${API_BASE_URL}/notes/42`).flush({
      id: 42,
      competency_id: null,
      occurred_on: '2026-03-10',
      body: 'did a thing',
      value_rating: 4,
      evidences: [{ id: 1, note_id: 42, source_type: 'manual', source_ref: null, raw_content: 'did a thing', occurred_on: '2026-03-10', created_at: '' }],
    });

    expect(component.evidences().length).toBe(1);
    expect(component.form.controls.value_rating.value).toBe(4);

    const navigateSpy = vi.spyOn(router, 'navigate');
    component.submit();

    httpMock.expectOne(`${API_BASE_URL}/notes/42`).flush({});

    expect(navigateSpy).toHaveBeenCalledWith(['/people', 1]);
  });

  it('returns to the originating assessment after editing a note', () => {
    create({ id: '1', noteId: '42' }, { assessment_id: '7', step: '2' });
    httpMock.expectOne(`${API_BASE_URL}/notes/42`).flush({
      id: 42,
      competency_id: 10,
      occurred_on: '2026-03-10',
      body: 'did a thing',
      value_rating: null,
      evidences: [],
    });
    const navigateSpy = vi.spyOn(router, 'navigate');

    component.submit();

    httpMock.expectOne(`${API_BASE_URL}/notes/42`).flush({});

    expect(navigateSpy).toHaveBeenCalledWith(['/assessments', 7], {
      queryParams: { step: 2 },
    });
  });

  it('addEvidence appends the created item and resets the form', () => {
    create({ id: '1', noteId: '42' });
    httpMock.expectOne(`${API_BASE_URL}/notes/42`).flush({ id: 42, occurred_on: '2026-03-10', body: 'x', evidences: [] });

    component.evidenceForm.setValue({ raw_content: 'They said this', source_ref: '' });
    component.addEvidence();

    httpMock
      .expectOne(`${API_BASE_URL}/notes/42/evidences`)
      .flush({ id: 9, note_id: 42, source_type: 'text', source_ref: null, raw_content: 'They said this', occurred_on: '2026-03-10', created_at: '' });

    expect(component.evidences().map((e) => e.id)).toEqual([9]);
    expect(component.evidenceForm.value.raw_content).toBe('');
  });

  it('showEvidenceForm defaults to hidden and closes again after a successful add', () => {
    create({ id: '1', noteId: '42' });
    httpMock.expectOne(`${API_BASE_URL}/notes/42`).flush({ id: 42, occurred_on: '2026-03-10', body: 'x', evidences: [] });

    expect(component.showEvidenceForm()).toBe(false);

    component.showEvidenceForm.set(true);
    component.evidenceForm.setValue({ raw_content: 'They said this', source_ref: '' });
    component.addEvidence();

    httpMock
      .expectOne(`${API_BASE_URL}/notes/42/evidences`)
      .flush({ id: 9, note_id: 42, source_type: 'text', source_ref: null, raw_content: 'They said this', occurred_on: '2026-03-10', created_at: '' });

    expect(component.showEvidenceForm()).toBe(false);
  });

  it('addEvidence allows a link-only item with no text', () => {
    create({ id: '1', noteId: '42' });
    httpMock.expectOne(`${API_BASE_URL}/notes/42`).flush({ id: 42, occurred_on: '2026-03-10', body: 'x', evidences: [] });

    component.evidenceForm.setValue({ raw_content: '', source_ref: 'https://example.com' });
    expect(component.evidenceForm.valid).toBe(true);
    component.addEvidence();

    const req = httpMock.expectOne(`${API_BASE_URL}/notes/42/evidences`);
    expect(req.request.body).toEqual({ evidence: { raw_content: null, source_ref: 'https://example.com' } });
    req.flush({ id: 9, note_id: 42, source_type: 'link', source_ref: 'https://example.com', raw_content: null, occurred_on: '2026-03-10', created_at: '' });
  });

  it('evidenceForm is invalid when both text and link are blank', () => {
    create({ id: '1', noteId: '42' });
    httpMock.expectOne(`${API_BASE_URL}/notes/42`).flush({ id: 42, occurred_on: '2026-03-10', body: 'x', evidences: [] });

    component.evidenceForm.setValue({ raw_content: '  ', source_ref: '' });

    expect(component.evidenceForm.valid).toBe(false);
  });

  it('removeEvidence deletes and drops it from the list', () => {
    create({ id: '1', noteId: '42' });
    httpMock.expectOne(`${API_BASE_URL}/notes/42`).flush({
      id: 42,
      occurred_on: '2026-03-10',
      body: 'x',
      evidences: [{ id: 9, note_id: 42, source_type: 'text', source_ref: null, raw_content: 'y', occurred_on: '2026-03-10', created_at: '' }],
    });

    component.removeEvidence(component.evidences()[0]);

    httpMock.expectOne(`${API_BASE_URL}/evidences/9`).flush({});

    expect(component.evidences()).toEqual([]);
  });
});
