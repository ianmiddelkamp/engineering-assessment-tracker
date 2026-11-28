import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { NotesPage } from './notes-page';
import { API_BASE_URL } from '../../api-base-url';
import { Note } from '../../models/person';
import { ConfirmationDialogService } from '../../shared/dialogs/confirmation-dialog.service';

function note(overrides: Partial<Note> = {}): Note {
  return {
    id: 1,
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
    ...overrides,
  };
}

describe('NotesPage', () => {
  let component: NotesPage;
  let httpMock: HttpTestingController;
  let router: Router;
  let confirmationDialog: { confirm: ReturnType<typeof vi.fn> };

  function create() {
    confirmationDialog = { confirm: vi.fn().mockReturnValue(of(true)) };
    TestBed.configureTestingModule({
      imports: [NotesPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ConfirmationDialogService, useValue: confirmationDialog },
      ],
    });

    const fixture = TestBed.createComponent(NotesPage);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    httpMock.expectOne((r) => r.url === `${API_BASE_URL}/notes`).flush([note()]);
  }

  afterEach(() => httpMock.verify());

  it('loads notes on init', () => {
    create();
    expect(component.notes().map((n) => n.id)).toEqual([1]);
  });

  it('toggleShowArchived reloads with include_archived', () => {
    create();

    component.toggleShowArchived();

    const req = httpMock.expectOne((r) => r.url === `${API_BASE_URL}/notes`);
    expect(req.request.params.get('include_archived')).toBe('true');
    req.flush([]);
  });

  it('editNote navigates to that note\'s edit route under its person', () => {
    create();
    const navigateSpy = vi.spyOn(router, 'navigate');

    component.editNote(note({ id: 7, person_id: 3 }));

    expect(navigateSpy).toHaveBeenCalledWith(['/people', 3, 'notes', 7, 'edit']);
  });

  it('archiveNote confirms then archives and reloads', () => {
    create();
    confirmationDialog.confirm.mockReturnValue(of(true));

    component.archiveNote(note({ id: 1 }));

    httpMock.expectOne(`${API_BASE_URL}/notes/1`).flush(note({ id: 1, archived: true }));
    httpMock.expectOne((r) => r.url === `${API_BASE_URL}/notes`).flush([]);
  });

  it('archiveNote does nothing when declined', () => {
    create();
    confirmationDialog.confirm.mockReturnValue(of(false));

    component.archiveNote(note({ id: 1 }));

    httpMock.expectNone(`${API_BASE_URL}/notes/1`);
  });
});
