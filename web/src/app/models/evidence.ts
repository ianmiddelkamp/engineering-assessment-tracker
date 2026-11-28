export interface Evidence {
  id: number;
  note_id: number;
  source_type: string;
  source_ref: string | null;
  raw_content: string | null;
  occurred_on: string;
  created_at: string;
}
