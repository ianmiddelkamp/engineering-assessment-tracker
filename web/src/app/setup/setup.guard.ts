import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { PeopleService } from '../services/people.service';

export const setupGuard: CanActivateFn = () => {
  const peopleService = inject(PeopleService);
  const router = inject(Router);

  return peopleService.list().pipe(
    map((people) => {
      const hasSetup = people.some((p) => p.is_self);
      return hasSetup ? true : router.createUrlTree(['/setup']);
    }),
  );
};
