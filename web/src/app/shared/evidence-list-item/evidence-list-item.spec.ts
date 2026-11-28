import { TestBed } from '@angular/core/testing';
import { EvidenceListItem } from './evidence-list-item';
import { Evidence } from '../../models/evidence';

function evidence(overrides: Partial<Evidence> = {}): Evidence {
  return {
    id: 1,
    note_id: 1,
    source_type: 'text',
    source_ref: null,
    raw_content: 'Caught a bug before it shipped',
    occurred_on: '2026-03-10',
    created_at: '',
    ...overrides,
  };
}

describe('EvidenceListItem', () => {
  function create(input: Evidence) {
    const fixture = TestBed.createComponent(EvidenceListItem);
    fixture.componentRef.setInput('evidence', input);
    fixture.detectChanges();
    return fixture;
  }

  it('renders text content as markdown', () => {
    const fixture = create(evidence({ raw_content: '**bold**' }));
    const html = fixture.nativeElement.querySelector('.evidence-text').innerHTML;
    expect(html).toContain('<strong>bold</strong>');
  });

  it('renders a link when source_ref is present', () => {
    const fixture = create(evidence({ raw_content: null, source_ref: 'https://example.com' }));
    const link = fixture.nativeElement.querySelector('.evidence-link');
    expect(link.getAttribute('href')).toBe('https://example.com');
  });

  it('renders both text and link together, not one replacing the other', () => {
    const fixture = create(evidence({ raw_content: 'See the PR', source_ref: 'https://example.com' }));
    expect(fixture.nativeElement.querySelector('.evidence-text')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.evidence-link')).toBeTruthy();
  });

  it('emits remove with the evidence item on click', () => {
    const fixture = create(evidence({ id: 7 }));
    const component = fixture.componentInstance;
    const emitted: Evidence[] = [];
    component.remove.subscribe((e: Evidence) => emitted.push(e));

    fixture.nativeElement.querySelector('button').click();

    expect(emitted).toEqual([evidence({ id: 7 })]);
  });
});
