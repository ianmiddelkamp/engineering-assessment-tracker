import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { PersonDetail } from './person-detail';
import { API_BASE_URL } from '../../api-base-url';
import { Note, Person } from '../../models/person';
import { ConfirmationDialogService } from '../../shared/dialogs/confirmation-dialog.service';

function person(overrides: Partial<Person> = {}): Person {
  return {
    id: 1,
    first_name: 'Jane',
    last_name: '',
    name: 'Jane',
    is_self: false,
    current_level_id: 2,
    current_level_name: 'SWE2',
    title: null,
    active: true,
    avatar_url: null,
    aliases: [],
    ...overrides,
  };
}

describe('PersonDetail', () => {
  let component: PersonDetail;
  let httpMock: HttpTestingController;
  let router: Router;
  let confirmationDialog: { confirm: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    confirmationDialog = { confirm: vi.fn().mockReturnValue(of(true)) };
    TestBed.configureTestingModule({
      imports: [PersonDetail],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '1' }) } },
        },
        { provide: ConfirmationDialogService, useValue: confirmationDialog },
      ],
    });

    const fixture = TestBed.createComponent(PersonDetail);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);

    // flush the constructor's initial reload() calls
    httpMock.expectOne(`${API_BASE_URL}/people/1`).flush(person());
    httpMock.expectOne(`${API_BASE_URL}/people/1/notes`).flush([]);
    httpMock.expectOne((r) => r.url === `${API_BASE_URL}/people/1/assessments`).flush([]);
    httpMock.expectOne(`${API_BASE_URL}/levels`).flush([]);
  });

  afterEach(() => httpMock.verify());

  it('assessorKindFor returns self only for the is_self person', () => {
    expect(component.assessorKindFor(person({ is_self: true }))).toBe('self');
    expect(component.assessorKindFor(person({ is_self: false }))).toBe('manager');
  });

  it('removes an alias after confirmation', () => {
    const alias = { id: 8, name: '@janed' };
    component.person.set(person({ aliases: [alias] }));

    component.removeAlias(alias);

    expect(confirmationDialog.confirm).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Remove this alias?', destructive: true }),
    );
    httpMock.expectOne(`${API_BASE_URL}/people/1/person_aliases/8`).flush(null);
    expect(component.person()?.aliases).toEqual([]);
  });

  it('navigates to the existing assessment instead of erroring when one already exists', () => {
    const existing = {
      id: 42,
      person_id: 1,
      level_id: 2,
      level_name: 'SWE2',
      assessor_kind: 'manager' as const,
      period: '2026',
      status: 'draft' as const,
      working_toward: null,
      need_support: null,
      submitted_at: null,
      created_at: '',
      ratings: [],
    };
    component.assessments.set([existing]);
    component.person.set(person({ is_self: false }));
    const navigateSpy = vi.spyOn(router, 'navigate');

    component.startAssessment();

    httpMock
      .expectOne(`${API_BASE_URL}/people/1/assessments`)
      .flush({ error: ['taken'] }, { status: 422, statusText: 'Unprocessable Entity' });

    expect(navigateSpy).toHaveBeenCalledWith(['/assessments', 42]);
  });

  it('navigates to the new assessment on success', () => {
    component.person.set(person({ is_self: true }));
    const navigateSpy = vi.spyOn(router, 'navigate');

    component.startAssessment();

    httpMock.expectOne(`${API_BASE_URL}/people/1/assessments`).flush({ id: 99 });

    expect(navigateSpy).toHaveBeenCalledWith(['/assessments', 99]);
  });

  it('archiveNote asks for confirmation and archives on confirm', () => {
    const note: Note = {
      id: 5,
      person_id: 1,
      person_name: 'Jane',
      competency_id: null,
      competency_name: null,
      evidences: [],
      body: 'did a thing',
      occurred_on: '2026-01-01',
      value_rating: null,
      archived: false,
      created_at: '',
    };
    confirmationDialog.confirm.mockReturnValue(of(true));

    component.archiveNote(note);

    expect(confirmationDialog.confirm).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Archive this note?', destructive: true }),
    );
    httpMock.expectOne(`${API_BASE_URL}/notes/5`).flush({ ...note, archived: true });
    // reload() fires after archiving
    httpMock.expectOne(`${API_BASE_URL}/people/1`).flush(person());
    httpMock.expectOne((r) => r.url === `${API_BASE_URL}/people/1/notes`).flush([]);
    httpMock.expectOne((r) => r.url === `${API_BASE_URL}/people/1/assessments`).flush([]);
  });

  it('archiveNote does nothing when the confirmation is declined', () => {
    const note: Note = {
      id: 5,
      person_id: 1,
      person_name: 'Jane',
      competency_id: null,
      competency_name: null,
      evidences: [],
      body: 'did a thing',
      occurred_on: '2026-01-01',
      value_rating: null,
      archived: false,
      created_at: '',
    };
    confirmationDialog.confirm.mockReturnValue(of(false));

    component.archiveNote(note);

    httpMock.expectNone(`${API_BASE_URL}/notes/5`);
  });
});
