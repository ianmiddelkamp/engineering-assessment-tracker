import { TestBed } from '@angular/core/testing';
import { HttpClient, HttpContext, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { errorInterceptor, SUPPRESS_ERROR_ALERT } from './error.interceptor';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let snackBar: { open: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    snackBar = { open: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: MatSnackBar, useValue: snackBar },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('shows a toast on an unhandled error so a failed request is never silent', () => {
    http.get('/boom').subscribe({ error: () => {} });
    httpMock.expectOne('/boom').flush({ error: 'went wrong' }, { status: 422, statusText: 'Unprocessable' });

    expect(snackBar.open).toHaveBeenCalledWith(
      'Request failed: went wrong',
      'Dismiss',
      { duration: 6000 },
    );
  });

  it('stays quiet when the request opts out via SUPPRESS_ERROR_ALERT', () => {
    const context = new HttpContext().set(SUPPRESS_ERROR_ALERT, true);
    http.get('/boom', { context }).subscribe({ error: () => {} });
    httpMock.expectOne('/boom').flush({ error: 'went wrong' }, { status: 422, statusText: 'Unprocessable' });

    expect(snackBar.open).not.toHaveBeenCalled();
  });

  it('still propagates the error to the caller after showing the toast', () => {
    let caught: unknown;
    http.get('/boom').subscribe({ error: (err) => (caught = err) });
    httpMock.expectOne('/boom').flush(null, { status: 500, statusText: 'Server Error' });

    expect(caught).toBeDefined();
  });
});
