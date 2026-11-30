import { DatePipe } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ActivityEvent } from '../../models/activity';
import { PersonAvatar } from '../person-avatar/person-avatar';

@Component({
  selector: 'app-activity-log-item',
  imports: [DatePipe, RouterLink, MatIconModule, PersonAvatar],
  templateUrl: './activity-log-item.html',
  styleUrl: './activity-log-item.scss',
})
export class ActivityLogItem {
  event = input.required<ActivityEvent>();

  link(event: ActivityEvent): (string | number)[] {
    if (event.type === 'note') return ['/people', event.person_id];
    if (event.type === 'analyze_response') return ['/analyze-responses', event.id];
    return ['/assessments', event.id];
  }
}
