import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { API_BASE_URL } from '../api-base-url';
import { AssessmentsService } from './assessments.service';

describe('AssessmentsService', () => {
  let service: AssessmentsService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AssessmentsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('omits include_archived by default', () => {
    service.listForPerson(1).subscribe();
    const req = httpMock.expectOne((r) => r.url === `${API_BASE_URL}/people/1/assessments`);
    expect(req.request.params.has('include_archived')).toBe(false);
    req.flush([]);
  });

  it('passes include_archived=true when requested', () => {
    service.listForPerson(1, true).subscribe();
    const req = httpMock.expectOne((r) => r.url === `${API_BASE_URL}/people/1/assessments`);
    expect(req.request.params.get('include_archived')).toBe('true');
    req.flush([]);
  });

  it('create posts assessor_kind and period under an assessment param', () => {
    service.create(1, 'manager', '2026').subscribe();
    const req = httpMock.expectOne(`${API_BASE_URL}/people/1/assessments`);
    expect(req.request.body).toEqual({ assessment: { assessor_kind: 'manager', period: '2026' } });
    req.flush({});
  });

  it('archive sends a status=archived update', () => {
    service.archive(5).subscribe();
    const req = httpMock.expectOne(`${API_BASE_URL}/assessments/5`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ assessment: { status: 'archived' } });
    req.flush({});
  });

  it('exportUrl builds the export endpoint', () => {
    expect(service.exportUrl(7)).toBe(`${API_BASE_URL}/assessments/7/export`);
  });
});
