import { Evidence } from './evidence';

export interface PersonAlias {
  id: number;
  name: string;
}

export interface Person {
  id: number;
  first_name: string;
  last_name: string;
  name: string;
  is_self: boolean;
  current_level_id: number;
  current_level_name: string;
  title: string | null;
  active: boolean;
  avatar_url: string | null;
  aliases: PersonAlias[];
}

export interface Note {
  id: number;
  person_id: number;
  person_name: string;
  competency_id: number | null;
  competency_name: string | null;
  body: string;
  occurred_on: string;
  value_rating: number | null;
  archived: boolean;
  created_at: string;
  evidences: Evidence[];
}
