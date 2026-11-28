import { Component, computed, input } from '@angular/core';
import { MatExpansionModule } from '@angular/material/expansion';
import { allDescriptorsOrdered, Competency, nearbyDescriptors } from '../../models/rubric';

/**
 * Shows a competency's rubric text for the current level plus one level either side, with a
 * "show full range" expander for the rest. Used anywhere a competency is being judged against a
 * level - the assessment form, and notes so you can calibrate an observation as you write it.
 */
@Component({
  selector: 'app-rubric-level-range',
  imports: [MatExpansionModule],
  templateUrl: './rubric-level-range.html',
  styleUrl: './rubric-level-range.scss',
})
export class RubricLevelRange {
  competency = input.required<Competency>();
  currentLevelId = input.required<number>();
  levelOrderById = input.required<Map<number, number>>();

  nearby = computed(() => nearbyDescriptors(this.competency(), this.currentLevelId(), this.levelOrderById()));
  all = computed(() => allDescriptorsOrdered(this.competency(), this.currentLevelId(), this.levelOrderById()));
}
