import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { API_BASE_URL } from '../api-base-url';
import { EvidenceService } from './evidence.service';

describe('EvidenceService', () => {
  let service: EvidenceService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(EvidenceService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('addToNote posts to the nested evidences endpoint', () => {
    const value = { raw_content: 'They said this', source_ref: null };
    service.addToNote(5, value).subscribe();
    const req = httpMock.expectOne(`${API_BASE_URL}/notes/5/evidences`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ evidence: value });
    req.flush({});
  });

  it('delete removes an evidence item by id', () => {
    service.delete(9).subscribe();
    const req = httpMock.expectOne(`${API_BASE_URL}/evidences/9`);
    expect(req.request.method).toBe('DELETE');
    req.flush({});
  });
});
