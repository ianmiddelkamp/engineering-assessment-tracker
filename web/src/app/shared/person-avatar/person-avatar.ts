import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-person-avatar',
  imports: [CommonModule],
  templateUrl: './person-avatar.html',
  styleUrl: './person-avatar.scss',
})
export class PersonAvatar {
  avatarUrl = input<string | null>(null);
  name = input.required<string>();
  size = input<'sm' | 'md' | 'lg'>('md');

  initials = computed(() => {
    const parts = this.name().trim().split(/\s+/);
    if (parts.length === 1) return parts[0][0]?.toUpperCase() ?? '?';
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  });

  colorIndex = computed(() => {
    let hash = 0;
    for (const ch of this.name()) hash = (hash * 31 + ch.charCodeAt(0)) & 0xffff;
    return hash % PALETTE.length;
  });

  bg = computed(() => PALETTE[this.colorIndex()].bg);
  fg = computed(() => PALETTE[this.colorIndex()].fg);
}

const PALETTE = [
  { bg: '#d0e8ff', fg: '#1a4a7a' },
  { bg: '#d4f0d4', fg: '#1a5c1a' },
  { bg: '#fde8cc', fg: '#7a3a00' },
  { bg: '#ead5f5', fg: '#4a1a7a' },
  { bg: '#ffd5d5', fg: '#7a1a1a' },
  { bg: '#d5f5f0', fg: '#1a5c50' },
  { bg: '#fff3cc', fg: '#6b5000' },
  { bg: '#ffe0f0', fg: '#7a1a50' },
];
