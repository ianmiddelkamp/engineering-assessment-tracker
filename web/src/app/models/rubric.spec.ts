import { allDescriptorsOrdered, Competency, nearbyDescriptors } from './rubric';

const LEVEL_IDS = [1, 2, 3, 4, 5];
const LEVEL_ORDER = new Map(LEVEL_IDS.map((id) => [id, id]));

const COMPETENCY: Competency = {
  id: 10,
  name: 'Correctness',
  description: 'desc',
  display_order: 1,
  rubric_examples: [],
  rubric_descriptors: LEVEL_IDS.map((id) => ({
    id,
    level_id: id,
    level_name: `SWE${id}`,
    behavior_text: `SWE${id} text`,
    rubric_version: 1,
  })),
};

describe('nearbyDescriptors', () => {
  it('returns the current level plus one either side, in order', () => {
    const nearby = nearbyDescriptors(COMPETENCY, 3, LEVEL_ORDER);

    expect(nearby.map((d) => d.level_name)).toEqual(['SWE2', 'SWE3', 'SWE4']);
    expect(nearby.find((d) => d.isCurrent)?.level_name).toBe('SWE3');
  });

  it('clamps at the edge of the level range instead of erroring', () => {
    expect(nearbyDescriptors(COMPETENCY, 1, LEVEL_ORDER).map((d) => d.level_name)).toEqual([
      'SWE1',
      'SWE2',
    ]);
    expect(nearbyDescriptors(COMPETENCY, 5, LEVEL_ORDER).map((d) => d.level_name)).toEqual([
      'SWE4',
      'SWE5',
    ]);
  });

  it('returns nothing for a level not present in the order map', () => {
    expect(nearbyDescriptors(COMPETENCY, 999, LEVEL_ORDER)).toEqual([]);
  });
});

describe('allDescriptorsOrdered', () => {
  it('returns every level in order with isCurrent flagged on the right one', () => {
    const all = allDescriptorsOrdered(COMPETENCY, 3, LEVEL_ORDER);

    expect(all.map((d) => d.level_name)).toEqual(['SWE1', 'SWE2', 'SWE3', 'SWE4', 'SWE5']);
    expect(all.filter((d) => d.isCurrent).map((d) => d.level_name)).toEqual(['SWE3']);
  });
});
