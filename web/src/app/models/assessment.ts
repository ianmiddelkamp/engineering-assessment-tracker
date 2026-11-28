export type AssessorKind = 'self' | 'manager';
export type AssessmentStatus = 'draft' | 'final' | 'archived';
export type Rating = 'no_basis' | 'approaching' | 'meeting' | 'exceeding';

export const RATING_LABELS: Record<Rating, string> = {
  no_basis: 'No basis to judge',
  approaching: 'Approaching',
  meeting: 'Meeting',
  exceeding: 'Exceeding',
};

export interface AssessmentRating {
  id: number;
  assessment_id: number;
  competency_id: number;
  competency_name: string;
  rating: Rating;
  justification: string | null;
}

export interface Assessment {
  id: number;
  person_id: number;
  level_id: number;
  level_name: string;
  assessor_kind: AssessorKind;
  period: string;
  status: AssessmentStatus;
  working_toward: string | null;
  need_support: string | null;
  submitted_at: string | null;
  created_at: string;
  ratings: AssessmentRating[];
}
