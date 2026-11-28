import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { API_BASE_URL } from '../api-base-url';
import { NotesService } from './notes.service';

describe('NotesService', () => {
  let service: NotesService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(NotesService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lists notes for a person', () => {
    service.listForPerson(1).subscribe();
    const req = httpMock.expectOne(`${API_BASE_URL}/people/1/notes`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('creates a note wrapped in a note param', () => {
    const value = { competency_id: 2, body: 'did a thing', occurred_on: '2026-03-10' };
    service.create(1, value).subscribe();
    const req = httpMock.expectOne(`${API_BASE_URL}/people/1/notes`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ note: value });
    req.flush({});
  });

  it('passes include_archived=true when requested', () => {
    service.listForPerson(1, true).subscribe();
    const req = httpMock.expectOne((r) => r.url === `${API_BASE_URL}/people/1/notes`);
    expect(req.request.params.get('include_archived')).toBe('true');
    req.flush([]);
  });

  it('update patches the given fields under a note param', () => {
    service.update(5, { body: 'edited' }).subscribe();
    const req = httpMock.expectOne(`${API_BASE_URL}/notes/5`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ note: { body: 'edited' } });
    req.flush({});
  });

  it('archive sends archived: true', () => {
    service.archive(5).subscribe();
    const req = httpMock.expectOne(`${API_BASE_URL}/notes/5`);
    expect(req.request.body).toEqual({ note: { archived: true } });
    req.flush({});
  });

  it('unarchive sends archived: false', () => {
    service.unarchive(5).subscribe();
    const req = httpMock.expectOne(`${API_BASE_URL}/notes/5`);
    expect(req.request.body).toEqual({ note: { archived: false } });
    req.flush({});
  });
});
