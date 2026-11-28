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
});
