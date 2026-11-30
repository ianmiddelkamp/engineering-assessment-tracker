import { Routes } from '@angular/router';
import { Home } from './home/home';
import { PeopleList } from './people/people-list/people-list';
import { PersonDetail } from './people/person-detail/person-detail';
import { NoteForm } from './people/note-form/note-form';
import { NotesPage } from './notes/notes-page/notes-page';
import { AssessmentForm } from './assessments/assessment-form/assessment-form';
import { AiAnalysis } from './ai-analysis/ai-analysis';
import { AnalyzeResponsesList } from './analyze-responses/analyze-responses-list/analyze-responses-list';
import { AnalyzeResponseDetail } from './analyze-responses/analyze-response-detail/analyze-response-detail';
import { Setup } from './setup/setup';
import { setupGuard } from './setup/setup.guard';
import { RubricPage } from './rubric/rubric-page/rubric-page';

export const routes: Routes = [
  { path: '', component: Home, canActivate: [setupGuard] },
  { path: 'setup', component: Setup },
  { path: 'people', component: PeopleList },
  { path: 'people/:id', component: PersonDetail },
  { path: 'people/:id/notes/new', component: NoteForm },
  { path: 'people/:id/notes/:noteId/edit', component: NoteForm },
  { path: 'notes', component: NotesPage },
  { path: 'assessments/:id', component: AssessmentForm },
  { path: 'analyze', component: AiAnalysis },
  { path: 'analyze-responses', component: AnalyzeResponsesList },
  { path: 'analyze-responses/:id', component: AnalyzeResponseDetail },
  { path: 'rubric', component: RubricPage },
];
