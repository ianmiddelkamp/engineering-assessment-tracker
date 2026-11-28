import { Routes } from '@angular/router';
import { PeopleList } from './people/people-list/people-list';
import { PersonDetail } from './people/person-detail/person-detail';
import { NoteForm } from './people/note-form/note-form';
import { AssessmentForm } from './assessments/assessment-form/assessment-form';

export const routes: Routes = [
  { path: '', redirectTo: 'people', pathMatch: 'full' },
  { path: 'people', component: PeopleList },
  { path: 'people/:id', component: PersonDetail },
  { path: 'people/:id/notes/new', component: NoteForm },
  { path: 'people/:id/notes/:noteId/edit', component: NoteForm },
  { path: 'assessments/:id', component: AssessmentForm },
];
