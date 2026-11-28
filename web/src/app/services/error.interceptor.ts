import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, throwError } from 'rxjs';

/** Set on a request's HttpContext to let a component handle its own error UI (e.g. a 422 it
 * recovers from) without the generic fallback toast below also firing. */
export const SUPPRESS_ERROR_ALERT = new HttpContextToken<boolean>(() => false);

/** Last-resort surface for API errors a component doesn't explicitly handle, so a failed
 * create/update never just does nothing with no feedback. */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const snackBar = inject(MatSnackBar);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (!req.context.get(SUPPRESS_ERROR_ALERT)) {
        const message = Array.isArray(error.error?.error)
          ? error.error.error.join(', ')
          : error.error?.error || error.message;
        snackBar.open(`Request failed: ${message}`, 'Dismiss', { duration: 6000 });
      }
      return throwError(() => error);
    }),
  );
};
