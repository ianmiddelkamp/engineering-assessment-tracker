import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { AssessmentForm } from './assessment-form';
import { API_BASE_URL } from '../../api-base-url';
import { Assessment } from '../../models/assessment';
import { Competency, Level } from '../../models/rubric';
import { ConfirmationDialogService } from '../../shared/dialogs/confirmation-dialog.service';

const LEVELS: Level[] = [
  { id: 1, name: 'SWE1', display_order: 1 },
  { id: 2, name: 'SWE2', display_order: 2 },
  { id: 3, name: 'SWE3', display_order: 3 },
  { id: 4, name: 'SWE4', display_order: 4 },
  { id: 5, name: 'SWE5', display_order: 5 },
];

const COMPETENCY: Competency = {
  id: 10,
  name: 'Correctness',
  description: 'desc',
  display_order: 1,
  rubric_examples: [],
  rubric_descriptors: LEVELS.map((l) => ({
    id: l.id,
    level_id: l.id,
    level_name: l.name,
    behavior_text: `${l.name} text`,
    rubric_version: 1,
  })),
};

function assessment(overrides: Partial<Assessment> = {}): Assessment {
  return {
    id: 7,
    person_id: 1,
    level_id: 3,
    level_name: 'SWE3',
    assessor_kind: 'self',
    period: '2026',
    status: 'draft',
    working_toward: null,
    need_support: null,
    submitted_at: null,
    created_at: '',
    ratings: [],
    ...overrides,
  };
}

describe('AssessmentForm', () => {
  let component: AssessmentForm;
  let httpMock: HttpTestingController;
  let confirmationDialog: { confirm: ReturnType<typeof vi.fn> };

  function createWith(assessmentFixture: Assessment) {
    confirmationDialog = { confirm: vi.fn().mockReturnValue(of(true)) };
    TestBed.configureTestingModule({
      imports: [AssessmentForm],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '7' }) } },
        },
        { provide: ConfirmationDialogService, useValue: confirmationDialog },
      ],
    });

    const fixture = TestBed.createComponent(AssessmentForm);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);

    httpMock.expectOne(`${API_BASE_URL}/assessments/7`).flush(assessmentFixture);
    httpMock.expectOne(`${API_BASE_URL}/people/${assessmentFixture.person_id}/notes`).flush([]);
    httpMock
      .expectOne(`${API_BASE_URL}/people/${assessmentFixture.person_id}`)
      .flush({ id: assessmentFixture.person_id, name: 'Jane', is_self: false });
    httpMock.expectOne(`${API_BASE_URL}/competencies`).flush([COMPETENCY]);
    httpMock.expectOne(`${API_BASE_URL}/levels`).flush(LEVELS);
  }

  afterEach(() => httpMock.verify());

  it('competencyById finds a loaded competency by id', () => {
    createWith(assessment({ level_id: 3 }));

    expect(component.competencyById(COMPETENCY.id)?.name).toBe('Correctness');
    expect(component.competencyById(999)).toBeUndefined();
  });

  it('title shows the person name for a non-self assessment', () => {
    createWith(assessment({ assessor_kind: 'manager' }));

    expect(component.title()).toBe('Assessment of Jane');
  });

  it('title says Self Assessment for a self assessment', () => {
    createWith(assessment({ assessor_kind: 'self' }));

    expect(component.title()).toBe('Self Assessment');
  });

  it('isReadOnly is true for final and archived, false for draft', () => {
    createWith(assessment({ status: 'draft' }));
    expect(component.isReadOnly()).toBe(false);
  });

  it('archive asks for confirmation and archives on confirm', () => {
    createWith(assessment({ status: 'draft' }));
    confirmationDialog.confirm.mockReturnValue(of(true));

    component.archive();

    expect(confirmationDialog.confirm).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Archive this assessment?', destructive: true }),
    );
    httpMock.expectOne(`${API_BASE_URL}/assessments/7`).flush(assessment({ status: 'archived' }));
    expect(component.isArchived()).toBe(true);
  });

  it('archive does nothing when the confirmation is declined', () => {
    createWith(assessment({ status: 'draft' }));
    confirmationDialog.confirm.mockReturnValue(of(false));

    component.archive();

    httpMock.expectNone(`${API_BASE_URL}/assessments/7`);
  });
});
