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

export type DescriptorInContext = RubricDescriptor & { isCurrent: boolean };

function orderedDescriptors(
  competency: Competency,
  currentLevelId: number,
  levelOrderById: Map<number, number>,
): (DescriptorInContext & { order: number })[] {
  return competency.rubric_descriptors
    .map((d) => ({ ...d, order: levelOrderById.get(d.level_id) ?? 0, isCurrent: d.level_id === currentLevelId }))
    .sort((a, b) => a.order - b.order);
}

/** Current level plus one level either side, for quick "am I over/underselling this" context. */
export function nearbyDescriptors(
  competency: Competency,
  currentLevelId: number,
  levelOrderById: Map<number, number>,
): DescriptorInContext[] {
  const currentOrder = levelOrderById.get(currentLevelId);
  if (currentOrder === undefined) return [];

  return orderedDescriptors(competency, currentLevelId, levelOrderById).filter(
    (d) => Math.abs(d.order - currentOrder) <= 1,
  );
}

/** Full rubric range for this competency, for when -1/+1 isn't enough context. */
export function allDescriptorsOrdered(
  competency: Competency,
  currentLevelId: number,
  levelOrderById: Map<number, number>,
): DescriptorInContext[] {
  return orderedDescriptors(competency, currentLevelId, levelOrderById);
}
