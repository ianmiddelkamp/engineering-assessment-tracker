export interface Level {
  id: number;
  name: string;
  display_order: number;
}

export interface RubricExample {
  id: number;
  kind: 'could_improve' | 'does_well';
  body: string;
}

export interface RubricDescriptor {
  id: number;
  level_id: number;
  level_name: string;
  behavior_text: string;
  rubric_version: number;
}

export interface Competency {
  id: number;
  name: string;
  description: string;
  display_order: number;
  rubric_examples: RubricExample[];
  rubric_descriptors: RubricDescriptor[];
}
