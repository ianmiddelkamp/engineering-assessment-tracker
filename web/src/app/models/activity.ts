export interface NoteActivityEvent {
  type: 'note';
  id: number;
  person_id: number;
  person_name: string;
  person_avatar_url: string | null;
  competency_name: string | null;
  body: string;
  occurred_on: string;
  at: string;
}

export interface AssessmentActivityEvent {
  type: 'assessment';
  id: number;
  person_id: number;
  person_name: string;
  person_avatar_url: string | null;
  assessor_kind: 'self' | 'manager';
  period: string;
  status: 'draft' | 'final' | 'archived';
  at: string;
}

export interface AnalyzeResponseActivityEvent {
  type: 'analyze_response';
  id: number;
  source_ref: string | null;
  at: string;
}

export type ActivityEvent = NoteActivityEvent | AssessmentActivityEvent | AnalyzeResponseActivityEvent;
