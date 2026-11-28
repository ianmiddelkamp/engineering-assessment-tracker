import { Component, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Evidence } from '../../models/evidence';
import { MarkdownPipe } from '../markdown.pipe';

/** One evidence item (text, a link, or both) in a note's evidence list, with a remove action. */
@Component({
  selector: 'app-evidence-list-item',
  imports: [DatePipe, MatButtonModule, MatIconModule, MatTooltipModule, MarkdownPipe],
  templateUrl: './evidence-list-item.html',
  styleUrl: './evidence-list-item.scss',
})
export class EvidenceListItem {
  evidence = input.required<Evidence>();
  remove = output<Evidence>();

  onRemove(): void {
    this.remove.emit(this.evidence());
  }
}
