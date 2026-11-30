import {
  AfterViewInit,
  Component,
  computed,
  ElementRef,
  HostListener,
  input,
  signal,
  ViewChild,
} from '@angular/core';
import { allDescriptorsOrdered, Competency } from '../../models/rubric';

@Component({
  selector: 'app-competency-level-scroller',
  imports: [],
  templateUrl: './competency-level-scroller.html',
  styleUrl: './competency-level-scroller.scss',
})
export class CompetencyLevelScroller implements AfterViewInit {
  competency = input.required<Competency>();
  currentLevelId = input.required<number>();
  levelOrderById = input.required<Map<number, number>>();

  @ViewChild('track') trackEl!: ElementRef<HTMLElement>;

  descriptors = computed(() =>
    allDescriptorsOrdered(this.competency(), this.currentLevelId(), this.levelOrderById()),
  );

  focusedIndex = signal<number>(-1);

  ngAfterViewInit(): void {
    this.scrollToCurrent();
  }

  private scrollToCurrent(): void {
    const descs = this.descriptors();
    const idx = descs.findIndex((d) => d.isCurrent);
    if (idx < 0) return;
    const track = this.trackEl?.nativeElement;
    if (!track) return;
    const card = track.children[idx] as HTMLElement | undefined;
    if (!card) return;
    const trackRect = track.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    track.scrollLeft += cardRect.left - trackRect.left - (trackRect.width / 2 - cardRect.width / 2);
  }

  @HostListener('keydown', ['$event'])
  onKeyDown(e: KeyboardEvent): void {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const descs = this.descriptors();
    const current = this.focusedIndex() < 0
      ? descs.findIndex((d) => d.isCurrent)
      : this.focusedIndex();
    const next = e.key === 'ArrowLeft'
      ? Math.max(0, current - 1)
      : Math.min(descs.length - 1, current + 1);
    this.focusedIndex.set(next);
    const track = this.trackEl?.nativeElement;
    const card = track?.children[next] as HTMLElement | undefined;
    card?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }

  trackByIndex(_: number, item: { id: number }): number {
    return item.id;
  }
}
