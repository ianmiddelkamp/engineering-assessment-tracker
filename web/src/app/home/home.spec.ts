import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Home } from './home';
import { API_BASE_URL } from '../api-base-url';
import { Person } from '../models/person';

function person(overrides: Partial<Person> = {}): Person {
  return {
    id: 1,
    first_name: 'Me',
    last_name: '',
    name: 'Me',
    is_self: true,
    current_level_id: 2,
    current_level_name: 'SWE2',
    title: null,
    active: true,
    avatar_url: null,
    aliases: [],
    ...overrides,
  };
}

describe('Home', () => {
  let component: Home;
  let httpMock: HttpTestingController;
  let router: Router;

  function create(people: Person[]) {
    TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    const fixture = TestBed.createComponent(Home);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);

    httpMock.expectOne(`${API_BASE_URL}/people`).flush(people);
    const self = people.find((p) => p.is_self);
    if (self) {
      httpMock.expectOne(`${API_BASE_URL}/people/${self.id}/notes`).flush([]);
    }
    httpMock.expectOne(`${API_BASE_URL}/activity`).flush([]);
  }

  afterEach(() => httpMock.verify());

  it('selfPerson finds the is_self person', () => {
    create([person({ id: 1, is_self: true }), person({ id: 2, is_self: false, name: 'Jane' })]);
    expect(component.selfPerson()?.name).toBe('Me');
  });

  it('otherPeople excludes self and inactive people', () => {
    create([
      person({ id: 1, is_self: true }),
      person({ id: 2, is_self: false, name: 'Jane', active: true }),
      person({ id: 3, is_self: false, name: 'Inactive', active: false }),
    ]);
    expect(component.otherPeople().map((p) => p.name)).toEqual(['Jane']);
  });

  it('advocateNow navigates to the self person\'s new-note form', () => {
    create([person({ id: 1, is_self: true })]);
    const navigateSpy = vi.spyOn(router, 'navigate');

    component.advocateNow();

    expect(navigateSpy).toHaveBeenCalledWith(['/people', 1, 'notes', 'new']);
  });

  it('addNoteForOther navigates to the selected person\'s new-note form', () => {
    create([person({ id: 1, is_self: true }), person({ id: 2, is_self: false, name: 'Jane' })]);
    component.otherPersonForm.setValue({ person_id: 2 });
    const navigateSpy = vi.spyOn(router, 'navigate');

    component.addNoteForOther();

    expect(navigateSpy).toHaveBeenCalledWith(['/people', 2, 'notes', 'new']);
  });
});
