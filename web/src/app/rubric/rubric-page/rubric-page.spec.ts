import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_BASE_URL } from '../../api-base-url';
import { Person } from '../../models/person';
import { Level } from '../../models/rubric';
import { RubricPage } from './rubric-page';

describe('RubricPage', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RubricPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it("defaults the level scrollers to the self person's current level", () => {
    const fixture = TestBed.createComponent(RubricPage);
    const levels: Level[] = [
      { id: 2, name: 'SWE2', display_order: 2 },
      { id: 1, name: 'SWE1', display_order: 1 },
    ];
    const self: Person = {
      id: 1,
      first_name: 'Self',
      last_name: 'Person',
      name: 'Self Person',
      is_self: true,
      current_level_id: 2,
      current_level_name: 'SWE2',
      title: null,
      active: true,
      avatar_url: null,
      aliases: [],
    };

    httpMock.expectOne(`${API_BASE_URL}/competencies`).flush([]);
    httpMock.expectOne(`${API_BASE_URL}/levels`).flush(levels);
    expect(fixture.componentInstance.defaultLevelId()).toBe(0);

    httpMock.expectOne(`${API_BASE_URL}/people`).flush([self]);

    expect(fixture.componentInstance.defaultLevelId()).toBe(2);
  });
});
